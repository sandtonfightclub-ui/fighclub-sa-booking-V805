import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

interface Friend {
  id: string;
  member_id: string;
  first_name: string;
  last_name: string;
  email: string;
  friendship_id: string;
  friendship_date: string;
}

const FriendsList = () => {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  useEffect(() => {
    fetchFriends();
  }, []);

  const fetchFriends = async () => {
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

      // Get all friendships
      const { data: friendships, error: friendshipsError } = await supabase
        .from('friendships')
        .select('*')
        .or(`member1_id.eq.${memberData.id},member2_id.eq.${memberData.id}`);

      if (friendshipsError) throw friendshipsError;

      if (!friendships || friendships.length === 0) {
        setFriends([]);
        setLoading(false);
        return;
      }

      // Get friend member IDs
      const friendIds = friendships.map(f =>
        f.member1_id === memberData.id ? f.member2_id : f.member1_id
      );

      // Fetch friend details
      const { data: friendsData, error: friendsError } = await supabase
        .from('members')
        .select('id, first_name, last_name, email')
        .in('id', friendIds);

      if (friendsError) throw friendsError;

      // Combine friendships with member details
      const friendsWithDetails = friendsData?.map(friend => {
        const friendship = friendships.find(f =>
          f.member1_id === friend.id || f.member2_id === friend.id
        );
        return {
          ...friend,
          member_id: friend.id,
          friendship_id: friendship?.id || '',
          friendship_date: friendship?.created_at || ''
        };
      }) || [];

      setFriends(friendsWithDetails);

    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveFriend = async (friendshipId: string, friendName: string) => {
    if (!confirm(`Are you sure you want to remove ${friendName} from your FC Friends?`)) {
      return;
    }

    setRemovingId(friendshipId);
    try {
      const { error: deleteError } = await supabase
        .from('friendships')
        .delete()
        .eq('id', friendshipId);

      if (deleteError) throw deleteError;

      await fetchFriends();
    } catch (err: any) {
      alert(err.message || 'Failed to remove friend');
    } finally {
      setRemovingId(null);
    }
  };

  if (loading) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-6">
        <p className="text-gray-400 text-center">Loading friends...</p>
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

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-6">
      <h3 className="text-xl font-bold text-white mb-4">
        Your FC Friends ({friends.length})
      </h3>

      {friends.length === 0 ? (
        <div className="text-center py-8">
          <svg className="w-16 h-16 text-gray-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          <p className="text-gray-400 text-sm">You don't have any FC Friends yet</p>
          <p className="text-gray-500 text-xs mt-2">Send friend requests to connect with other members</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {friends.map((friend) => (
            <div key={friend.friendship_id} className="bg-gray-900/50 border border-gray-700 rounded-lg p-4 hover:bg-gray-900/70 transition-colors">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-10 h-10 bg-gradient-to-br from-red-600 to-red-700 rounded-full flex items-center justify-center">
                      <span className="text-white font-bold">
                        {friend.first_name.charAt(0)}{friend.last_name.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <p className="text-white font-medium">
                        {friend.first_name} {friend.last_name}
                      </p>
                      <p className="text-gray-400 text-xs">{friend.email}</p>
                    </div>
                  </div>
                  <p className="text-gray-500 text-xs mt-2">
                    Friends since {new Date(friend.friendship_date).toLocaleDateString()}
                  </p>
                </div>
                <button
                  onClick={() => handleRemoveFriend(friend.friendship_id, `${friend.first_name} ${friend.last_name}`)}
                  disabled={removingId === friend.friendship_id}
                  className="text-red-400 hover:text-red-300 transition-colors disabled:opacity-50"
                  title="Remove friend"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default FriendsList;
