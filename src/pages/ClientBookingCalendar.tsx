import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { format, startOfWeek, addDays, isSameDay, isAfter, startOfDay, parseISO } from 'date-fns';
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

interface MemberAllocation {
  one_on_one_remaining: number;
  two_on_one_remaining: number;
  group_classes_remaining: number;
  yoga_class_remaining: number;
  sparring_remaining: number;
  run_club_remaining: number;
  open_gym_remaining: number;
}

const sessionTypeColors: { [key: string]: { bg: string; border: string; text: string } } = {
  'two_on_one': { bg: '#DC2626', border: '#DC2626', text: '#FFFFFF' },
  'one_on_one': { bg: '#4CAF50', border: '#4CAF50', text: '#FFFFFF' },
  'group_boxfit': { bg: '#3B82F6', border: '#3B82F6', text: '#FFFFFF' },
  'open_gym': { bg: '#10B981', border: '#10B981', text: '#FFFFFF' },
  'yoga': { bg: '#00BCD4', border: '#00BCD4', text: '#FFFFFF' },
  'sparring': { bg: '#FF9800', border: '#FF9800', text: '#FFFFFF' },
  'run_club': { bg: '#9C27B0', border: '#9C27B0', text: '#FFFFFF' }
};

// Helper function to get display names for session types
const getSessionDisplayName = (sessionType: string): string => {
  const displayNames: { [key: string]: string } = {
    'one_on_one': '1-on-1 Private Session',
    'two_on_one': '2-on-1 Private Session',
    'group_boxfit': 'Group Classes',
    'open_gym': 'Open Gym',
    'yoga': 'Yoga',
    'sparring': 'Sparring',
    'run_club': 'Run Club'
  };
  return displayNames[sessionType] || sessionType.replace('_', ' ');
};

