import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import ClientBookingCalendar from './ClientBookingCalendar';

const ClientBookingPage: React.FC = () => {
  const [memberId, setMemberId] = useState<string | null>(null);
  const [bookingAllowed, setBookingAllowed] = useState<boolean>(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMemberId();
  }, []);

  const fetchMemberId = async () => {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      
      if (userError) throw userError;
      if (!user) throw new Error('No authenticated user');

      const { data: memberProfile, error: profileError } = await supabase
        .from('members')
        .select('id, booking_allowed')
        .eq('user_id', user.id)
        .maybeSingle();

      if (profileError) throw profileError;
      if (!memberProfile) throw new Error('Member profile not found');
      setMemberId(memberProfile.id);
      setBookingAllowed(memberProfile.booking_allowed !== false); // Default to true if null
    } catch (error: any) {
      console.error('Error fetching member ID:', error.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  if (!memberId) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl text-red-600">Member not found</div>
      </div>
    );
  }

  if (!bookingAllowed) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-2xl mx-auto">
          <div className="bg-red-50 border-2 border-red-200 rounded-lg p-8 text-center">
            <div className="mb-4">
              <svg className="mx-auto h-16 w-16 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-red-900 mb-4">Bookings Temporarily Restricted</h2>
            <p className="text-gray-700 mb-6">
              Your booking privileges have been temporarily suspended due to an outstanding payment issue. 
              You can still log in and view your account, but cannot make new bookings at this time.
            </p>
            <div className="bg-white border border-red-200 rounded-lg p-4 mb-6">
              <h3 className="font-semibold text-gray-900 mb-2">What you can do:</h3>
              <ul className="text-left text-gray-700 space-y-2">
                <li className="flex items-start">
                  <span className="text-red-600 mr-2">•</span>
                  <span>Check your email for payment notifications</span>
                </li>
                <li className="flex items-start">
                  <span className="text-red-600 mr-2">•</span>
                  <span>Contact our office to resolve any payment issues</span>
                </li>
                <li className="flex items-start">
                  <span className="text-red-600 mr-2">•</span>
                  <span>Once payment is processed, bookings will be automatically re-enabled</span>
                </li>
              </ul>
            </div>
            <p className="text-sm text-gray-600">
              Need help? Contact us at: <a href="mailto:support@fightclubsa.com" className="text-red-600 hover:text-red-700 font-semibold">support@fightclubsa.com</a>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return <ClientBookingCalendar memberId={memberId} bookingAllowed={bookingAllowed} />;
};

export default ClientBookingPage;
