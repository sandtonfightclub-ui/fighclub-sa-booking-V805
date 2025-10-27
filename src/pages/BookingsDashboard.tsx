import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { format, startOfWeek, addDays, isSameDay } from 'date-fns';
import toast from 'react-hot-toast';
import { filterBlockedSessions } from '../utils/sessionFilters';

interface Location {
  id: string;
  name: string;
}

interface Trainer {
  id: string;
  name: string;
  surname: string;
}

interface SessionEvent {
  id: string;
  session_type: string;
  name: string;
  description: string;
  session_date: string;
  start_time: string;
  end_time: string;
  max_capacity: number;
  current_bookings: number;
  location_id: string;
  trainer_id: string | null;
  location_name: string;
  trainer_name: string;
  bookings_count: number;
  bookings: any[];
  available_spots: number;
}

const BookingsDashboard: React.FC = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'day' | 'week'>('week');
  const [locations, setLocations] = useState<Location[]>([]);
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<string>('');
  const [selectedSessionType, setSelectedSessionType] = useState<string>('');
  const [selectedTrainer, setSelectedTrainer] = useState<string>('');
  const [sessions, setSessions] = useState<SessionEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedSession, setSelectedSession] = useState<SessionEvent | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showAddBookingModal, setShowAddBookingModal] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');
  const [members, setMembers] = useState<any[]>([]);
  const [selectedMember, setSelectedMember] = useState<any>(null);

  const sessionTypes = [
    { value: 'two_on_one', label: '2 on 1 Private' },
    { value: 'one_on_one', label: '1 on 1 Private' },
    { value: 'group_boxfit', label: 'Group Classes' },
    { value: 'open_gym', label: 'Open Gym' },
    { value: 'yoga', label: 'Yoga' },
    { value: 'sparring', label: 'Sparring' },
    { value: 'run_club', label: 'Run Club' }
  ];

  useEffect(() => {
    fetchLocations();
    fetchTrainers();
    setDefaultLocationForBranchAdmin();
  }, []);

  useEffect(() => {
    // Re-fetch trainers when location or session type changes
    fetchTrainers();
    // Reset trainer selection when filters change
    setSelectedTrainer('');
  }, [selectedLocation, selectedSessionType]);

  useEffect(() => {
    fetchSessions();
  }, [currentDate, selectedLocation, selectedSessionType, selectedTrainer]);

  const setDefaultLocationForBranchAdmin = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Get staff user profile to check their branch
      const { data: staffUser, error } = await supabase
        .from('staff_users')
        .select('branch_id, role')
        .eq('id', user.id)
        .maybeSingle();

      if (error) {
        console.error('Error fetching staff profile:', error);
        return;
      }

      if (!staffUser) {
        console.error('Staff user profile not found');
        return;
      }

      // If user has a branch and is not head office/admin, set it as default
      if (staffUser?.branch_id && staffUser.role !== 'head_office' && staffUser.role !== 'super_admin') {
        setSelectedLocation(staffUser.branch_id);
      }
    } catch (error: any) {
      console.error('Error setting default location:', error.message);
    }
  };

  const fetchLocations = async () => {
    try {
      const { data, error } = await supabase
        .from('locations')
        .select('id, name')
        .order('name');

      if (error) throw error;
      
      // Remove duplicates using Map (in case of data issues)
      const uniqueLocations = new Map();
      (data || []).forEach(loc => {
        if (!uniqueLocations.has(loc.id)) {
          uniqueLocations.set(loc.id, loc);
        }
      });
      
      setLocations(Array.from(uniqueLocations.values()));
    } catch (error: any) {
      console.error('Error fetching locations:', error.message);
    }
  };

  const fetchTrainers = async () => {
    try {
      // Build query to get trainers who have sessions matching current filters
      // Only show trainers with booked sessions (current_bookings >= 1)
      let query = supabase
        .from('gym_sessions')
        .select('trainer_id, staff_users!gym_sessions_trainer_id_fkey(id, name, surname)')
        .not('trainer_id', 'is', null)
        .gte('current_bookings', 1);

      // Filter by location if selected
      if (selectedLocation) {
        query = query.eq('location_id', selectedLocation);
      }

      // Filter by session type if selected
      if (selectedSessionType) {
        query = query.eq('session_type', selectedSessionType);
      }

      const { data, error } = await query;

      if (error) throw error;

      // Extract unique trainers from sessions
      const uniqueTrainers = new Map();
      (data || []).forEach((session: any) => {
        if (session.staff_users && session.trainer_id) {
          uniqueTrainers.set(session.trainer_id, {
            id: session.staff_users.id,
            name: session.staff_users.name,
            surname: session.staff_users.surname
          });
        }
      });

      const trainersList = Array.from(uniqueTrainers.values()).sort((a, b) => 
        a.name.localeCompare(b.name)
      );

      setTrainers(trainersList);
    } catch (error: any) {
      console.error('Error fetching trainers:', error.message);
      setTrainers([]);
    }
  };

  const fetchSessions = async () => {
    try {
      setLoading(true);
      const { start_date, end_date } = getDateRange();

      let query = supabase
        .from('gym_sessions')
        .select(`
          id,
          session_type,
          name,
          description,
          session_date,
          start_time,
          end_time,
          max_capacity,
          current_bookings,
          location_id,
          trainer_id,
          locations:location_id(name),
          staff_users:trainer_id(name, surname),
          gym_bookings(id, member_id, members!gym_bookings_member_id_fkey(first_name, last_name, email))
        `)
        .gte('session_date', start_date)
        .lte('session_date', end_date)
        .gte('current_bookings', 1)
        .order('session_date')
        .order('start_time');

      if (selectedLocation) {
        query = query.eq('location_id', selectedLocation);
      }
      if (selectedSessionType) {
        query = query.eq('session_type', selectedSessionType);
      }
      if (selectedTrainer) {
        query = query.eq('trainer_id', selectedTrainer);
      }

      const { data, error } = await query;

      if (error) throw error;
      
      // Transform data to match expected format
      const transformedSessions = (data || []).map((session: any) => ({
        id: session.id,
        session_type: session.session_type,
        name: session.name,
        description: session.description || '',
        session_date: session.session_date,
        start_time: session.start_time,
        end_time: session.end_time,
        max_capacity: session.max_capacity,
        current_bookings: session.current_bookings,
        location_id: session.location_id,
        trainer_id: session.trainer_id,
        template_color: session.template_color,
        location_name: session.locations?.name || 'Unknown',
        trainer_name: session.staff_users ? `${session.staff_users.name} ${session.staff_users.surname}` : 'Unknown',
        bookings_count: session.gym_bookings?.length || 0,
        bookings: (session.gym_bookings || []).map((b: any) => ({
          id: b.id,
          member_name: b.members ? `${b.members.first_name} ${b.members.last_name}` : 'Unknown',
          member_email: b.members?.email || ''
        })),
        available_spots: session.max_capacity - (session.gym_bookings?.length || 0)
      }));
      
      // Filter out sessions on trainer off days and public holidays
      const filteredSessions = await filterBlockedSessions(transformedSessions);
      setSessions(filteredSessions);
    } catch (error: any) {
      console.error('Error fetching sessions:', error.message);
      toast.error('Failed to load sessions');
    } finally {
      setLoading(false);
    }
  };

  const getDateRange = () => {
    if (viewMode === 'day') {
      const dayStr = format(currentDate, 'yyyy-MM-dd');
      return { start_date: dayStr, end_date: dayStr };
    } else {
      const start = format(startOfWeek(currentDate, { weekStartsOn: 1 }), 'yyyy-MM-dd');
      const end = format(addDays(startOfWeek(currentDate, { weekStartsOn: 1 }), 5), 'yyyy-MM-dd');
      return { start_date: start, end_date: end };
    }
  };

  const handleSessionClick = (session: SessionEvent) => {
    setSelectedSession(session);
    setShowModal(true);
  };

  const handleAddBooking = async () => {
    if (!selectedSession || !selectedMember) {
      toast.error('Please select a member');
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke('create-booking', {
        body: {
          session_id: selectedSession.id,
          member_id: selectedMember.member_id,
          booking_date: selectedSession.session_date,
          notes: ''
        }
      });

      if (error) throw error;
      toast.success('Booking created successfully');
      setShowAddBookingModal(false);
      setSelectedMember(null);
      setMemberSearch('');
      fetchSessions();
    } catch (error: any) {
      console.error('Error creating booking:', error.message);
      toast.error(error.message || 'Failed to create booking');
    }
  };

  const searchMembers = async (query: string) => {
    if (query.length < 2) {
      setMembers([]);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('members')
        .select('member_id, first_name, last_name, email')
        .or(`first_name.ilike.%${query}%,last_name.ilike.%${query}%,email.ilike.%${query}%`)
        .limit(10);

      if (error) throw error;
      setMembers(data || []);
    } catch (error: any) {
      console.error('Error searching members:', error.message);
    }
  };

  const renderDayView = () => {
    const dayStr = format(currentDate, 'yyyy-MM-dd');
    const daySessions = sessions.filter((s: any) => s.session_date === dayStr);

    return (
      <div className="space-y-3">
        {daySessions.length === 0 ? (
          <div className="text-center py-8 text-gray-400">No booked sessions for this day</div>
        ) : (
          daySessions.map((session: any) => {
            const colorStyle = getSessionColor(session.session_type, session.template_color);
            return (
              <div
                key={session.id}
                onClick={() => handleSessionClick(session)}
                className={`p-4 rounded-lg cursor-pointer hover:opacity-80 ${
                  (colorStyle as any).backgroundColor 
                    ? '' 
                    : `${(colorStyle as any).bg} ${(colorStyle as any).text}`
                }`}
                style={(colorStyle as any).backgroundColor ? (colorStyle as any) : undefined}
              >
              <div className="flex justify-between items-start">
                <div>
                  <div className="font-semibold text-lg">{session.name}</div>
                  <div className="text-sm mt-1">{session.start_time.slice(0, 5)} - {session.end_time.slice(0, 5)}</div>
                  <div className="text-sm mt-1">Trainer: {session.trainer_name}</div>
                  <div className="text-sm mt-1">Location: {session.location_name}</div>
                </div>
                <div className="text-right">
                  <div className="font-semibold">{session.bookings_count}/{session.max_capacity}</div>
                  <div className="text-sm">{session.available_spots} spots left</div>
                </div>
              </div>
            </div>
            );
          })
        )}
      </div>
    );
  };

  const renderWeekView = () => {
    const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
    const days = [];
    for (let i = 0; i < 6; i++) {
      days.push(addDays(weekStart, i));
    }

    return (
      <div className="grid grid-cols-6 gap-2">
        {days.map((day) => {
          const dayStr = format(day, 'yyyy-MM-dd');
          const daySessions = sessions.filter((s: any) => s.session_date === dayStr);

          return (
            <div key={day.toString()} className="border border-gray-700 rounded-lg p-3 bg-gray-800">
              <div
                className={`text-sm font-semibold mb-3 ${
                  isSameDay(day, new Date()) ? 'text-red-500' : 'text-gray-300'
                }`}
              >
                {format(day, 'EEE d')}
              </div>
              <div className="space-y-2">
                {daySessions.map((session: any) => {
                  const colorStyle = getSessionColor(session.session_type, session.template_color);
                  return (
                    <div
                      key={session.id}
                      onClick={() => handleSessionClick(session)}
                      className={`p-2 rounded cursor-pointer hover:opacity-80 ${
                        (colorStyle as any).backgroundColor 
                          ? '' 
                          : `${(colorStyle as any).bg} ${(colorStyle as any).text}`
                      }`}
                      style={(colorStyle as any).backgroundColor ? (colorStyle as any) : undefined}
                    >
                    <div className="font-semibold text-sm">{session.name}</div>
                    <div className="text-xs">{session.start_time.slice(0, 5)}</div>
                    <div className="text-xs">{session.bookings_count}/{session.max_capacity}</div>
                  </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const getSessionColor = (type: string, templateColor?: string | null) => {
    // Use template color if available for consistency with client calendar
    if (templateColor) {
      // Determine if template color is light or dark to set appropriate text color
      const isLightColor = (hex: string) => {
        // Remove # if present
        const color = hex.replace('#', '');
        // Convert to RGB
        const r = parseInt(color.substr(0, 2), 16);
        const g = parseInt(color.substr(2, 2), 16);
        const b = parseInt(color.substr(4, 2), 16);
        // Calculate brightness (simple algorithm)
        const brightness = (r * 299 + g * 587 + b * 114) / 1000;
        return brightness > 180; // Consider light if brightness > 180
      };
      
      const textColor = isLightColor(templateColor) ? '#000000' : '#FFFFFF';
      
      return {
        backgroundColor: templateColor,
        borderLeft: `4px solid ${templateColor}`,
        color: textColor
      };
    }
    
    const colors: { [key: string]: { bg: string, text: string } } = {
      'two_on_one': { bg: 'bg-blue-900', text: 'text-blue-100' },
      'one_on_one': { bg: 'bg-cyan-900', text: 'text-cyan-100' },
      'group_boxfit': { bg: 'bg-red-900', text: 'text-red-100' },
      'open_gym': { bg: 'bg-green-900', text: 'text-green-100' },
      'yoga': { bg: 'bg-purple-900', text: 'text-purple-100' },
      'sparring': { bg: 'bg-orange-900', text: 'text-orange-100' },
      'run_club': { bg: 'bg-yellow-900', text: 'text-yellow-100' },
    };
    
    const fallback = { bg: 'bg-gray-900', text: 'text-gray-100' };
    return colors[type] || fallback;
  };

  return (
    <div className="min-h-screen bg-black text-white p-6">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-2">Admin Calendar - Session Management</h2>
        <p className="text-gray-400 text-sm">View and manage all booked sessions</p>
      </div>

      {/* Navigation and Filters */}
      <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-4 mb-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {/* View Mode Toggle */}
          <div className="flex gap-2">
            <button
              onClick={() => setViewMode('day')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors flex-1 ${
                viewMode === 'day' ? 'bg-red-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              Day
            </button>
            <button
              onClick={() => setViewMode('week')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors flex-1 ${
                viewMode === 'week' ? 'bg-red-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              Week
            </button>
          </div>

          {/* Navigation */}
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentDate(addDays(currentDate, viewMode === 'day' ? -1 : -7))}
              className="px-4 py-2 rounded-lg font-medium transition-colors flex-1 bg-gray-700 text-gray-300 hover:bg-gray-600"
            >
              &lt; Previous
            </button>
            <button
              onClick={() => setCurrentDate(addDays(currentDate, viewMode === 'day' ? 1 : 7))}
              className="px-4 py-2 rounded-lg font-medium transition-colors flex-1 bg-gray-700 text-gray-300 hover:bg-gray-600"
            >
              Next &gt;
            </button>
          </div>

          {/* Current Date Display */}
          <div className="text-center bg-red-900/30 rounded-lg py-2">
            <div className="text-lg font-semibold text-white">
              {viewMode === 'day' 
                ? format(currentDate, 'd MMM yyyy')
                : `${format(startOfWeek(currentDate, { weekStartsOn: 1 }), 'd')}-${format(addDays(startOfWeek(currentDate, { weekStartsOn: 1 }), 5), 'd MMM yyyy')}`
              }
            </div>
          </div>
        </div>
        
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-white">FILTER SESSIONS</h2>
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-400">Showing {sessions.length} session{sessions.length !== 1 ? 's' : ''}</span>
            {(selectedLocation || selectedSessionType || selectedTrainer) && (
              <button
                onClick={() => {
                  setSelectedLocation('');
                  setSelectedSessionType('');
                  setSelectedTrainer('');
                }}
                className="text-xs px-3 py-1 bg-gray-700 text-gray-300 rounded hover:bg-gray-600 transition-colors"
              >
                Clear All Filters
              </button>
            )}
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-2">
              <span className="mr-1">📍</span> Location
            </label>
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-red-500 focus:border-transparent text-sm"
            >
              <option value="">All Locations</option>
              {locations.map(loc => (
                <option key={loc.id} value={loc.id}>{loc.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-2">
              <span className="mr-1">🥊</span> Session Type
            </label>
            <select
              value={selectedSessionType}
              onChange={(e) => setSelectedSessionType(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-red-500 focus:border-transparent text-sm"
            >
              <option value="">All Session Types</option>
              {sessionTypes.map(st => (
                <option key={st.value} value={st.value}>{st.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-2">
              <span className="mr-1">👤</span> Trainer
            </label>
            <select
              value={selectedTrainer}
              onChange={(e) => setSelectedTrainer(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-red-500 focus:border-transparent text-sm"
            >
              <option value="">All Trainers</option>
              {trainers.map(trainer => (
                <option key={trainer.id} value={trainer.id}>{trainer.name} {trainer.surname}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Calendar */}
      <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-4">
        {loading ? (
          <div className="text-center py-12 text-gray-400">Loading sessions...</div>
        ) : sessions.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <p className="mb-2">No booked sessions found for this {viewMode === 'day' ? 'day' : 'week'}</p>
            <p className="text-sm">Try adjusting your filters or selecting a different {viewMode === 'day' ? 'day' : 'week'}</p>
          </div>
        ) : viewMode === 'day' ? (
          renderDayView()
        ) : (
          renderWeekView()
        )}
      </div>

      {/* Session Details Modal */}
      {showModal && selectedSession && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4" onClick={() => setShowModal(false)}>
          <div className="bg-gray-800 rounded-lg p-6 max-w-2xl w-full border border-gray-700" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-2xl font-bold text-white mb-4">{selectedSession.name}</h2>
            <div className="space-y-3 text-gray-300">
              <p><strong>Type:</strong> {selectedSession.session_type.replace('_', ' ')}</p>
              <p><strong>Date:</strong> {selectedSession.session_date}</p>
              <p><strong>Time:</strong> {selectedSession.start_time} - {selectedSession.end_time}</p>
              <p><strong>Location:</strong> {selectedSession.location_name}</p>
              <p><strong>Trainer:</strong> {selectedSession.trainer_name}</p>
              <p><strong>Capacity:</strong> {selectedSession.bookings_count} / {selectedSession.max_capacity}</p>
              <p><strong>Available:</strong> {selectedSession.available_spots} spots</p>
              
              {selectedSession.bookings && selectedSession.bookings.length > 0 && (
                <div className="mt-4">
                  <h3 className="font-semibold text-white mb-2">Attendees ({selectedSession.bookings.length})</h3>
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    {selectedSession.bookings.map((booking: any) => (
                      <div key={booking.id} className="text-sm bg-gray-700 p-2 rounded">
                        {booking.member_name} ({booking.member_email})
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => {
                  setShowModal(false);
                  setShowAddBookingModal(true);
                }}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                disabled={selectedSession.available_spots <= 0}
              >
                Add Booking
              </button>
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Booking Modal */}
      {showAddBookingModal && selectedSession && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4" onClick={() => setShowAddBookingModal(false)}>
          <div className="bg-gray-800 rounded-lg p-6 max-w-lg w-full border border-gray-700" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-2xl font-bold text-white mb-4">Add Booking to {selectedSession.name}</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Search Member</label>
                <input
                  type="text"
                  value={memberSearch}
                  onChange={(e) => {
                    setMemberSearch(e.target.value);
                    searchMembers(e.target.value);
                  }}
                  placeholder="Type member name or email..."
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
                {members.length > 0 && (
                  <div className="mt-2 bg-gray-700 rounded-lg max-h-48 overflow-y-auto">
                    {members.map(member => (
                      <div
                        key={member.member_id}
                        onClick={() => {
                          setSelectedMember(member);
                          setMemberSearch(`${member.first_name} ${member.last_name}`);
                          setMembers([]);
                        }}
                        className="p-2 hover:bg-gray-600 cursor-pointer text-gray-100"
                      >
                        {member.first_name} {member.last_name} - {member.email}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {selectedMember && (
                <div className="p-3 bg-gray-700 rounded-lg text-white">
                  <strong>Selected:</strong> {selectedMember.first_name} {selectedMember.last_name}
                </div>
              )}
            </div>
            <div className="mt-6 flex gap-3">
              <button
                onClick={handleAddBooking}
                disabled={!selectedMember}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Confirm Booking
              </button>
              <button
                onClick={() => {
                  setShowAddBookingModal(false);
                  setSelectedMember(null);
                  setMemberSearch('');
                  setMembers([]);
                }}
                className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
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

export default BookingsDashboard;
