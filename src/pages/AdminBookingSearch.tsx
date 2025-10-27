import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

interface BookingResult {
  id: string;
  member_name: string;
  member_email: string;
  session_type: string;
  session_name: string;
  session_date: string;
  start_time: string;
  location_name: string;
  trainer_name: string;
  booking_status: string;
  booked_by: string;
}

const AdminBookingSearch: React.FC = () => {
  const [clientName, setClientName] = useState('');
  const [email, setEmail] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sessionType, setSessionType] = useState('');
  const [location, setLocation] = useState('');
  const [results, setResults] = useState<BookingResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [locations, setLocations] = useState<any[]>([]);

  const sessionTypes = [
    { value: 'two_on_one', label: '2 on 1 Private' },
    { value: 'one_on_one', label: '1 on 1 Private' },
    { value: 'group_boxfit', label: 'Group Classes' },
    { value: 'open_gym', label: 'Open Gym' },
    { value: 'yoga', label: 'Yoga' },
    { value: 'sparring', label: 'Sparring' },
    { value: 'run_club', label: 'Run Club' }
  ];

  React.useEffect(() => {
    fetchLocations();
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
    }
  };

  const handleSearch = async () => {
    try {
      setLoading(true);
      
      let query = supabase
        .from('gym_bookings')
        .select(`
          id,
          booking_status,
          booked_by_staff_id,
          members:member_id(first_name, last_name, email),
          gym_sessions:session_id(
            session_type,
            name,
            session_date,
            start_time,
            locations:location_id(name),
            staff_users:trainer_id(name, surname)
          )
        `)
        .order('created_at', { ascending: false });

      const { data, error } = await query;

      if (error) throw error;

      let filtered = (data || []).map((b: any) => ({
        id: b.id,
        member_name: b.members ? `${b.members.first_name} ${b.members.last_name}` : 'Unknown',
        member_email: b.members?.email || '',
        session_type: b.gym_sessions?.session_type || '',
        session_name: b.gym_sessions?.name || '',
        session_date: b.gym_sessions?.session_date || '',
        start_time: b.gym_sessions?.start_time || '',
        location_name: b.gym_sessions?.locations?.name || 'Unknown',
        trainer_name: b.gym_sessions?.staff_users ? `${b.gym_sessions.staff_users.name} ${b.gym_sessions.staff_users.surname}` : 'Unknown',
        booking_status: b.booking_status || 'confirmed',
        booked_by: b.booked_by_staff_id ? 'Staff' : 'Self'
      }));

      // Apply client-side filters
      if (clientName) {
        filtered = filtered.filter(r => 
          r.member_name.toLowerCase().includes(clientName.toLowerCase())
        );
      }
      if (email) {
        filtered = filtered.filter(r => 
          r.member_email.toLowerCase().includes(email.toLowerCase())
        );
      }
      if (sessionType) {
        filtered = filtered.filter(r => r.session_type === sessionType);
      }
      if (location) {
        filtered = filtered.filter(r => r.location_name === location);
      }
      if (startDate) {
        filtered = filtered.filter(r => r.session_date >= startDate);
      }
      if (endDate) {
        filtered = filtered.filter(r => r.session_date <= endDate);
      }

      setResults(filtered);
      
      if (filtered.length === 0) {
        toast('No bookings found matching your search criteria');
      } else {
        toast.success(`Found ${filtered.length} booking${filtered.length !== 1 ? 's' : ''}`);
      }
    } catch (error: any) {
      console.error('Error searching bookings:', error.message);
      toast.error('Failed to search bookings: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = () => {
    if (results.length === 0) {
      toast.error('No results to export');
      return;
    }

    const headers = ['Member Name', 'Email', 'Session Type', 'Session', 'Date', 'Time', 'Location', 'Trainer', 'Status', 'Booked By'];
    const rows = results.map(r => [
      r.member_name,
      r.member_email,
      r.session_type,
      r.session_name,
      r.session_date,
      r.start_time,
      r.location_name,
      r.trainer_name,
      r.booking_status,
      r.booked_by
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bookings_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success('Export completed');
  };

  const clearFilters = () => {
    setClientName('');
    setEmail('');
    setStartDate('');
    setEndDate('');
    setSessionType('');
    setLocation('');
    setResults([]);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6" style={{ fontFamily: 'var(--font-body)' }}>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-black mb-2" style={{ fontFamily: 'var(--font-display)', color: '#212121' }}>
            Booking Search
          </h1>
          <p className="text-gray-600 text-lg">Search and export booking records</p>
        </div>

        {/* Search Form */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Client Name</label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Search by name..."
                className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#DC2626] focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Search by email..."
                className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#DC2626] focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Session Type</label>
              <select
                value={sessionType}
                onChange={(e) => setSessionType(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#DC2626] focus:border-transparent"
              >
                <option value="">All Types</option>
                {sessionTypes.map(st => (
                  <option key={st.value} value={st.value}>{st.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Location</label>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#DC2626] focus:border-transparent"
              >
                <option value="">All Locations</option>
                {locations.map(loc => (
                  <option key={loc.id} value={loc.name}>{loc.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#DC2626] focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#DC2626] focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex gap-4">
            <button
              onClick={handleSearch}
              disabled={loading}
              className="px-8 py-3 rounded-xl font-bold text-white transition-all shadow-lg disabled:opacity-50"
              style={{ backgroundColor: '#2196F3', fontFamily: 'var(--font-display)' }}
            >
              {loading ? 'Searching...' : 'SEARCH'}
            </button>
            <button
              onClick={clearFilters}
              className="px-8 py-3 rounded-xl font-bold bg-gray-200 text-gray-700 transition-all hover:bg-gray-300"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Clear Filters
            </button>
            {results.length > 0 && (
              <button
                onClick={exportToCSV}
                className="px-8 py-3 rounded-xl font-bold bg-green-500 text-white transition-all hover:bg-green-600 shadow-lg ml-auto"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Export to CSV
              </button>
            )}
          </div>
        </div>

        {/* Results */}
        {results.length > 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-xl font-bold" style={{ fontFamily: 'var(--font-display)', color: '#212121' }}>
                Search Results ({results.length})
              </h2>
            </div>
            
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Member</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Session</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Date & Time</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Location</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Trainer</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Booked By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {results.map((result) => (
                    <tr key={result.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="font-semibold text-gray-900">{result.member_name}</div>
                          <div className="text-sm text-gray-500">{result.member_email}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <div className="font-semibold text-gray-900">{result.session_name}</div>
                          <div className="text-sm text-gray-500">{result.session_type.replace('_', ' ')}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="font-semibold text-gray-900">{format(new Date(result.session_date), 'd MMM yyyy')}</div>
                          <div className="text-sm text-gray-500">{result.start_time.slice(0, 5)}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {result.location_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {result.trainer_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span 
                          className="px-3 py-1 rounded-full text-xs font-bold"
                          style={{
                            backgroundColor: result.booked_by === 'Staff' ? '#BBDEFB' : '#FFE5D6',
                            color: result.booked_by === 'Staff' ? '#0D47A1' : '#BF360C'
                          }}
                        >
                          {result.booked_by}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden p-4 space-y-4">
              {results.map((result) => (
                <div key={result.id} className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                  <div className="mb-3">
                    <div className="font-bold text-lg">{result.member_name}</div>
                    <div className="text-sm text-gray-600">{result.member_email}</div>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="font-semibold">Session:</span> {result.session_name}
                    </div>
                    <div>
                      <span className="font-semibold">Type:</span> {result.session_type.replace('_', ' ')}
                    </div>
                    <div>
                      <span className="font-semibold">Date:</span> {format(new Date(result.session_date), 'd MMM yyyy')} at {result.start_time.slice(0, 5)}
                    </div>
                    <div>
                      <span className="font-semibold">Location:</span> {result.location_name}
                    </div>
                    <div>
                      <span className="font-semibold">Trainer:</span> {result.trainer_name}
                    </div>
                    <div>
                      <span className="font-semibold">Booked By:</span> {result.booked_by}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : !loading && (clientName || email || startDate || endDate || sessionType || location) ? (
          <div className="bg-white rounded-2xl p-20 text-center shadow-sm border border-gray-200">
            <svg className="w-20 h-20 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h3 className="text-2xl font-bold text-gray-600 mb-2" style={{ fontFamily: 'var(--font-display)' }}>
              No results found
            </h3>
            <p className="text-gray-500">Try adjusting your search criteria</p>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default AdminBookingSearch;
