import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { format, startOfWeek, addDays, isAfter, startOfDay } from 'date-fns';
import toast from 'react-hot-toast';
import { filterBlockedSessions } from '../utils/sessionFilters';

interface Member {
  id: string;
  member_id: string;
  first_name: string;
  last_name: string;
  email: string;
}

interface MemberAllocation {
  one_on_one_remaining: number;
  two_on_one_remaining: number;
  group_classes_remaining: number;
  yoga_class_remaining: number;
  sparring_remaining: number;
  run_club_remaining: number;
  open_gym_remaining: number;
}

interface Session {
  id: string;
  session_type: string;
  name: string;
  session_date: string;
  start_time: string;
  end_time: string;
  max_capacity: number;
  current_bookings: number;
  location_id: string;
  trainer_id: string | null;
  location_name: string;
  trainer_name: string;
  available_spots: number;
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

const AdminBookOnBehalf: React.FC = () => {
  const [memberSearch, setMemberSearch] = useState('');
  const [searchResults, setSearchResults] = useState<Member[]>([]);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [memberAllocations, setMemberAllocations] = useState<MemberAllocation | null>(null);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [booking, setBooking] = useState(false);
  
  // Filters
  const [locations, setLocations] = useState<any[]>([]);
  const [trainers, setTrainers] = useState<any[]>([]);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedSessionType, setSelectedSessionType] = useState('');
  const [selectedTrainer, setSelectedTrainer] = useState('');
  const [selectedDay, setSelectedDay] = useState('');

  useEffect(() => {
    if (memberSearch.length >= 2) {
      searchMembers();
    } else {
      setSearchResults([]);
    }
  }, [memberSearch]);

  useEffect(() => {
    if (selectedMember) {
      fetchSessions();
      fetchMemberAllocations();
    }
  }, [currentDate, selectedMember, selectedLocation, selectedSessionType, selectedTrainer, selectedDay]);

  useEffect(() => {
    fetchLocations();
    fetchTrainers();
  }, []);

  const searchMembers = async () => {
    try {
      const { data, error } = await supabase
        .from('members')
        .select('id, member_id, first_name, last_name, email')
        .or(`first_name.ilike.%${memberSearch}%,last_name.ilike.%${memberSearch}%,email.ilike.%${memberSearch}%`)
        .limit(10);

      if (error) throw error;
      setSearchResults(data || []);
    } catch (error: any) {
      console.error('Error searching members:', error.message);
    }
  };

  const selectMember = (member: Member) => {
    setSelectedMember(member);
    setMemberSearch(`${member.first_name} ${member.last_name}`);
    setSearchResults([]);
  };

  const fetchMemberAllocations = async () => {
    if (!selectedMember) return;

    try {
      const { data, error } = await supabase
        .from('member_benefit_allocations')
        .select('*')
        .eq('member_id', selectedMember.id)
        .maybeSingle();

      if (error) throw error;
      setMemberAllocations(data);
    } catch (error: any) {
      console.error('Error fetching allocations:', error.message);
    }
  };

  const fetchSessions = async () => {
    if (!selectedMember) return;

    try {
      setLoading(true);
      const { start_date, end_date } = getDateRange();

      let query = supabase
        .from('gym_sessions')
        .select(`
          id,
          session_type,
          name,
          session_date,
          start_time,
          end_time,
          max_capacity,
          current_bookings,
          location_id,
          trainer_id,
          locations:location_id(name),
          staff_users:trainer_id(name, surname)
        `)
        .gte('session_date', start_date)
        .lte('session_date', end_date)
        .gte('session_date', format(new Date(), 'yyyy-MM-dd'))
        .order('session_date')
        .order('start_time');

      // Apply filters
      if (selectedLocation) {
        query = query.eq('location_id', selectedLocation);
      }
      if (selectedSessionType) {
        query = query.eq('session_type', selectedSessionType);
      }
      if (selectedTrainer) {
        query = query.eq('trainer_id', selectedTrainer);
      }
      if (selectedDay) {
        query = query.eq('session_date', selectedDay);
      }

      const { data, error } = await query;

      if (error) throw error;

      const availableSessions = (data || [])
        .filter((s: any) => s.current_bookings < s.max_capacity)
        .map((s: any) => ({
          ...s,
          location_name: s.locations?.name || 'Unknown',
          trainer_name: s.staff_users ? `${s.staff_users.name} ${s.staff_users.surname}` : 'Unknown',
          available_spots: s.max_capacity - s.current_bookings
        }));

      // Filter out sessions on trainer off days and public holidays
      const filteredSessions = await filterBlockedSessions(availableSessions);
      setSessions(filteredSessions);
    } catch (error: any) {
      console.error('Error fetching sessions:', error.message);
      toast.error('Failed to load sessions');
    } finally {
      setLoading(false);
    }
  };

