import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { format, isAfter, isBefore, startOfDay, parseISO } from 'date-fns';
import toast from 'react-hot-toast';

interface Booking {
  id: string;
  session_id: string;
  member_id: string;
  booking_status: string;
  notes: string;
  created_at: string;
  session: {
    id: string;
    session_type: string;
    name: string;
    session_date: string;
    start_time: string;
    end_time: string;
    location: {
      name: string;
    };
    trainer: {
      name: string;
      surname: string;
    };
  };
}



interface Friend {
  id: string;
  member_id: string;
  first_name: string;
  last_name: string;
  email: string;
}

const sessionTypeColors: { [key: string]: string } = {
  'two_on_one': '#DC2626',
  'one_on_one': '#4CAF50',
  'group_boxfit': '#DC2626',
  'open_gym': '#DC2626',
  'yoga': '#00BCD4',
  'sparring': '#FF9800',
  'run_club': '#9C27B0'
};

const MyBookedSessions: React.FC<{ memberId: string }> = ({ memberId }) => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingCounts, setBookingCounts] = useState<{[key: string]: number}>({});
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past' | 'all'>('upcoming');
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<string>('my-sessions');
  const [loadingFriends, setLoadingFriends] = useState(false);
  const [sessionTypeFilter, setSessionTypeFilter] = useState<string>('all');

  useEffect(() => {
    fetchFriends();
  }, [memberId]);

  useEffect(() => {
    fetchBookings();
  }, [memberId, selectedFilter]);

  // Recalculate booking counts when bookings change
  useEffect(() => {
    calculateMonthlyBookingCounts();
  }, [bookings]);

  const fetchFriends = async () => {
    try {
      setLoadingFriends(true);

      // Get all friendships
      const { data: friendships, error: friendshipsError } = await supabase
        .from('friendships')
        .select('*')
        .or(`member1_id.eq.${memberId},member2_id.eq.${memberId}`);

      if (friendshipsError) throw friendshipsError;

      if (!friendships || friendships.length === 0) {
        setFriends([]);
        return;
      }

      // Get friend member IDs
      const friendIds = friendships.map(f =>
        f.member1_id === memberId ? f.member2_id : f.member1_id
      );

      // Fetch friend details
      const { data: friendsData, error: friendsError } = await supabase
        .from('members')
        .select('id, first_name, last_name, email')
        .in('id', friendIds);

      if (friendsError) throw friendsError;

      const friendsWithDetails = friendsData?.map(friend => ({
        ...friend,
        member_id: friend.id
      })) || [];

      setFriends(friendsWithDetails);

    } catch (error: any) {
      console.error('Error fetching friends:', error.message);
    } finally {
      setLoadingFriends(false);
    }
  };

  const fetchBookings = async () => {
    try {
      setLoading(true);
      
      // Determine which member's bookings to fetch
      const targetMemberId = selectedFilter === 'my-sessions' ? memberId : selectedFilter;

      const { data, error } = await supabase
        .from('gym_bookings')
        .select(`
          id,
          session_id,
          member_id,
          booking_status,
          notes,
          created_at,
          gym_sessions:session_id(
            id,
            session_type,
            name,
            session_date,
            start_time,
            end_time,
            locations:location_id(name),
            staff_users:trainer_id(name, surname)
          )
        `)
        .eq('member_id', targetMemberId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const transformedBookings = (data || []).map((b: any) => ({
        id: b.id,
        session_id: b.session_id,
        member_id: b.member_id,
        booking_status: b.booking_status,
        notes: b.notes,
        created_at: b.created_at,
        session: {
          id: b.gym_sessions.id,
          session_type: b.gym_sessions.session_type,
          name: b.gym_sessions.name,
          session_date: b.gym_sessions.session_date,
          start_time: b.gym_sessions.start_time,
          end_time: b.gym_sessions.end_time,
          location: {
            name: b.gym_sessions.locations?.name || 'Unknown'
          },
          trainer: {
            name: b.gym_sessions.staff_users?.name || 'Unknown',
            surname: b.gym_sessions.staff_users?.surname || ''
          }
        }
      }));

      setBookings(transformedBookings);
    } catch (error: any) {
      console.error('Error fetching bookings:', error.message);
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const calculateMonthlyBookingCounts = () => {
    // Get current month
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    // Filter bookings for current month only
    const currentMonthBookings = bookings.filter(booking => {
      const bookingDate = new Date(booking.session.session_date);
      return bookingDate.getMonth() === currentMonth && bookingDate.getFullYear() === currentYear;
    });

    // Count bookings by session type with proper mapping
    const counts: {[key: string]: number} = {
      'group_classes': 0,
      'one_on_one': 0,
      'two_on_one': 0,
      'open_gym': 0,
      'yoga_class': 0,
      'sparring': 0,
      'run_club': 0
    };

    currentMonthBookings.forEach(booking => {
      const sessionType = booking.session.session_type;
      
      // Map database session types to counting keys
      let countKey = sessionType;
      if (sessionType === 'group_boxfit') countKey = 'group_classes';
      else if (sessionType === 'yoga') countKey = 'yoga_class';
      
      if (counts.hasOwnProperty(countKey)) {
        counts[countKey]++;
      }
    });

    setBookingCounts(counts);
  };

  const handleCancelBooking = async (booking: Booking) => {
    const sessionDateTime = parseISO(`${booking.session.session_date}T${booking.session.start_time}`);
    const now = new Date();

    if (!isAfter(sessionDateTime, now)) {
      toast.error('Cannot cancel past sessions');
      return;
    }

    if (!confirm(`Are you sure you want to cancel ${booking.session.name}? Your session benefit will be restored.`)) {
      return;
    }

    try {
      setCancelling(booking.id);
      
      // Call the cancel-booking edge function
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      const accessToken = session?.access_token;
      
      const response = await fetch('https://wofvmxfxznryeauuazie.supabase.co/functions/v1/cancel-booking', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({ 
          bookingId: booking.id
        })
      });

      const result = await response.json();
      
      if (!response.ok || result.error) {
        throw new Error(result.error?.message || result.error || 'Failed to cancel booking');
      }

      toast.success('Booking cancelled successfully - benefit restored');
      
      // Auto-refresh data with delay to ensure database consistency
      setTimeout(() => {
        fetchBookings();
      }, 800);
      
    } catch (error: any) {
      console.error('Error cancelling booking:', error.message);
      toast.error(error.message || 'Failed to cancel booking');
    } finally {
      setCancelling(null);
    }
  };

  const addToCalendar = (booking: Booking) => {
    const session = booking.session;
    const startDateTime = `${session.session_date}T${session.start_time}`;
    const endDateTime = `${session.session_date}T${session.end_time}`;
    
    const event = {
      text: session.name,
      dates: `${startDateTime.replace(/[-:]/g, '')}/${endDateTime.replace(/[-:]/g, '')}`,
      details: `Session Type: ${session.session_type}\\nTrainer: ${session.trainer.name} ${session.trainer.surname}\\nLocation: ${session.location.name}`,
      location: session.location.name
    };

    const url = `https://www.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(event.text)}&dates=${event.dates}&details=${encodeURIComponent(event.details)}&location=${encodeURIComponent(event.location)}`;
    window.open(url, '_blank');
  };

  const filterBookings = () => {
    let filtered = bookings;
    const today = startOfDay(new Date());
    
    // Apply session type filter first
    if (sessionTypeFilter !== 'all') {
      filtered = filtered.filter(booking => {
        const sessionType = booking.session.session_type;
        
        // Map filter values to session types
        switch (sessionTypeFilter) {
          case 'classes':
            return sessionType === 'group_boxfit';
          case 'one_on_one':
            return sessionType === 'one_on_one';
          case 'two_on_one':
            return sessionType === 'two_on_one';
          case 'open_gym':
            return sessionType === 'open_gym';
          case 'yoga':
            return sessionType === 'yoga';
          case 'sparring':
            return sessionType === 'sparring';
          case 'run_club':
            return sessionType === 'run_club';
          default:
            return true;
        }
      });
    }
    
    // Apply tab filter
    if (activeTab === 'upcoming') {
      filtered = filtered.filter(b => isAfter(parseISO(b.session.session_date), today) || format(parseISO(b.session.session_date), 'yyyy-MM-dd') === format(today, 'yyyy-MM-dd'));
    } else if (activeTab === 'past') {
      filtered = filtered.filter(b => isBefore(parseISO(b.session.session_date), today));
    }
    
    return filtered;
  };

  const filteredBookings = filterBookings();

  return (
    <div className="min-h-screen bg-gray-50 p-6" style={{ fontFamily: 'var(--font-body)' }}>
      <div className="max-w-7xl mx-auto">
        {/* Hero Section */}
        <div 
          className="rounded-3xl p-8 mb-8 text-white shadow-2xl"
          style={{ background: 'linear-gradient(135deg, #000000 0%, #DC2626 100%)' }}
        >
          <h1 className="text-4xl font-black mb-4" style={{ fontFamily: 'var(--font-display)' }}>
            My Booked Sessions
          </h1>
          <p className="text-lg opacity-90 mb-6">Track your upcoming workouts and session history</p>
          
          {/* Current Month Booking Counts */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
            <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-4 border border-white border-opacity-30">
              <div className="text-3xl font-black mb-1">{bookingCounts.group_classes || 0}</div>
              <div className="text-sm font-medium opacity-90">Classes</div>
            </div>
            <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-4 border border-white border-opacity-30">
              <div className="text-3xl font-black mb-1">{bookingCounts.one_on_one || 0}</div>
              <div className="text-sm font-medium opacity-90">1-on-1</div>
            </div>
            <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-4 border border-white border-opacity-30">
              <div className="text-3xl font-black mb-1">{bookingCounts.two_on_one || 0}</div>
              <div className="text-sm font-medium opacity-90">2-on-1</div>
            </div>
            <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-4 border border-white border-opacity-30">
              <div className="text-3xl font-black mb-1">{bookingCounts.open_gym || 0}</div>
              <div className="text-sm font-medium opacity-90">Open Gym</div>
            </div>
            <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-4 border border-white border-opacity-30">
              <div className="text-3xl font-black mb-1">{bookingCounts.yoga_class || 0}</div>
              <div className="text-sm font-medium opacity-90">Yoga</div>
            </div>
            <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-4 border border-white border-opacity-30">
              <div className="text-3xl font-black mb-1">{bookingCounts.sparring || 0}</div>
              <div className="text-sm font-medium opacity-90">Sparring</div>
            </div>
            <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-4 border border-white border-opacity-30">
              <div className="text-3xl font-black mb-1">{bookingCounts.run_club || 0}</div>
              <div className="text-sm font-medium opacity-90">Run Club</div>
            </div>
          </div>
          <div className="mt-4">
            <p className="text-sm opacity-75">📅 Current month bookings - Resets on 1st of each month</p>
          </div>
        </div>

        {/* Filter Dropdowns */}
        <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Friend/Owner Filter */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2" style={{ fontFamily: 'var(--font-display)' }}>
              View Sessions For:
            </label>
            <select
              value={selectedFilter}
              onChange={(e) => setSelectedFilter(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border-2 border-gray-300 font-semibold text-gray-700 focus:outline-none focus:border-red-500 transition-all"
              style={{ fontFamily: 'var(--font-body)' }}
            >
              <option value="my-sessions">My Sessions</option>
              {friends.map((friend) => (
                <option key={friend.id} value={friend.id}>
                  {friend.first_name} {friend.last_name}
                </option>
              ))}
            </select>
            {selectedFilter !== 'my-sessions' && (
              <p className="mt-2 text-sm text-gray-600">
                Viewing sessions for {friends.find(f => f.id === selectedFilter)?.first_name} {friends.find(f => f.id === selectedFilter)?.last_name}
              </p>
            )}
          </div>
          
          {/* Session Type Filter */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2" style={{ fontFamily: 'var(--font-display)' }}>
              Filter by Session Type:
            </label>
            <select
              value={sessionTypeFilter}
              onChange={(e) => setSessionTypeFilter(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border-2 border-gray-300 font-semibold text-gray-700 focus:outline-none focus:border-red-500 transition-all"
              style={{ fontFamily: 'var(--font-body)' }}
            >
              <option value="all">All Sessions</option>
              <option value="classes">Classes</option>
              <option value="one_on_one">1-on-1 Sessions</option>
              <option value="two_on_one">2-on-1 Sessions</option>
              <option value="open_gym">Open Gym</option>
              <option value="yoga">Yoga</option>
              <option value="sparring">Sparring</option>
              <option value="run_club">Run Club</option>
            </select>
            {sessionTypeFilter !== 'all' && (
              <p className="mt-2 text-sm text-gray-600">
                Showing {sessionTypeFilter.replace('_', ' ')} sessions
              </p>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setActiveTab('upcoming')}
            className={`px-8 py-3 rounded-xl font-bold transition-all ${
              activeTab === 'upcoming'
                ? 'text-white shadow-lg'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
            style={{
              backgroundColor: activeTab === 'upcoming' ? '#DC2626' : undefined,
              fontFamily: 'var(--font-display)'
            }}
          >
            Upcoming
          </button>
          <button
            onClick={() => setActiveTab('past')}
            className={`px-8 py-3 rounded-xl font-bold transition-all ${
              activeTab === 'past'
                ? 'text-white shadow-lg'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
            style={{
              backgroundColor: activeTab === 'past' ? '#DC2626' : undefined,
              fontFamily: 'var(--font-display)'
            }}
          >
            Past
          </button>
          <button
            onClick={() => setActiveTab('all')}
            className={`px-8 py-3 rounded-xl font-bold transition-all ${
              activeTab === 'all'
                ? 'text-white shadow-lg'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
            style={{
              backgroundColor: activeTab === 'all' ? '#DC2626' : undefined,
              fontFamily: 'var(--font-display)'
            }}
          >
            All
          </button>
        </div>

        {/* Bookings List */}
        {loading ? (
          <div className="text-center py-20 text-gray-400">Loading bookings...</div>
        ) : filteredBookings.length === 0 ? (
          <div className="text-center py-20">
            <svg className="w-24 h-24 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <h3 className="text-2xl font-bold text-gray-600 mb-2" style={{ fontFamily: 'var(--font-display)' }}>
              No {activeTab} sessions
            </h3>
            <p className="text-gray-500">Your {activeTab} bookings will appear here</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredBookings.map((booking) => {
              const isPast = isBefore(parseISO(booking.session.session_date), startOfDay(new Date()));
              const color = sessionTypeColors[booking.session.session_type] || '#6B7280';

              return (
                <div
                  key={booking.id}
                  className={`bg-white rounded-2xl p-6 shadow-sm border-l-4 transition-all ${
                    isPast ? 'opacity-60' : 'hover:shadow-md'
                  }`}
                  style={{ borderLeftColor: color }}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <span 
                          className="px-4 py-1 rounded-full text-sm font-bold text-white"
                          style={{ backgroundColor: color }}
                        >
                          {booking.session.session_type.replace('_', ' ').toUpperCase()}
                        </span>
                        {isPast && (
                          <span className="px-3 py-1 rounded-full text-xs font-bold bg-gray-300 text-gray-700">
                            COMPLETED
                          </span>
                        )}
                      </div>
                      <h3 className="text-2xl font-bold mb-2" style={{ fontFamily: 'var(--font-display)', color: '#212121' }}>
                        {booking.session.name}
                      </h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <p className="text-gray-700 mb-1" style={{ color: '#374151' }}>Date</p>
                          <p className="font-semibold" style={{ color: '#212121' }}>{format(parseISO(booking.session.session_date), 'EEE, d MMM yyyy')}</p>
                        </div>
                        <div>
                          <p className="text-gray-700 mb-1" style={{ color: '#374151' }}>Time</p>
                          <p className="font-semibold" style={{ color: '#212121' }}>{booking.session.start_time.slice(0, 5)} - {booking.session.end_time.slice(0, 5)}</p>
                        </div>
                        <div>
                          <p className="text-gray-700 mb-1" style={{ color: '#374151' }}>Location</p>
                          <p className="font-semibold" style={{ color: '#212121' }}>{booking.session.location.name}</p>
                        </div>
                        <div>
                          <p className="text-gray-700 mb-1" style={{ color: '#374151' }}>Trainer</p>
                          <p className="font-semibold" style={{ color: '#212121' }}>{booking.session.trainer.name} {booking.session.trainer.surname}</p>
                        </div>
                      </div>
                    </div>
                    
                    {!isPast && selectedFilter === 'my-sessions' && (
                      <div className="flex flex-col gap-2 ml-4">
                        <button
                          onClick={() => addToCalendar(booking)}
                          className="px-4 py-2 border-2 rounded-lg font-semibold text-sm transition-all hover:bg-gray-50"
                          style={{ 
                            borderColor: '#2196F3',
                            color: '#1976D2'
                          }}
                        >
                          Add to Calendar
                        </button>
                        <button
                          onClick={() => handleCancelBooking(booking)}
                          disabled={cancelling === booking.id}
                          className="px-4 py-2 rounded-lg font-semibold text-sm text-white transition-all hover:opacity-90 disabled:opacity-50"
                          style={{ backgroundColor: '#F44336' }}
                        >
                          {cancelling === booking.id ? 'Cancelling...' : 'Cancel'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyBookedSessions;
