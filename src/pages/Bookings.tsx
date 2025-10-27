import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface Location {
  id: string;
  name: string;
}

interface Session {
  id: string;
  session_type: string;
  name: string;
  scheduled_date: string;
  start_time: string;
  end_time: string;
  max_capacity: number;
  current_bookings: number;
  location_id: string;
  locations?: { name: string };
  coach_id?: string;
}

interface Booking {
  id: string;
  session_id: string;
  member_id: string;
  booking_status: string;
  created_at: string;
  gym_sessions?: {
    name: string;
    scheduled_date: string;
    start_time: string;
  };
}

const Bookings: React.FC = () => {
  const [activeView, setActiveView] = useState<'calendar' | 'manage' | 'search'>('calendar');
  const [locations, setLocations] = useState<Location[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<string>('');
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchMemberId, setSearchMemberId] = useState('');
  const [searchResults, setSearchResults] = useState<Booking[]>([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    fetchLocations();
    fetchSessions();
  }, []);

  useEffect(() => {
    if (selectedBranch) {
      fetchSessions();
    }
  }, [selectedBranch]);

  const fetchLocations = async () => {
    try {
      const { data, error } = await supabase
        .from('locations')
        .select('id, name')
        .order('name');

      if (error) throw error;
      setLocations(data || []);
      if (data && data.length > 0) {
        setSelectedBranch(data[0].id);
      }
    } catch (error: any) {
      console.error('Error fetching locations:', error.message);
    }
  };

  const fetchSessions = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from('gym_sessions')
        .select('*, locations(name)')
        .eq('is_active', true)
        .order('scheduled_date', { ascending: true })
        .order('start_time', { ascending: true });

      if (selectedBranch) {
        query = query.eq('location_id', selectedBranch);
      }

      const { data, error } = await query;

      if (error) throw error;
      setSessions(data || []);
    } catch (error: any) {
      console.error('Error fetching sessions:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const searchMemberBookings = async () => {
    if (!searchMemberId) {
      alert('Please enter a member ID');
      return;
    }

    try {
      setLoading(true);
      let query = supabase
        .from('gym_bookings')
        .select('*, gym_sessions(name, scheduled_date, start_time)')
        .eq('member_id', searchMemberId)
        .order('created_at', { ascending: false });

      if (startDate) {
        query = query.gte('created_at', startDate);
      }
      if (endDate) {
        query = query.lte('created_at', endDate);
      }

      const { data, error } = await query;

      if (error) throw error;
      setSearchResults(data || []);
    } catch (error: any) {
      console.error('Error searching bookings:', error.message);
      alert('Error searching bookings: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const getSessionTypeColor = (type: string) => {
    const colors: { [key: string]: string } = {
      'one_on_one': 'bg-blue-100 text-blue-800',
      'two_on_one': 'bg-purple-100 text-purple-800',
      'group_boxfit': 'bg-red-100 text-red-800',
      'open_gym': 'bg-green-100 text-green-800',
      'yoga': 'bg-pink-100 text-pink-800',
      'sparring': 'bg-orange-100 text-orange-800',
      'run_club': 'bg-teal-100 text-teal-800',
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  const getCapacityColor = (current: number, max: number) => {
    const percentage = (current / max) * 100;
    if (percentage >= 90) return 'text-red-600';
    if (percentage >= 75) return 'text-orange-600';
    return 'text-green-600';
  };

  return (
    <div className="space-y-6">
      {/* Header with View Tabs */}
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Bookings Management</h1>
        
        {/* View Selection Buttons */}
        <div className="flex gap-2 border-b border-gray-200">
          <button
            onClick={() => setActiveView('calendar')}
            className={`px-6 py-3 font-medium transition-colors ${
              activeView === 'calendar'
                ? 'text-red-600 border-b-2 border-red-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Session Calendar
          </button>
          <button
            onClick={() => setActiveView('manage')}
            className={`px-6 py-3 font-medium transition-colors ${
              activeView === 'manage'
                ? 'text-red-600 border-b-2 border-red-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Manage Sessions
          </button>
          <button
            onClick={() => setActiveView('search')}
            className={`px-6 py-3 font-medium transition-colors ${
              activeView === 'search'
                ? 'text-red-600 border-b-2 border-red-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            View Bookings
          </button>
        </div>
      </div>

      {/* View 1: Session Calendar */}
      {activeView === 'calendar' && (
        <div className="space-y-4">
          {/* Branch Filter */}
          <div className="bg-white rounded-lg shadow p-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Branch</label>
            <select
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              className="w-full max-w-md px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
            >
              <option value="">All Branches</option>
              {locations.map(location => (
                <option key={location.id} value={location.id}>{location.name}</option>
              ))}
            </select>
          </div>

          {/* Sessions List */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Upcoming Sessions</h2>
              {loading ? (
                <div className="text-center py-8 text-gray-600">Loading sessions...</div>
              ) : sessions.length === 0 ? (
                <div className="text-center py-8 text-gray-600">No sessions found</div>
              ) : (
                <div className="space-y-3">
                  {sessions.map((session) => (
                    <div
                      key={session.id}
                      className="border border-gray-200 rounded-lg p-4 hover:border-red-300 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getSessionTypeColor(session.session_type)}`}>
                              {session.session_type.replace('_', ' ').toUpperCase()}
                            </span>
                            <h3 className="font-semibold text-gray-900">{session.name}</h3>
                          </div>
                          <div className="text-sm text-gray-600">
                            <span className="mr-4">📅 {session.scheduled_date}</span>
                            <span className="mr-4">⏰ {session.start_time} - {session.end_time}</span>
                            <span>📍 {session.locations?.name || 'N/A'}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`text-sm font-semibold ${getCapacityColor(session.current_bookings || 0, session.max_capacity)}`}>
                            {session.current_bookings || 0} / {session.max_capacity}
                          </div>
                          <div className="text-xs text-gray-500">Capacity</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* View 2: Manage Sessions */}
      {activeView === 'manage' && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Manage Sessions</h2>
          
          <div className="space-y-4">
            {/* Session Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">Select Session</label>
              <select
                onChange={(e) => {
                  const session = sessions.find(s => s.id === e.target.value);
                  setSelectedSession(session || null);
                }}
                className="w-full max-w-md px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              >
                <option value="">Choose a session...</option>
                {sessions.map((session) => (
                  <option key={session.id} value={session.id}>
                    {session.name} - {session.scheduled_date} {session.start_time}
                  </option>
                ))}
              </select>
            </div>

            {/* Selected Session Details */}
            {selectedSession && (
              <div className="border border-gray-200 rounded-lg p-4">
                <h3 className="font-semibold text-gray-900 mb-3">Session Details</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Type:</span>
                    <span className="ml-2 font-medium">{selectedSession.session_type.replace('_', ' ')}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Date:</span>
                    <span className="ml-2 font-medium">{selectedSession.scheduled_date}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Time:</span>
                    <span className="ml-2 font-medium">{selectedSession.start_time} - {selectedSession.end_time}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Capacity:</span>
                    <span className={`ml-2 font-medium ${getCapacityColor(selectedSession.current_bookings || 0, selectedSession.max_capacity)}`}>
                      {selectedSession.current_bookings || 0} / {selectedSession.max_capacity}
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-gray-200">
                  <p className="text-sm text-gray-600 mb-2">Manage bookings for this session:</p>
                  <div className="flex gap-2">
                    <button className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors">
                      Add Person
                    </button>
                    <button className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors">
                      View Attendees
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* View 3: View Bookings */}
      {activeView === 'search' && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Search Member Bookings</h2>
          
          <div className="space-y-4">
            {/* Search Form */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">Member ID</label>
                <input
                  type="text"
                  value={searchMemberId}
                  onChange={(e) => setSearchMemberId(e.target.value)}
                  placeholder="Enter member ID"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
                />
              </div>
            </div>

            <button
              onClick={searchMemberBookings}
              disabled={loading}
              className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors"
            >
              {loading ? 'Searching...' : 'Search Bookings'}
            </button>

            {/* Search Results */}
            {searchResults.length > 0 && (
              <div className="mt-6">
                <h3 className="font-semibold text-gray-900 mb-3">Bookings Found ({searchResults.length})</h3>
                <div className="space-y-2">
                  {searchResults.map((booking) => (
                    <div key={booking.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium text-gray-900">
                            {booking.gym_sessions?.name || 'Session Name'}
                          </div>
                          <div className="text-sm text-gray-600">
                            {booking.gym_sessions?.scheduled_date} at {booking.gym_sessions?.start_time}
                          </div>
                        </div>
                        <div className="text-right">
                          <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                            booking.booking_status === 'confirmed' ? 'bg-green-100 text-green-800' :
                            booking.booking_status === 'cancelled' ? 'bg-red-100 text-red-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {booking.booking_status.toUpperCase()}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Bookings;
