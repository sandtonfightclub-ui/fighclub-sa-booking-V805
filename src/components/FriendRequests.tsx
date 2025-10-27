import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

interface FriendRequest {
  id: string;
  requester_id: string;
  recipient_email: string;
  recipient_id: string | null;
  status: string;
  created_at: string;
  requester_name?: string;
  requester_email?: string;
}

const FriendRequests = () => {
  const [incomingRequests, setIncomingRequests] = useState<FriendRequest[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<FriendRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Get current member ID
      const { data: memberData } = await supabase
        .from('members')
        .select('id, email')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!memberData) throw new Error('Member not found');

      // Fetch incoming requests (pending requests where I am the recipient)
      const { data: incoming } = await supabase
        .from('friend_requests')
        .select('*')
        .eq('recipient_id', memberData.id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      // Fetch outgoing requests (pending requests I sent)
      const { data: outgoing } = await supabase
        .from('friend_requests')
        .select('*')
        .eq('requester_id', memberData.id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      // Get requester details for incoming requests
      if (incoming && incoming.length > 0) {
        const requesterIds = incoming.map(r => r.requester_id);
        const { data: requesters } = await supabase
          .from('members')
          .select('id, first_name, last_name, email')
          .in('id', requesterIds);

        const incomingWithNames = incoming.map(req => {
          const requester = requesters?.find(m => m.id === req.requester_id);
          return {
            ...req,
            requester_name: requester ? `${requester.first_name} ${requester.last_name}` : 'Unknown',
            requester_email: requester?.email
          };
        });
        setIncomingRequests(incomingWithNames);
      } else {
        setIncomingRequests([]);
      }

      setOutgoingRequests(outgoing || []);

    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (requestId: string) => {
    setProcessingId(requestId);
    try {
      // Get current session to pass authorization header
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const { data, error: functionError } = await supabase.functions.invoke('manage-friend-request', {
        body: {
          action: 'accept',
          requestId
        },
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      });

      if (functionError) throw functionError;
      if (data?.error) throw new Error(data.error.message);

      await fetchRequests();
    } catch (err: any) {
      alert(err.message || 'Failed to accept request');
    } finally {
      setProcessingId(null);
    }
  };

  const handleDecline = async (requestId: string) => {
    setProcessingId(requestId);
    try {
      // Get current session to pass authorization header
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const { data, error: functionError } = await supabase.functions.invoke('manage-friend-request', {
        body: {
          action: 'decline',
          requestId
        },
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      });

      if (functionError) throw functionError;
      if (data?.error) throw new Error(data.error.message);

      await fetchRequests();
    } catch (err: any) {
      alert(err.message || 'Failed to decline request');
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-6">
        <p className="text-gray-400 text-center">Loading requests...</p>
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
    <div className="space-y-6">
      {/* Incoming Requests */}
      <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-6">
        <h3 className="text-xl font-bold text-white mb-4">
          Incoming Requests ({incomingRequests.length})
        </h3>

        {incomingRequests.length === 0 ? (
          <p className="text-gray-400 text-sm">No incoming friend requests</p>
        ) : (
          <div className="space-y-3">
            {incomingRequests.map((request) => (
              <div key={request.id} className="bg-gray-900/50 border border-gray-700 rounded-lg p-4 flex items-center justify-between">
                <div>
                  <p className="text-white font-medium">{request.requester_name}</p>
                  <p className="text-gray-400 text-sm">{request.requester_email}</p>
                  <p className="text-gray-500 text-xs mt-1">
                    {new Date(request.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleAccept(request.id)}
                    disabled={processingId === request.id}
                    className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50"
                  >
                    Accept
                  </button>
                  <button
                    onClick={() => handleDecline(request.id)}
                    disabled={processingId === request.id}
                    className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Outgoing Requests */}
      <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-6">
        <h3 className="text-xl font-bold text-white mb-4">
          Sent Requests ({outgoingRequests.length})
        </h3>

        {outgoingRequests.length === 0 ? (
          <p className="text-gray-400 text-sm">No pending sent requests</p>
        ) : (
          <div className="space-y-3">
            {outgoingRequests.map((request) => (
              <div key={request.id} className="bg-gray-900/50 border border-gray-700 rounded-lg p-4 flex items-center justify-between">
                <div>
                  <p className="text-white font-medium">{request.recipient_email}</p>
                  <p className="text-gray-500 text-xs mt-1">
                    Sent {new Date(request.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span className="text-yellow-500 text-sm font-medium">Pending</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default FriendRequests;
