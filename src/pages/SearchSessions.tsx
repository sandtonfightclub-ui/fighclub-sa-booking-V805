import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';

interface Location {
  id: string;
  name: string;
}

interface Trainer {
  id: string;
  name: string;
  surname: string;
}

interface SessionResult {
  booking_id: string;
  member_id: string;
  member_name: string;
  member_email: string;
  session_id: string;
  session_name: string;
  session_date: string;
  start_time: string;
  end_time: string;
  location_name: string;
  trainer_name: string;
  status: string;
  booking_notes: string;
}

const SearchSessions: React.FC = () => {
  const [memberSearch, setMemberSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedTrainer, setSelectedTrainer] = useState('');
  const [locations, setLocations] = useState<Location[]>([]);
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [results, setResults] = useState<SessionResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [members, setMembers] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    fetchLocations();
    fetchTrainers();
  }, []);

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
      toast.error('Failed to fetch locations');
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
      toast.error('Failed to fetch trainers');
    }
  };

  const searchMembers = async (query: string) => {
    if (query.length < 2) {
      setMembers([]);
      setShowSuggestions(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('members')
        .select('id, first_name, last_name, email')
        .or(`first_name.ilike.%${query}%,last_name.ilike.%${query}%,email.ilike.%${query}%`)
        .limit(10);

      if (error) throw error;
      setMembers(data || []);
      setShowSuggestions(true);
    } catch (error: any) {
      console.error('Error searching members:', error.message);
    }
  };

  const handleSearch = async () => {
    if (!memberSearch) {
      toast.error('Please enter a member name');
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase.functions.invoke('search-member-sessions', {
        body: {
          member_name: memberSearch,
          start_date: startDate || null,
          end_date: endDate || null,
          location_id: selectedLocation || null,
          trainer_id: selectedTrainer || null
        }
      });

      if (error) throw error;
      setResults(data?.data || []);
      
      if (data?.data?.length === 0) {
        toast('No bookings found for the specified criteria');
      } else {
        toast.success(`Found ${data?.data?.length} booking(s)`);
      }
    } catch (error: any) {
      console.error('Error searching sessions:', error.message);
      toast.error('Failed to search sessions');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      'confirmed': 'bg-green-900 text-green-100',
      'completed': 'bg-blue-900 text-blue-100',
      'cancelled': 'bg-red-900 text-red-100',
      'no_show': 'bg-gray-700 text-gray-200',
      'waitlist': 'bg-yellow-900 text-yellow-100',
    };
    return colors[status] || 'bg-gray-700 text-gray-200';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gray-800 rounded-lg shadow-lg p-6 border border-gray-700">
        <h1 className="text-2xl font-bold text-white mb-6">Search Member Sessions</h1>

        {/* Search Form */}
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Member Search */}
            <div className="relative">
              <label className="block text-sm font-medium text-gray-300 mb-2">Member Name</label>
              <input
                type="text"
                value={memberSearch}
                onChange={(e) => {
                  setMemberSearch(e.target.value);
                  searchMembers(e.target.value);
                }}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                onFocus={() => members.length > 0 && setShowSuggestions(true)}
                placeholder="Type member name or email..."
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-red-500 focus:border-transparent"
              />
              {showSuggestions && members.length > 0 && (
                <div className="absolute z-10 w-full mt-1 bg-gray-700 border border-gray-600 rounded-lg max-h-48 overflow-y-auto shadow-lg">
                  {members.map(member => (
                    <div
                      key={member.id}
                      onClick={() => {
                        setMemberSearch(`${member.first_name} ${member.last_name}`);
                        setShowSuggestions(false);
                      }}
                      className="p-2 hover:bg-gray-600 cursor-pointer text-white"
                    >
                      <div className="font-medium">{member.first_name} {member.last_name}</div>
                      <div className="text-xs text-gray-400">{member.email}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Date Range */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Location Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Location (Optional)</label>
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
              >
                <option value="">All Locations</option>
                {locations.map(loc => (
                  <option key={loc.id} value={loc.id}>{loc.name}</option>
                ))}
              </select>
            </div>

            {/* Trainer Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Trainer (Optional)</label>
              <select
                value={selectedTrainer}
                onChange={(e) => setSelectedTrainer(e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
              >
                <option value="">All Trainers</option>
                {trainers.map(trainer => (
                  <option key={trainer.id} value={trainer.id}>{trainer.name} {trainer.surname}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Search Button */}
          <div>
            <button
              onClick={handleSearch}
              disabled={loading || !memberSearch}
              className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
            >
              {loading ? 'Searching...' : 'Search Bookings'}
            </button>
          </div>
        </div>
      </div>

      {/* Results */}
      {results.length > 0 && (
        <div className="bg-gray-800 rounded-lg shadow-lg overflow-hidden border border-gray-700">
          <div className="p-6">
            <h2 className="text-xl font-semibold text-white mb-4">
              Bookings Found ({results.length})
            </h2>
            
            {/* Results Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-900">
                  <tr>
                    <th className="px-4 py-3 text-gray-300 font-medium">Date</th>
                    <th className="px-4 py-3 text-gray-300 font-medium">Time</th>
                    <th className="px-4 py-3 text-gray-300 font-medium">Session</th>
                    <th className="px-4 py-3 text-gray-300 font-medium">Location</th>
                    <th className="px-4 py-3 text-gray-300 font-medium">Trainer</th>
                    <th className="px-4 py-3 text-gray-300 font-medium">Member</th>
                    <th className="px-4 py-3 text-gray-300 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {results.map((result) => (
                    <tr key={result.booking_id} className="hover:bg-gray-750 transition-colors">
                      <td className="px-4 py-3 text-white">{result.session_date}</td>
                      <td className="px-4 py-3 text-gray-300">{result.start_time} - {result.end_time}</td>
                      <td className="px-4 py-3 text-white font-medium">{result.session_name}</td>
                      <td className="px-4 py-3 text-gray-300">{result.location_name}</td>
                      <td className="px-4 py-3 text-gray-300">{result.trainer_name}</td>
                      <td className="px-4 py-3 text-gray-300">
                        <div>{result.member_name}</div>
                        <div className="text-xs text-gray-400">{result.member_email}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(result.status)}`}>
                          {result.status.toUpperCase()}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* No Results Message */}
      {!loading && results.length === 0 && memberSearch && (
        <div className="bg-gray-800 rounded-lg shadow-lg p-12 text-center border border-gray-700">
          <p className="text-gray-400 text-lg">
            No bookings found. Try adjusting your search criteria.
          </p>
        </div>
      )}
    </div>
  );
};

export default SearchSessions;