  const fetchLocations = async () => {
    try {
      const { data, error } = await supabase
        .from('locations')
        .select('id, name')
        .order('name');
      if (error) throw error;
      setLocations(data || []);
    } catch (error: any) {
      console.error('Error fetching locations:', error.message);
    }
  };

  const fetchTrainers = async () => {
    try {
      const { data, error } = await supabase
        .from('staff_users')
        .select('id, name, surname')
        .order('name');
      if (error) throw error;
      setTrainers(data || []);
    } catch (error: any) {
      console.error('Error fetching trainers:', error.message);
    }
  };

  const getDateRange = () => {
    const start = format(startOfWeek(currentDate, { weekStartsOn: 1 }), 'yyyy-MM-dd');
    const end = format(addDays(startOfWeek(currentDate, { weekStartsOn: 1 }), 6), 'yyyy-MM-dd');
    return { start_date: start, end_date: end };
  };

  const handleSessionSelect = (session: Session) => {
    setSelectedSession(session);
    setShowConfirmModal(true);
  };

  const handleConfirmBooking = async () => {
    if (!selectedSession || !selectedMember) return;

    try {
      setBooking(true);

      // Get current staff user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No authenticated user');

      const { data, error } = await supabase.functions.invoke('smart-booking', {
        body: {
          session_id: selectedSession.id,
          member_id: selectedMember.id,
          booked_by_staff_id: user.id,
          notes: 'Booked by admin'
        }
      });

      if (error) throw error;

      const result = data?.data || data;
      toast.success(result.message || 'Booking created successfully!');
      
      setShowConfirmModal(false);
      setSelectedSession(null);
      fetchSessions();
      fetchMemberAllocations();
    } catch (error: any) {
      console.error('Booking error:', error);
      toast.error(error.message || 'Failed to create booking');
    } finally {
      setBooking(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6" style={{ fontFamily: 'var(--font-body)' }}>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-black mb-2" style={{ fontFamily: 'var(--font-display)', color: '#212121' }}>
            Book Session on Behalf
          </h1>
          <p className="text-gray-600 text-lg">Search for a member and book a session for them</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* LEFT PANEL: Member Search */}
          <div>
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 mb-6">
              <h2 className="text-xl font-bold mb-4" style={{ fontFamily: 'var(--font-display)', color: '#212121' }}>
                1. Select Member
              </h2>
              <div className="relative">
                <input
                  type="text"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Search by name or email..."
                  className="w-full px-6 py-4 bg-gray-50 border border-gray-300 rounded-xl text-lg focus:ring-2 focus:ring-[#DC2626] focus:border-transparent"
                />
                {searchResults.length > 0 && (
                  <div className="absolute z-10 w-full mt-2 bg-white rounded-xl shadow-xl border border-gray-200 max-h-64 overflow-y-auto">
                    {searchResults.map((member) => (
                      <div
                        key={member.id}
                        onClick={() => selectMember(member)}
                        className="p-4 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-0"
                      >
                        <p className="font-semibold">{member.first_name} {member.last_name}</p>
                        <p className="text-sm text-gray-500">{member.email}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Selected Member Panel */}
            {selectedMember && memberAllocations && (
              <div 
                className="rounded-2xl p-6 text-white shadow-lg"
                style={{ background: 'linear-gradient(135deg, #DC2626 0%, #991B1B 100%)' }}
              >
                <h3 className="text-2xl font-bold mb-4" style={{ fontFamily: 'var(--font-display)' }}>
                  {selectedMember.first_name} {selectedMember.last_name}
                </h3>
                <p className="text-sm opacity-90 mb-6">{selectedMember.email}</p>
                
                <div className="grid grid-cols-2 gap-3">
                  {memberAllocations.group_classes_remaining > 0 && (
                    <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-3 border border-white border-opacity-30">
                      <div className="text-2xl font-bold">{memberAllocations.group_classes_remaining}</div>
                      <div className="text-sm opacity-90">Classes</div>
                    </div>
                  )}
                  {memberAllocations.one_on_one_remaining > 0 && (
                    <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-3 border border-white border-opacity-30">
                      <div className="text-2xl font-bold">{memberAllocations.one_on_one_remaining}</div>
                      <div className="text-sm opacity-90">1-on-1</div>
                    </div>
                  )}
                  {memberAllocations.two_on_one_remaining > 0 && (
                    <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-3 border border-white border-opacity-30">
                      <div className="text-2xl font-bold">{memberAllocations.two_on_one_remaining}</div>
                      <div className="text-sm opacity-90">2-on-1</div>
                    </div>
                  )}
                  {memberAllocations.open_gym_remaining > 0 && (
                    <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-3 border border-white border-opacity-30">
                      <div className="text-2xl font-bold">{memberAllocations.open_gym_remaining}</div>
                      <div className="text-sm opacity-90">Open Gym</div>
                    </div>
                  )}
                  {memberAllocations.yoga_class_remaining > 0 && (
                    <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-3 border border-white border-opacity-30">
                      <div className="text-2xl font-bold">{memberAllocations.yoga_class_remaining}</div>
                      <div className="text-sm opacity-90">Yoga</div>
                    </div>
                  )}
                  {memberAllocations.sparring_remaining > 0 && (
                    <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-3 border border-white border-opacity-30">
                      <div className="text-2xl font-bold">{memberAllocations.sparring_remaining}</div>
                      <div className="text-sm opacity-90">Sparring</div>
                    </div>
                  )}
                  {memberAllocations.run_club_remaining > 0 && (
                    <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-3 border border-white border-opacity-30">
                      <div className="text-2xl font-bold">{memberAllocations.run_club_remaining}</div>
                      <div className="text-sm opacity-90">Run Club</div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT PANEL: Session Selection */}
          <div>
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold" style={{ fontFamily: 'var(--font-display)', color: '#212121' }}>
                  2. Select Session
                </h2>
                {selectedMember && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => setCurrentDate(addDays(currentDate, -7))}
                      className="px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 font-semibold text-sm"
                    >
                      Prev
                    </button>
                    <button
                      onClick={() => setCurrentDate(addDays(currentDate, 7))}
                      className="px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 font-semibold text-sm"
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>

              {selectedMember && (
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-gray-700">Filter Sessions</h3>
                    {(selectedLocation || selectedSessionType || selectedTrainer || selectedDay) && (
                      <button
                        onClick={() => {
                          setSelectedLocation('');
                          setSelectedSessionType('');
                          setSelectedTrainer('');
                          setSelectedDay('');
                        }}
                        className="text-xs text-red-600 hover:text-red-800 font-semibold"
                      >
                        Clear All Filters
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={selectedLocation}
                      onChange={(e) => setSelectedLocation(e.target.value)}
                      className="px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#DC2626] focus:border-transparent"
                    >
                      <option value="">All Locations</option>
                      {locations.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={selectedSessionType}
                      onChange={(e) => setSelectedSessionType(e.target.value)}
                      className="px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#DC2626] focus:border-transparent"
                    >
                      <option value="">All Session Types</option>
                      <option value="one_on_one">1-on-1</option>
                      <option value="two_on_one">2-on-1</option>
                      <option value="group_boxfit">Group BoxFit</option>
                      <option value="open_gym">Open Gym</option>
                      <option value="yoga">Yoga</option>
                      <option value="sparring">Sparring</option>
                      <option value="run_club">Run Club</option>
                    </select>
                    <select
                      value={selectedTrainer}
                      onChange={(e) => setSelectedTrainer(e.target.value)}
                      className="px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#DC2626] focus:border-transparent"
                    >
                      <option value="">All Trainers</option>
                      {trainers.map((trainer) => (
                        <option key={trainer.id} value={trainer.id}>
                          {trainer.name} {trainer.surname}
                        </option>
                      ))}
                    </select>
                    <input
                      type="date"
                      value={selectedDay}
                      onChange={(e) => setSelectedDay(e.target.value)}
                      min={format(new Date(), 'yyyy-MM-dd')}
                      className="px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#DC2626] focus:border-transparent"
                    />
                  </div>
                  <div className="mt-2 text-xs text-gray-600">
                    Showing {sessions.length} session{sessions.length !== 1 ? 's' : ''}
                  </div>
                </div>
              )}

              {!selectedMember ? (
                <div className="text-center py-20 text-gray-400">
                  <svg className="w-20 h-20 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                  </svg>
                  <p>Please select a member first</p>
                </div>
              ) : loading ? (
                <div className="text-center py-20 text-gray-400">Loading sessions...</div>
              ) : (
                <div className="space-y-3 max-h-[600px] overflow-y-auto">
                  {sessions.map((session) => {
                    const color = sessionTypeColors[session.session_type] || '#6B7280';
                    return (
                      <div
                        key={session.id}
                        onClick={() => handleSessionSelect(session)}
                        className="p-4 rounded-xl border-2 cursor-pointer hover:shadow-md transition-all"
                        style={{ borderColor: color }}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span 
                            className="px-3 py-1 rounded-full text-xs font-bold text-white"
                            style={{ backgroundColor: color }}
                          >
                            {session.session_type.replace('_', ' ').toUpperCase()}
                          </span>
                          <span className="text-sm text-gray-600">
                            {session.available_spots}/{session.max_capacity} spots
                          </span>
                        </div>
                        <h3 className="font-bold text-lg mb-1">{session.name}</h3>
                        <p className="text-sm font-semibold text-gray-700 mb-1">
                          {session.location_name} - {session.session_type.replace('_', ' ').toUpperCase()} - {format(new Date(session.session_date), 'EEE, d MMM')} at {session.start_time.slice(0, 5)}
                        </p>
                        <p className="text-sm text-gray-600">
                          Trainer: {session.trainer_name}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && selectedSession && selectedMember && (
        <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowConfirmModal(false)}>
          <div className="bg-white rounded-3xl p-8 max-w-2xl w-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-3xl font-black mb-6" style={{ fontFamily: 'var(--font-display)', color: '#212121' }}>
              Confirm Booking
            </h2>
            
            <div className="bg-gray-50 rounded-xl p-6 mb-6">
              <h3 className="font-bold text-lg mb-4">Booking Details</h3>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-gray-600">Member</p>
                  <p className="font-semibold text-lg">{selectedMember.first_name} {selectedMember.last_name}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Session</p>
                  <p className="font-semibold text-lg" style={{ color: '#212121' }}>{selectedSession.name}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Date</p>
                    <p className="font-semibold" style={{ color: '#212121' }}>{format(new Date(selectedSession.session_date), 'EEE, d MMMM yyyy')}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Time</p>
                    <p className="font-semibold" style={{ color: '#212121' }}>{selectedSession.start_time.slice(0, 5)} - {selectedSession.end_time.slice(0, 5)}</p>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Location</p>
                  <p className="font-semibold" style={{ color: '#212121' }}>{selectedSession.location_name}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Trainer</p>
                  <p className="font-semibold" style={{ color: '#212121' }}>{selectedSession.trainer_name}</p>
                </div>
              </div>
            </div>

            <div className="flex gap-4">
              <button
                onClick={handleConfirmBooking}
                disabled={booking}
                className="flex-1 py-4 rounded-xl font-bold text-lg text-white transition-all shadow-lg disabled:opacity-50"
                style={{ backgroundColor: '#4CAF50', fontFamily: 'var(--font-display)' }}
              >
                {booking ? 'Booking...' : 'CONFIRM BOOKING'}
              </button>
              <button
                onClick={() => setShowConfirmModal(false)}
                className="px-8 py-4 bg-gray-200 rounded-xl font-bold transition-all hover:bg-gray-300"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminBookOnBehalf;
