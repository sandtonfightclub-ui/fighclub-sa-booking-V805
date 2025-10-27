import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface Ticket {
  id: string;
  ticket_number: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  created_at: string;
}

interface Response {
  id: string;
  content: string;
  is_internal: boolean;
  is_customer_response: boolean;
  author_name: string;
  author_email: string;
  created_at: string;
  staff_id: string | null;
}

interface Attachment {
  id: string;
  file_name: string;
  file_url: string;
  file_size: number;
  response_id: string;
}

const MemberTicketDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { supabaseUser } = useAuth();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [responses, setResponses] = useState<Response[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [loading, setLoading] = useState(true);
  const [newResponse, setNewResponse] = useState('');
  const [uploading, setUploading] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [memberData, setMemberData] = useState<any>(null);

  useEffect(() => {
    if (supabaseUser) {
      fetchMemberData();
      fetchTicketDetails();
    }
  }, [id, supabaseUser]);

  const fetchMemberData = async () => {
    try {
      const { data, error } = await supabase
        .from('members')
        .select('id, first_name, last_name, email')
        .eq('user_id', supabaseUser?.id)
        .maybeSingle();
      
      if (error) {
        console.error('Error fetching member data:', error);
      } else if (data) {
        setMemberData(data);
      } else {
        console.error('Member data not found for user_id:', supabaseUser?.id);
      }
    } catch (err) {
      console.error('Error fetching member data:', err);
    }
  };

  const fetchTicketDetails = async () => {
    try {
      setLoading(true);
      
      const { data: ticketData, error: ticketError } = await supabase
        .from('support_tickets')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (ticketError) throw ticketError;
      if (!ticketData) throw new Error('Ticket not found');
      setTicket(ticketData);

      const { data: responsesData, error: responsesError } = await supabase
        .from('support_ticket_responses')
        .select('*')
        .eq('ticket_id', id)
        .order('created_at', { ascending: true });

      if (!responsesError) setResponses(responsesData || []);

      const { data: attachmentsData, error: attachmentsError } = await supabase
        .from('ticket_attachments')
        .select('*')
        .eq('ticket_id', id);

      if (!attachmentsError) setAttachments(attachmentsData || []);

    } catch (err) {
      console.error('Error fetching ticket details:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setSelectedFiles(Array.from(e.target.files));
    }
  };

  const uploadFiles = async () => {
    const urls: string[] = [];
    const names: string[] = [];
    const sizes: number[] = [];

    for (const file of selectedFiles) {
      const fileName = `${Date.now()}-${file.name}`;
      const { data, error } = await supabase.storage
        .from('ticket-attachments')
        .upload(fileName, file);

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from('ticket-attachments')
        .getPublicUrl(fileName);

      urls.push(publicUrl);
      names.push(file.name);
      sizes.push(file.size);
    }

    return { urls, names, sizes };
  };

  const submitResponse = async () => {
    if (!newResponse.trim() && selectedFiles.length === 0) return;

    if (!memberData) {
      alert('Member data not loaded. Please refresh the page.');
      return;
    }

    try {
      setUploading(true);

      let fileData = { urls: [], names: [], sizes: [] };
      if (selectedFiles.length > 0) {
        fileData = await uploadFiles();
      }

      const { error } = await supabase.functions.invoke('support-ticket-add-response', {
        body: {
          ticket_id: id,
          content: newResponse,
          is_customer_response: true,
          author_name: `${memberData.first_name} ${memberData.last_name}`,
          author_email: memberData.email,
          file_urls: fileData.urls,
          file_names: fileData.names,
          file_sizes: fileData.sizes
        }
      });

      if (error) throw error;

      setNewResponse('');
      setSelectedFiles([]);
      fetchTicketDetails();
    } catch (err: any) {
      console.error('Error submitting response:', err);
      alert('Failed to submit response: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-white">Ticket not found</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 text-white">
      <header className="bg-black/50 backdrop-blur-sm border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">{ticket.subject}</h1>
              <p className="text-sm text-gray-400">{ticket.ticket_number}</p>
            </div>
            <button
              onClick={() => navigate('/member-portal/support')}
              className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg"
            >
              Back to Tickets
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm text-gray-400">Status</span>
            <span className={`px-3 py-1 rounded-full text-xs ${
              ticket.status === 'open' ? 'bg-yellow-600' : // In Progress - Yellow
              ticket.status === 'pending' ? 'bg-green-600' : // Agent Responded - Green
              ticket.status === 'resolved' ? 'bg-green-600' : // Resolved - Green
              ticket.status === 'closed' ? 'bg-gray-600' : // Closed - Gray
              'bg-gray-600'
            }`}>
              {ticket.status === 'open' ? 'In Progress' :
               ticket.status === 'pending' ? 'Agent Responded' :
               ticket.status === 'resolved' ? 'Resolved' :
               ticket.status === 'closed' ? 'Closed' :
               ticket.status.charAt(0).toUpperCase() + ticket.status.slice(1)}
            </span>
          </div>
          <p className="text-gray-300">{ticket.description}</p>
        </div>

        <div className="space-y-4 mb-6">
          <h2 className="text-xl font-bold">Conversation</h2>
          {responses.filter(r => !r.is_internal).map((response) => {
            const responseAttachments = attachments.filter(a => a.response_id === response.id);
            return (
              <div
                key={response.id}
                className={`p-4 rounded-lg ${response.is_customer_response ? 'bg-blue-900/30 border-l-4 border-blue-500' : 'bg-gray-800/50 border-l-4 border-red-500'}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-sm">
                    {response.is_customer_response ? response.author_name || 'You' : 'Support Team'}
                  </span>
                  <span className="text-xs text-gray-400">
                    {new Date(response.created_at).toLocaleString()}
                  </span>
                </div>
                <p className="text-gray-300 whitespace-pre-wrap">{response.content}</p>
                {responseAttachments.length > 0 && (
                  <div className="mt-3 space-y-1">
                    {responseAttachments.map((att) => (
                      <a
                        key={att.id}
                        href={att.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block text-sm text-blue-400 hover:text-blue-300"
                      >
                        {att.file_name}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6">
          <h3 className="text-lg font-semibold mb-4">Add Response</h3>
          
          {ticket.status === 'closed' ? (
            <div className="text-center py-8">
              <p className="text-gray-400 mb-4">This ticket is closed. If you need further assistance, please contact support or open a new ticket.</p>
              <button
                onClick={() => navigate('/member-portal/support')}
                className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg"
              >
                Back to Tickets
              </button>
            </div>
          ) : (
            <>
              <textarea
                value={newResponse}
                onChange={(e) => setNewResponse(e.target.value)}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white h-32 mb-4"
                placeholder="Type your response..."
                disabled={uploading}
              />
              <div className="mb-4">
                <input
                  type="file"
                  onChange={handleFileSelect}
                  multiple
                  className="text-sm text-gray-400"
                  disabled={uploading}
                />
                {selectedFiles.length > 0 && (
                  <div className="mt-2 text-sm text-gray-400">
                    {selectedFiles.length} file(s) selected
                  </div>
                )}
              </div>
              <button
                onClick={submitResponse}
                disabled={uploading || (!newResponse.trim() && selectedFiles.length === 0)}
                className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg disabled:opacity-50"
              >
                {uploading ? 'Submitting...' : 'Submit Response'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default MemberTicketDetail;