const ClientBookingCalendar: React.FC<{ memberId: string; memberBranch?: string | null; bookingAllowed?: boolean; onBookingComplete?: () => void }> = ({ memberId, memberBranch, bookingAllowed = true, onBookingComplete }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [locations, setLocations] = useState<Location[]>([]);
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<string>('');
  const [selectedSessionType, setSelectedSessionType] = useState<string>('');
  const [selectedTrainer, setSelectedTrainer] = useState<string>('');
  const [sessions, setSessions] = useState<SessionEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedSession, setSelectedSession] = useState<SessionEvent | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [memberAllocations, setMemberAllocations] = useState<MemberAllocation | null>(null);
  const [isBooking, setIsBooking] = useState(false);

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
    fetchTrainers(); // Fetch all trainers initially
    fetchMemberAllocations();
    fetchMemberBranch();
  }, [memberId]);

  // Refresh trainers when session type changes - only show trainers for 1-on-1 and 2-on-1 sessions
  useEffect(() => {
    if (selectedSessionType === 'one_on_one' || selectedSessionType === 'two_on_one') {
      // Only fetch trainers if we have a selected location
      if (selectedLocation) {
        fetchTrainers(selectedLocation);
      }
      // Clear trainer selection when session type changes
      setSelectedTrainer('');
    } else {
      // Clear trainers for other session types (group classes, open gym, etc.)
      setTrainers([]);
      setSelectedTrainer('');
    }
  }, [selectedSessionType, selectedLocation]);

  useEffect(() => {
    fetchSessions();
  }, [currentDate, selectedLocation, selectedSessionType, selectedTrainer]);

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

  const fetchTrainers = async (locationId?: string) => {
    try {
      let query = supabase
        .from('staff_users')
        .select('id, name, surname')
        .eq('role', 'trainer')
        .order('name');

      // Filter trainers by location if specified
      if (locationId) {
        query = query.eq('branch_id', locationId);
      }

      const { data, error } = await query;

      if (error) throw error;
      setTrainers(data || []);
    } catch (error: any) {
      console.error('Error fetching trainers:', error.message);
    }
  };

  const fetchMemberAllocations = async () => {
    try {
      const { data, error } = await supabase
        .from('member_benefit_allocations')
        .select('*')
        .eq('member_id', memberId)
        .maybeSingle();

      if (error) throw error;
      setMemberAllocations(data);
    } catch (error: any) {
      console.error('Error fetching allocations:', error.message);
    }
  };

  const fetchMemberBranch = async () => {
    try {
      const { data: memberData, error: memberError } = await supabase
        .from('members')
        .select('branch')
        .eq('id', memberId)
        .maybeSingle();

      if (memberError) throw memberError;
      
      if (memberData?.branch) {
        // Find the corresponding location ID by matching branch name to location name
        const { data: locationData, error: locationError } = await supabase
          .from('locations')
          .select('id')
          .ilike('name', `${memberData.branch}%`)
          .maybeSingle();

        if (locationError) throw locationError;
        
        if (locationData?.id) {
          // Set the location filter to the member's home club
          setSelectedLocation(locationData.id);
        }
      }
    } catch (error: any) {
      console.error('Error fetching member branch:', error.message);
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
          session_date,
          start_time,
          end_time,
          max_capacity,
          current_bookings,
          location_id,
          trainer_id,
          template_color,
          locations!location_id(name),
          staff_users!trainer_id(name, surname)
        `)
        .gte('session_date', start_date)
        .lte('session_date', end_date)
        .order('session_date')
        .order('start_time');

      // Filter out past sessions
      const today = startOfDay(new Date());
      query = query.gte('session_date', format(today, 'yyyy-MM-dd'));

      // Only show available sessions (current_bookings < max_capacity)
      // Note: We can't use .lt() on computed fields, so we'll filter after fetching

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

      // Filter for available sessions and transform data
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

  const getDateRange = () => {
    const start = format(startOfWeek(currentDate, { weekStartsOn: 1 }), 'yyyy-MM-dd');
    const end = format(addDays(startOfWeek(currentDate, { weekStartsOn: 1 }), 6), 'yyyy-MM-dd');
    return { start_date: start, end_date: end };
  };

  const getAllocationForSessionType = (sessionType: string): number => {
    if (!memberAllocations) return 0;
    
    const mapping: { [key: string]: keyof MemberAllocation } = {
      'one_on_one': 'one_on_one_remaining',
      'two_on_one': 'two_on_one_remaining',
      'group_boxfit': 'group_classes_remaining',
      'yoga': 'yoga_class_remaining',
      'sparring': 'sparring_remaining',
      'run_club': 'run_club_remaining',
      'open_gym': 'open_gym_remaining'
    };

    const field = mapping[sessionType];
    return field ? memberAllocations[field] : 0;
  };

  const getSessionColor = (sessionType: string, templateColor?: string | null) => {
    if (templateColor) {
      // Check if template color is too light for white text
      const isLightColor = isLightColorValue(templateColor);
      return { 
        bg: templateColor, 
        border: templateColor, 
        text: isLightColor ? '#000000' : '#FFFFFF'  // Use black text for light backgrounds
      };
    }
    return sessionTypeColors[sessionType] || { bg: '#6B7280', border: '#6B7280', text: '#FFFFFF' };
  };

  const isLightColorValue = (color: string): boolean => {
    // Remove any spaces and convert to lowercase
    const cleanColor = color.toLowerCase().replace(/\s/g, '');
    
    // Check for light colors by hex value (approximate)
    // Light colors are generally above #E0E0E0 or specific named colors
    const lightHexPatterns = [
      /^#f+/, /^#e+/, /^#d+/,
      'lightblue', 'lightgreen', 'lightyellow', 'lightgray', 'lightgrey',
      'aliceblue', 'antiquewhite', 'aqua', 'aquamarine', 'azure', 'beige',
      'bisque', 'blanchedalmond', 'cadetblue', 'chartreuse', 'coral',
      'cornsilk', 'cyan', 'floralwhite', 'gainsboro', 'ghostwhite',
      'gold', 'honeydew', 'ivory', 'khaki', 'lavender', 'lavenderblush',
      'lemonchiffon', 'lightcoral', 'lightcyan', 'lightgoldenrodyellow',
      'lightpink', 'lightsalmon', 'lightseagreen', 'lightskyblue',
      'lightslategray', 'lightsteelblue', 'lightyellow', 'linen',
      'magenta', 'mintcream', 'mistyrose', 'moccasin', 'navajowhite',
      'oldlace', 'palegoldenrod', 'palegreen', 'paleturquoise',
      'papayawhip', 'peachpuff', 'peru', 'pink', 'plum', 'powderblue',
      'salmon', 'sandybrown', 'seashell', 'skyblue', 'snow',
      'thistle', 'tomato', 'turquoise', 'wheat', 'whitesmoke'
    ];
    
    return lightHexPatterns.some(pattern => {
      if (typeof pattern === 'string') {
        return cleanColor.includes(pattern);
      }
      return pattern.test(cleanColor);
    });
  };

  const isSessionPast = (sessionDate: string, startTime: string): boolean => {
    try {
      const sessionDateTime = parseISO(`${sessionDate}T${startTime}`);
      const now = new Date();
      return sessionDateTime <= now;
    } catch (error) {
      console.error('Error checking session time:', error);
      return false;
    }
  };

  const handleSessionClick = (session: SessionEvent) => {
    if (isSessionPast(session.session_date, session.start_time)) {
      toast.error('This session has already started');
      return;
    }
    setSelectedSession(session);
    setShowModal(true);
  };

  const handleBookSession = async () => {
    if (!selectedSession) return;

    try {
      setIsBooking(true);
      const { data, error } = await supabase.functions.invoke('smart-booking', {
        body: {
          session_id: selectedSession.id,
          member_id: memberId,
          notes: ''
        }
      });

      if (error) throw error;

      const result = data?.data || data;
      toast.success(result.message || 'Booking confirmed!');
      
      setShowModal(false);
      
      // Notify parent component to refresh data
      onBookingComplete?.();
      
      // Auto refresh with slight delay to ensure backend processing is complete
      setTimeout(() => {
        fetchSessions();
        fetchMemberAllocations();
      }, 500);
      
      // Additional refresh after 2 seconds to ensure all data is synchronized
      setTimeout(() => {
        fetchSessions();
        fetchMemberAllocations();
      }, 2000);
      
    } catch (error: any) {
      console.error('Booking error:', error);
      toast.error(error.message || 'Failed to book session');
    } finally {
      setIsBooking(false);
    }
  };

  const clearFilters = () => {
    setSelectedLocation('');
    setSelectedSessionType('');
    setSelectedTrainer('');
  };

  const renderWeekView = () => {
    const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
    const days = [];
    // Show Monday to Saturday only (6 days)
    for (let i = 0; i < 6; i++) {
      days.push(addDays(weekStart, i));
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-7 gap-4">
        {days.map((day) => {
          const dayStr = format(day, 'yyyy-MM-dd');
          const daySessions = sessions.filter((s: any) => {
            // Filter by date
            if (s.session_date !== dayStr) return false;
            
            // Only show sessions if a session type is selected
            if (!selectedSessionType) return false;
            
            // Filter by session type if one is selected
            if (s.session_type !== selectedSessionType) return false;
            
            return true;
          });
          const isPast = !isAfter(day, startOfDay(new Date())) && !isSameDay(day, new Date());

          if (isPast && daySessions.length === 0) return null;

          return (
            <div key={day.toString()} className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
              <div
                className={`p-4 font-display font-bold text-lg ${
                  isSameDay(day, new Date()) 
                    ? 'bg-gradient-to-r from-[#DC2626] to-[#FF9800] text-white' 
                    : 'bg-gray-50 text-gray-900'
                }`}
                style={{ borderBottom: '2px solid #DC2626' }}
              >
                {format(day, 'EEE d')}
              </div>
              <div className="p-3 space-y-3 min-h-[200px]">
                {daySessions.length === 0 ? (
                  <p className="text-gray-400 text-sm text-center mt-8">No sessions available</p>
                ) : (
                  daySessions.map((session: any) => {
                    const colors = getSessionColor(session.session_type, session.template_color);
                    const remaining = getAllocationForSessionType(session.session_type);
                    const availabilityPercent = (session.available_spots / session.max_capacity) * 100;
                    const isLowAvailability = availabilityPercent < 20;
                    const isPastSession = isSessionPast(session.session_date, session.start_time);

                    return (
                      <div
                        key={session.id}
                        onClick={() => !isPastSession && handleSessionClick(session)}
                        className={`p-4 rounded-xl transition-all duration-300 ${
                          isPastSession 
                            ? 'opacity-50 cursor-not-allowed' 
                            : 'cursor-pointer hover:-translate-y-1 hover:scale-[1.02]'
                        }`}
                        style={{
                          backgroundColor: colors.bg,
                          border: `2px solid ${colors.border}`,
                          boxShadow: isPastSession ? '0 2px 8px rgba(0,0,0,0.1)' : '0 4px 12px rgba(0,0,0,0.1)'
                        }}
                        onMouseEnter={(e) => {
                          if (!isPastSession) {
                            e.currentTarget.style.boxShadow = `0 8px 24px ${colors.border}40, 0 4px 12px rgba(0,0,0,0.1)`;
                          }
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.boxShadow = isPastSession ? '0 2px 8px rgba(0,0,0,0.1)' : '0 4px 12px rgba(0,0,0,0.1)';
                        }}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span 
                            className="px-3 py-1 rounded-full text-xs font-bold"
                            style={{ backgroundColor: 'rgba(255,255,255,0.3)', color: colors.text }}
                          >
                            {session.session_type.replace('_', ' ').toUpperCase()}
                          </span>
                          {isPastSession ? (
                            <span className="text-white text-xs font-semibold bg-gray-600 px-2 py-1 rounded-full">STARTED</span>
                          ) : isLowAvailability ? (
                            <span className="text-white text-xs font-semibold bg-orange-500 px-2 py-1 rounded-full">LOW</span>
                          ) : null}
                        </div>
                        <div className="text-2xl font-bold mb-2" style={{ color: colors.text, fontFamily: 'var(--font-display)' }}>
                          {session.start_time.slice(0, 5)}
                        </div>

                        <div className="text-sm mb-3 opacity-80" style={{ color: colors.text }}>
                          {session.location_name}
                        </div>
                        <div className="bg-white bg-opacity-20 rounded-lg p-2">
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-xs" style={{ color: colors.text === '#000000' ? '#000000' : colors.text }}>Availability</span>
                            <span className="text-xs font-bold" style={{ color: colors.text === '#000000' ? '#000000' : colors.text }}>
                              {session.available_spots}/{session.max_capacity}
                            </span>
                          </div>
                          <div className="w-full bg-white bg-opacity-30 rounded-full h-2">
                            <div 
                              className="h-full rounded-full transition-all"
                              style={{ 
                                width: `${availabilityPercent}%`,
                                backgroundColor: isLowAvailability ? '#FF9800' : '#4CAF50'
                              }}
                            />
                          </div>
                        </div>
                        {!isPastSession && remaining > 0 && (
                          <div className="mt-2 text-xs font-semibold text-center py-1 px-2 rounded" style={{ backgroundColor: 'rgba(76, 175, 80, 0.2)', color: colors.text === '#000000' ? '#000000' : colors.text }}>
                            {remaining} remaining in package
                          </div>
                        )}
                        {isPastSession ? (
                          <div className="w-full mt-3 py-2 rounded-lg font-bold text-sm text-center bg-gray-500 text-white cursor-not-allowed">
                            SESSION STARTED
                          </div>
                        ) : (
                          <button 
                            className="w-full mt-3 py-2 rounded-lg font-bold text-sm transition-all"
                            style={{ backgroundColor: 'rgba(255,255,255,0.95)', color: '#000000' }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor = '#FFFFFF';
                              e.currentTarget.style.color = '#000000';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.95)';
                              e.currentTarget.style.color = '#000000';
                            }}
                          >
                            BOOK NOW
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6" style={{ fontFamily: 'var(--font-body)' }}>
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h2 className="text-4xl font-black mb-2" style={{ fontFamily: 'var(--font-display)', color: '#212121' }}>
            Book Your Sessions
          </h2>
          <p className="text-gray-600 text-lg">Find and book your next workout</p>
        </div>

        {/* Filter Bar */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-6 sticky top-4 z-10">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-gray-700" style={{ fontFamily: 'var(--font-display)' }}>FILTER SESSIONS</h3>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-500">Showing {sessions.length} sessions</span>
              {(selectedLocation || selectedSessionType || selectedTrainer) && (
                <button
                  onClick={clearFilters}
                  className="text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
                  style={{ color: '#2196F3', backgroundColor: '#E3F2FD' }}
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentDate(addDays(currentDate, -7))}
                className="flex-1 px-4 py-3 rounded-xl font-semibold transition-all bg-gray-100 text-gray-700 hover:bg-gray-200"
              >
                Previous
              </button>
              <button
                onClick={() => setCurrentDate(addDays(currentDate, 7))}
                className="flex-1 px-4 py-3 rounded-xl font-semibold transition-all bg-gray-100 text-gray-700 hover:bg-gray-200"
              >
                Next
              </button>
            </div>
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="px-4 py-3 bg-gray-50 border border-gray-300 rounded-xl text-gray-900 focus:ring-2 focus:ring-[#DC2626] focus:border-transparent"
            >
              <option value="">All Locations</option>
              {locations.map(loc => (
                <option key={loc.id} value={loc.id}>{loc.name}</option>
              ))}
            </select>
            <select
              value={selectedSessionType}
              onChange={(e) => setSelectedSessionType(e.target.value)}
              className="px-4 py-3 bg-gray-50 border border-gray-300 rounded-xl text-gray-900 focus:ring-2 focus:ring-[#DC2626] focus:border-transparent"
            >
              <option value="">Select Session Type</option>
              {sessionTypes.map(st => (
                <option key={st.value} value={st.value}>{st.label}</option>
              ))}
            </select>
            <select
              value={selectedTrainer}
              onChange={(e) => setSelectedTrainer(e.target.value)}
              className="px-4 py-3 bg-gray-50 border border-gray-300 rounded-xl text-gray-900 focus:ring-2 focus:ring-[#DC2626] focus:border-transparent"
            >
              <option value="">All Trainers</option>
              {trainers.map(trainer => (
                <option key={trainer.id} value={trainer.id}>{trainer.name} {trainer.surname}</option>
              ))}
            </select>
          </div>
          <div className="mt-4 text-center">
            <div className="text-xl font-bold" style={{ fontFamily: 'var(--font-display)', color: '#212121' }}>
              {format(startOfWeek(currentDate, { weekStartsOn: 1 }), 'd MMM')} - {format(addDays(startOfWeek(currentDate, { weekStartsOn: 1 }), 6), 'd MMM yyyy')}
            </div>
          </div>
        </div>

        {/* Calendar */}
        {loading ? (
          <div className="text-center py-20 text-gray-400">Loading sessions...</div>
        ) : (
          renderWeekView()
        )}
      </div>

      {/* Booking Modal */}
      {showModal && selectedSession && (
        <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-3xl p-8 max-w-2xl w-full shadow-2xl" onClick={(e) => e.stopPropagation()} style={{ fontFamily: 'var(--font-body)' }}>
            <div className="flex items-start justify-between mb-6">
              <div>
                <h2 className="text-3xl font-black mb-2" style={{ fontFamily: 'var(--font-display)', color: '#212121' }}>
                  {getSessionDisplayName(selectedSession.session_type)}
                </h2>
                <span 
                  className="inline-block px-4 py-1 rounded-full text-sm font-bold"
                  style={{ 
                    backgroundColor: getSessionColor(selectedSession.session_type).bg,
                    color: '#FFFFFF'
                  }}
                >
                  {selectedSession.session_type.replace('_', ' ').toUpperCase()}
                </span>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="space-y-4 mb-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 p-4 rounded-xl">
                  <p className="text-sm text-gray-700 mb-1" style={{ color: '#374151' }}>Date</p>
                  <p className="font-bold text-lg" style={{ color: '#212121' }}>{format(new Date(selectedSession.session_date), 'EEEE, d MMMM yyyy')}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-xl">
                  <p className="text-sm text-gray-700 mb-1" style={{ color: '#374151' }}>Time</p>
                  <p className="font-bold text-lg" style={{ color: '#212121' }}>{selectedSession.start_time.slice(0, 5)} - {selectedSession.end_time.slice(0, 5)}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-xl">
                  <p className="text-sm text-gray-700 mb-1" style={{ color: '#374151' }}>Location</p>
                  <p className="font-bold text-lg" style={{ color: '#212121' }}>{selectedSession.location_name}</p>
                </div>
              </div>
              
              <div className="bg-gray-50 p-4 rounded-xl">
                <p className="text-sm text-gray-700 mb-2" style={{ color: '#374151' }}>Availability</p>
                <div className="flex items-center gap-4">
                  <div className="flex-1 bg-gray-200 rounded-full h-3">
                    <div 
                      className="h-full rounded-full"
                      style={{ 
                        width: `${(selectedSession.available_spots / selectedSession.max_capacity) * 100}%`,
                        backgroundColor: (selectedSession.available_spots / selectedSession.max_capacity) < 0.2 ? '#FF9800' : '#4CAF50'
                      }}
                    />
                  </div>
                  <span className="font-bold text-lg" style={{ color: '#212121' }}>{selectedSession.available_spots} / {selectedSession.max_capacity}</span>
                </div>
              </div>
              
              {memberAllocations && (
                <div className="p-4 rounded-xl" style={{ backgroundColor: '#FFF3E0' }}>
                  <p className="font-bold mb-2" style={{ color: '#212121' }}>Your Package Allocation:</p>
                  {(() => {
                    const remaining = getAllocationForSessionType(selectedSession.session_type);
                    if (remaining > 0) {
                      return (
                        <p style={{ color: '#4CAF50' }} className="font-semibold">
                          This will use 1 of your {remaining} remaining {selectedSession.session_type.replace('_', ' ')} sessions
                        </p>
                      );
                    } else {
                      return (
                        <p style={{ color: '#FF9800' }} className="font-semibold">
                          You will be billed R150 for this session (no remaining allocations)
                        </p>
                      );
                    }
                  })()}
                </div>
              )}
            </div>
            
            <div className="flex gap-4">
              <button
                onClick={handleBookSession}
                disabled={isBooking}
                className="flex-1 py-4 rounded-xl font-bold text-lg transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-xl"
                style={{ 
                  backgroundColor: '#DC2626',
                  color: '#FFFFFF',
                  fontFamily: 'var(--font-display)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#B91C1C';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#DC2626';
                }}
              >
                {isBooking ? 'Booking...' : 'CONFIRM BOOKING'}
              </button>
              <button
                onClick={() => setShowModal(false)}
                className="px-8 py-4 bg-gray-200 text-gray-800 rounded-xl font-bold transition-all hover:bg-gray-300"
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

export default ClientBookingCalendar;
