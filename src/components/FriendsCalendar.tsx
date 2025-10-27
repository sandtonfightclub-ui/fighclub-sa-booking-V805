import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

interface FriendBooking {
  id: string;
  member_id: string;
  session_id: string;
  booking_date: string;
  status: string;
  friend_name: string;
  friend_email: string;
  session_details: {
    id: string;
    session_name: string;
    session_type: string;
    session_date: string;
    start_time: string;
    end_time: string;
    location_id: string;
    trainer_id: string;
  } | null;
}

const FriendsCalendar = () => {
  const [friendsBookings, setFriendsBookings] = useState<FriendBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchFriendsBookings();

    // Set up real-time subscription for booking updates
    const subscription = supabase
      .channel('friends_bookings_changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'bookings'
      }, () => {
        fetchFriendsBookings();
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const fetchFriendsBookings = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error: functionError } = await supabase.functions.invoke('get-friends-bookings');

      if (functionError) {
        throw functionError;
      }

      if (data?.error) {
        throw new Error(data.error.message);
      }

      setFriendsBookings(data?.data?.friendsBookings || []);

    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const groupBookingsByDate = (bookings: FriendBooking[]) => {
    const grouped: { [key: string]: FriendBooking[] } = {};

    bookings.forEach(booking => {
      const date = booking.session_details?.session_date || booking.booking_date;
      if (!grouped[date]) {
        grouped[date] = [];
      }
      grouped[date].push(booking);
    });

    return grouped;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === tomorrow.toDateString()) {
      return 'Tomorrow';
    } else {
      return date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    }
  };

  if (loading) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-6">
        <p className="text-gray-400 text-center">Loading friends' bookings...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-6">
        <p className="text-red-400 text-center">Error: {error}</p>
      </div>
    );
  }

  // Filter to upcoming bookings only
  const upcomingBookings = friendsBookings.filter(booking => {
    const sessionDate = booking.session_details?.session_date || booking.booking_date;
    return new Date(sessionDate) >= new Date();
  });

  const groupedBookings = groupBookingsByDate(upcomingBookings);
  const sortedDates = Object.keys(groupedBookings).sort();

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-white">Friends' Upcoming Sessions</h3>
        <button
          onClick={fetchFriendsBookings}
          className="text-gray-400 hover:text-white transition-colors"
          title="Refresh"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      </div>

      {upcomingBookings.length === 0 ? (
        <div className="text-center py-8">
          <svg className="w-16 h-16 text-gray-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <p className="text-gray-400 text-sm">No upcoming sessions from your friends</p>
          <p className="text-gray-500 text-xs mt-2">When your friends book sessions, they'll appear here</p>
        </div>
      ) : (
        <div className="space-y-6">
          {sortedDates.map((date) => (
            <div key={date}>
              <h4 className="text-white font-semibold mb-3 flex items-center gap-2">
                <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                {formatDate(date)}
              </h4>
              <div className="space-y-2 ml-7">
                {groupedBookings[date].map((booking) => (
                  <div key={booking.id} className="bg-gray-900/50 border border-gray-700 rounded-lg p-3 hover:bg-gray-900/70 transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <div className="w-8 h-8 bg-gradient-to-br from-red-600 to-red-700 rounded-full flex items-center justify-center text-white text-xs font-bold">
                            {booking.friend_name.split(' ').map(n => n.charAt(0)).join('')}
                          </div>
                          <p className="text-white font-medium">{booking.friend_name}</p>
                        </div>
                        {booking.session_details && (
                          <div className="ml-10">
                            <p className="text-gray-300 text-sm font-medium">
                              {booking.session_details.session_name || booking.session_details.session_type}
                            </p>
                            <p className="text-gray-400 text-xs">
                              {booking.session_details.start_time} - {booking.session_details.end_time}
                            </p>
                          </div>
                        )}
                      </div>
                      <span className="text-green-400 text-xs font-medium px-2 py-1 bg-green-500/20 rounded-full">
                        Booked
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default FriendsCalendar;
