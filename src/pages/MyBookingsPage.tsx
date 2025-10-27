import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import MyBookedSessions from './MyBookedSessions';

const MyBookingsPage: React.FC = () => {
  const [memberId, setMemberId] = useState<string | null>(null);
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
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (profileError) throw profileError;
      if (!memberProfile) {
        console.warn('No member profile found for user');
        return;
      }
      setMemberId(memberProfile.id);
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

  return <MyBookedSessions memberId={memberId} />;
};

export default MyBookingsPage;
