import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  ArrowLeft,
  User,
  Clock,
  MessageSquare,
  Send,
  AlertCircle,
  CheckCircle,
  Calendar,
  Mail,
  Paperclip,
  Download
} from 'lucide-react';
import { useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';

interface TicketResponse {
  id: string;
  content: string;
  author_name: string;
  author_email: string;
  is_internal: boolean;
  is_customer_response: boolean;
  created_at: string;
  staff_id: string | null;
}

interface TicketAttachment {
  id: string;
  file_name: string;
  file_url: string;
  file_size: number;
  response_id: string;
}

interface TicketDetail {
  id: string;
  ticket_number: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  category: string;
  member_id: string | null;
  staff_assigned_id: string | null;
  location_id: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  closed_at: string | null;
  members?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
  };
  locations?: {
    id: string;
    name: string;
  };
  admin_users?: {
    id: string;
    name: string;
    email: string;
  };
}

interface Agent {
  type: 'branch' | 'staff';
  id: string;
  name: string;
  display_name: string;
  email?: string;
}

interface Agents {
  branches: Agent[];
  head_office: Agent[];
}

const SupportTicketDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [responses, setResponses] = useState<TicketResponse[]>([]);
  const [attachments, setAttachments] = useState<TicketAttachment[]>([]);
  const [agents, setAgents] = useState<Agents>({ branches: [], head_office: [] });
  const [loading, setLoading] = useState(true);
  const [newResponse, setNewResponse] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [currentStaffId, setCurrentStaffId] = useState<string | null>(null);
  const [currentStaffName, setCurrentStaffName] = useState<string>('Support Team');

  useEffect(() => {
    initializeUser();
  }, []);

  useEffect(() => {
    if (id) {
      fetchTicket();
      fetchResponses();
      fetchAgents();
    }
  }, [id]);

  const initializeUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        // Try auth_user_id first
        let { data: adminUser } = await supabase
          .from('admin_users')
          .select('id, name')
          .eq('auth_user_id', user.id)
          .maybeSingle();
        
        // If not found, try email
        if (!adminUser && user.email) {
          const { data: adminByEmail } = await supabase
            .from('admin_users')
            .select('id, name')
            .eq('email', user.email)
            .maybeSingle();
          adminUser = adminByEmail;
        }
        
        if (adminUser) {
          setCurrentStaffId(adminUser.id);
          setCurrentStaffName(adminUser.name || 'Support Team');
        }
      }
    } catch (error) {
      console.error('Error initializing user:', error);
    }
  };

  const fetchTicket = async () => {
    try {
      const { data, error } = await supabase
        .from('support_tickets')
        .select('*, members:member_id(id,first_name,last_name,email), locations:location_id(id,name), admin_users:staff_assigned_id(id,name,email)')
        .eq('id', id)
        .maybeSingle();
      
      if (error) throw error;
      
      if (!data) {
        setTicket(null);
        return;
      }
      
      setTicket(data);
    } catch (error) {
      console.error('Error fetching ticket:', error);
      toast.error('Failed to fetch ticket');
    } finally {
      setLoading(false);
    }
  };

  const fetchResponses = async () => {
    try {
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
    } catch (error) {
      console.error('Error fetching responses:', error);
    }
  };

  const fetchAgents = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('support-agents', {
        body: {}
      });
      
      if (!error) {
        const agentsData = data?.data || data || { branches: [], head_office: [] };
        setAgents(agentsData);
      }
    } catch (error) {
      console.error('Error fetching agents:', error);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    try {
      const { error } = await supabase.functions.invoke('support-ticket-update', {
        body: {
          ticket_id: id,
          status: newStatus
        }
      });
      
      if (error) throw error;

      toast.success('Status updated successfully');
      fetchTicket();
    } catch (error: any) {
      console.error('Error updating status:', error);
      toast.error(error.message || 'Failed to update status');
    }
  };

  const handleAssignmentChange = async (agentId: string) => {
    try {
      const isBranch = agents.branches.find(b => b.id === agentId);
      
      const updateData: any = {
        ticket_id: id
      };

      if (!agentId) {
        updateData.assigned_to = null;
        updateData.location_id = null;
      } else if (isBranch) {
        updateData.location_id = agentId;
        updateData.assigned_to = null;
      } else {
        updateData.assigned_to = agentId;
        updateData.location_id = null;
      }

      const { error } = await supabase.functions.invoke('support-ticket-update', {
        body: updateData
      });
      
      if (error) throw error;

      toast.success('Assignment updated successfully');
      fetchTicket();
    } catch (error: any) {
      console.error('Error updating assignment:', error);
      toast.error(error.message || 'Failed to update assignment');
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
      const { error } = await supabase.storage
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

  const handleAddResponse = async () => {
    if (!newResponse.trim() && selectedFiles.length === 0) {
      toast.error('Please enter a response or attach files');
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
          is_internal: isInternal,
          is_customer_response: false,
          staff_id: currentStaffId,
          author_name: currentStaffName,
          file_urls: fileData.urls,
          file_names: fileData.names,
          file_sizes: fileData.sizes
        }
      });
      
      if (error) throw error;

      toast.success('Response added successfully');
      setNewResponse('');
      setIsInternal(false);
      setSelectedFiles([]);
      fetchResponses();
      fetchTicket();
    } catch (error: any) {
      console.error('Error adding response:', error);
      toast.error(error.message || 'Failed to add response');
    } finally {
      setUploading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-fight-red text-white';
      case 'pending': return 'bg-yellow-600 text-white';
      case 'closed': return 'bg-gray-600 text-white';
      default: return 'bg-gray-600 text-white';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'text-fight-red';
      case 'high': return 'text-fight-red-light';
      case 'medium': return 'text-yellow-500';
      case 'low': return 'text-green-500';
      default: return 'text-gray-500';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-fight-red"></div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium text-white mb-2">Ticket not found</h3>
        <Link to="/support-tickets" className="text-fight-red hover:text-fight-red-light">
          Back to tickets
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link to="/support-tickets" className="flex items-center text-gray-400 hover:text-white transition-colors">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to tickets
          </Link>
          <div className="h-6 w-px bg-gray-600"></div>
          <div>
            <h1 className="text-2xl font-bold text-fight-gradient">#{ticket.ticket_number}</h1>
            <p className="text-gray-400 mt-1">Support Ticket Details</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Ticket Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Subject and Description */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-black border border-fight-red/20 rounded-lg p-6">
            <div className="mb-4">
              <h2 className="text-xl font-semibold text-white">{ticket.subject}</h2>
            </div>
            <div className="prose prose-invert max-w-none">
              <p className="text-gray-300 whitespace-pre-wrap">{ticket.description}</p>
            </div>
          </motion.div>

          {/* Responses */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-black border border-fight-red/20 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
              <MessageSquare className="mr-2 h-5 w-5 text-fight-red" />
              Conversation ({responses.length})
            </h3>
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {responses.map((response, index) => {
                const responseAttachments = attachments.filter(a => a.response_id === response.id);
                return (
                  <motion.div key={response.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }}
                    className={`p-4 rounded-lg border ${
                      response.is_customer_response ? 'bg-blue-900/20 border-blue-600/50' :
                      response.is_internal ? 'bg-yellow-900/20 border-yellow-600/50' :
                      'bg-fight-gray-800 border-fight-gray-600'
                    }`}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <div className="w-6 h-6 bg-fight-red rounded-full flex items-center justify-center">
                          <User className="h-3 w-3 text-white" />
                        </div>
                        <span className="text-sm font-medium text-white">
                          {response.is_customer_response ? (response.author_name || 'Customer') : (response.author_name || 'Support Team')}
                        </span>
                        {response.is_internal && (
                          <span className="text-xs bg-yellow-600 text-white px-2 py-1 rounded-full">Internal</span>
                        )}
                        {response.is_customer_response && (
                          <span className="text-xs bg-blue-600 text-white px-2 py-1 rounded-full">Customer</span>
                        )}
                      </div>
                      <span className="text-xs text-gray-400">{new Date(response.created_at).toLocaleString()}</span>
                    </div>
                    <p className="text-gray-300 whitespace-pre-wrap">{response.content}</p>
                    {responseAttachments.length > 0 && (
                      <div className="mt-3 space-y-1">
                        {responseAttachments.map((att) => (
                          <a key={att.id} href={att.file_url} target="_blank" rel="noopener noreferrer"
                            className="flex items-center text-sm text-blue-400 hover:text-blue-300">
                            <Download className="h-3 w-3 mr-1" />
                            {att.file_name}
                          </a>
                        ))}
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>

            {/* Add Response Form */}
            <div className="mt-6 pt-6 border-t border-fight-gray-700">
              <div className="space-y-4">
                <textarea value={newResponse} onChange={(e) => setNewResponse(e.target.value)} placeholder="Add a response..." rows={4}
                  className="w-full bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white placeholder-gray-400 px-3 py-2 focus:ring-2 focus:ring-fight-red focus:border-transparent" />
                <div className="flex items-center gap-4">
                  <label className="flex items-center cursor-pointer">
                    <Paperclip className="h-4 w-4 mr-2 text-gray-400" />
                    <span className="text-sm text-gray-300">Attach files</span>
                    <input type="file" multiple onChange={handleFileSelect} className="hidden" />
                  </label>
                  {selectedFiles.length > 0 && (
                    <span className="text-sm text-gray-400">{selectedFiles.length} file(s) selected</span>
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <label className="flex items-center">
                    <input type="checkbox" checked={isInternal} onChange={(e) => setIsInternal(e.target.checked)}
                      className="mr-2 rounded bg-fight-gray-800 border-fight-gray-600 text-fight-red focus:ring-fight-red" />
                    <span className="text-sm text-gray-300">Internal note (not visible to customer)</span>
                  </label>
                  <button onClick={handleAddResponse} disabled={uploading || (!newResponse.trim() && selectedFiles.length === 0)}
                    className="bg-fight-red hover:bg-fight-red-dark disabled:bg-gray-600 text-white px-4 py-2 rounded-lg flex items-center transition-colors">
                    <Send className="mr-2 h-4 w-4" />
                    {uploading ? 'Sending...' : 'Send Response'}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Ticket Information */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="bg-black border border-fight-red/20 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Ticket Information</h3>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-gray-400 block mb-2">Status</label>
                <select 
                  value={ticket.status} 
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className={`w-full px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(ticket.status)} border-0 cursor-pointer`}
                >
                  <option value="open">Open</option>
                  <option value="pending">Pending</option>
                  <option value="closed">Closed</option>
                </select>
              </div>

              <div>
                <label className="text-sm text-gray-400 block mb-2">Priority</label>
                <div className={`flex items-center ${getPriorityColor(ticket.priority)}`}>
                  {ticket.priority === 'urgent' || ticket.priority === 'high' ? <AlertCircle className="h-4 w-4 mr-1" /> : <Clock className="h-4 w-4 mr-1" />}
                  <span className="text-sm font-medium capitalize">{ticket.priority}</span>
                </div>
              </div>

              <div>
                <label className="text-sm text-gray-400 block mb-2">Assigned Agent</label>
                <select 
                  value={ticket.location_id || ticket.staff_assigned_id || ''}
                  onChange={(e) => handleAssignmentChange(e.target.value)}
                  className="w-full px-2 py-1 text-xs bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red cursor-pointer"
                >
                  <option value="">Unassigned</option>
                  <optgroup label="Branches">
                    {agents.branches.map(branch => (
                      <option key={branch.id} value={branch.id}>{branch.name}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Head Office">
                    {agents.head_office.map(staff => (
                      <option key={staff.id} value={staff.id}>{staff.name}</option>
                    ))}
                  </optgroup>
                </select>
              </div>
            </div>
          </motion.div>

          {/* Customer Information */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className="bg-black border border-fight-red/20 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Customer Information</h3>
            <div className="space-y-3">
              <div className="flex items-center">
                <User className="h-4 w-4 text-fight-red mr-2" />
                <span className="text-sm text-white">
                  {ticket.members ? `${ticket.members.first_name || ''} ${ticket.members.last_name || ''}`.trim() || 'Guest User' : 'Guest User'}
                </span>
              </div>
              {ticket.members?.email && (
                <div className="flex items-center">
                  <Mail className="h-4 w-4 text-fight-red mr-2" />
                  <a href={`mailto:${ticket.members.email}`} className="text-sm text-fight-red hover:text-fight-red-light">
                    {ticket.members.email}
                  </a>
                </div>
              )}
            </div>
          </motion.div>

          {/* Timeline */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }} className="bg-black border border-fight-red/20 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Timeline</h3>
            <div className="space-y-3">
              <div className="flex items-center text-sm">
                <Calendar className="h-4 w-4 text-fight-red mr-2" />
                <div>
                  <div className="text-white">Created</div>
                  <div className="text-gray-400">{new Date(ticket.created_at).toLocaleString()}</div>
                </div>
              </div>
              {ticket.resolved_at && (
                <div className="flex items-center text-sm">
                  <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                  <div>
                    <div className="text-white">Resolved</div>
                    <div className="text-gray-400">{new Date(ticket.resolved_at).toLocaleString()}</div>
                  </div>
                </div>
              )}
              {ticket.closed_at && (
                <div className="flex items-center text-sm">
                  <CheckCircle className="h-4 w-4 text-gray-500 mr-2" />
                  <div>
                    <div className="text-white">Closed</div>
                    <div className="text-gray-400">{new Date(ticket.closed_at).toLocaleString()}</div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default SupportTicketDetail;
