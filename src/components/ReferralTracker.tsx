import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

interface Referral {
  id: string;
  friend_name: string;
  friend_surname: string;
  friend_email: string;
  friend_phone: string | null;
  status: string;
  created_at: string;
  joined_at: string | null;
}

const ReferralTracker = () => {
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchReferrals();

    // Set up real-time subscription for referral updates
    const subscription = supabase
      .channel('referrals_changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'referrals'
      }, () => {
        fetchReferrals();
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const fetchReferrals = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Get current member ID
      const { data: memberData } = await supabase
        .from('members')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!memberData) throw new Error('Member not found');

      // Fetch referrals
      const { data: referralsData, error: referralsError } = await supabase
        .from('referrals')
        .select('*')
        .eq('referrer_id', memberData.id)
        .order('created_at', { ascending: false });

      if (referralsError) throw referralsError;

      setReferrals(referralsData || []);

    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500';
      case 'joined':
        return 'bg-green-500/20 text-green-400 border-green-500';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending':
        return 'Pending';
      case 'joined':
        return 'Joined';
      default:
        return status;
    }
  };

  if (loading) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-6">
        <p className="text-gray-400 text-center">Loading referrals...</p>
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

  const pendingCount = referrals.filter(r => r.status === 'pending').length;
  const joinedCount = referrals.filter(r => r.status === 'joined').length;

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-white">Your Referrals</h3>
        <div className="flex gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-yellow-400">{pendingCount}</p>
            <p className="text-xs text-gray-400">Pending</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-green-400">{joinedCount}</p>
            <p className="text-xs text-gray-400">Joined</p>
          </div>
        </div>
      </div>

      {referrals.length === 0 ? (
        <div className="text-center py-8">
          <svg className="w-16 h-16 text-gray-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
          </svg>
          <p className="text-gray-400 text-sm">You haven't referred anyone yet</p>
          <p className="text-gray-500 text-xs mt-2">Start referring friends to earn rewards</p>
        </div>
      ) : (
        <div className="space-y-3">
          {referrals.map((referral) => (
            <div key={referral.id} className="bg-gray-900/50 border border-gray-700 rounded-lg p-4">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <p className="text-white font-medium">
                    {referral.friend_name} {referral.friend_surname}
                  </p>
                  <p className="text-gray-400 text-sm">{referral.friend_email}</p>
                  {referral.friend_phone && (
                    <p className="text-gray-500 text-xs">{referral.friend_phone}</p>
                  )}
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(referral.status)}`}>
                  {getStatusText(referral.status)}
                </span>
              </div>
              <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
                <div className="flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span>Referred {new Date(referral.created_at).toLocaleDateString()}</span>
                </div>
                {referral.joined_at && (
                  <div className="flex items-center gap-1 text-green-400">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>Joined {new Date(referral.joined_at).toLocaleDateString()}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ReferralTracker;
