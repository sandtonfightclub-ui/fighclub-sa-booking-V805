import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  ArrowLeft,
  User,
  Clock,
  MessageSquare,
  Send,
  Edit,
  Save,
  X,
  AlertCircle,
  CheckCircle,
  Calendar,
  Mail,
  Phone
} from 'lucide-react';
import { useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';

interface TicketNote {
  id: number;
  content: string;
  author_name: string;
  author_email: string;
  is_internal: boolean;
  is_customer_response: boolean;
  created_at: string;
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
  assigned_to: string | null;
  location_id: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  closed_at: string | null;
  member?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
  };
  location?: {
    id: string;
    name: string;
  };
  assigned_user?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
  };
  notes: TicketNote[];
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
  const [agents, setAgents] = useState<Agents>({ branches: [], head_office: [] });
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [editForm, setEditForm] = useState({
    subject: '',
    status: '',
    priority: '',
    assigned_to: '',
    location_id: '',
    assigned_type: '' as 'branch' | 'staff' | ''
  });

  useEffect(() => {
    if (id) {
      fetchTicket();
      fetchAgents();
    }
  }, [id]);

  const fetchTicket = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('support-tickets', {
        body: {}
      });
      
      if (error) {
        console.error('Error fetching ticket:', error);
        toast.error('Failed to fetch ticket');
      } else {
        // Handle wrapped response
        const ticketsData = data?.data || data || [];
        const foundTicket = ticketsData.find((t: TicketDetail) => t.id === id);
        
        if (foundTicket) {
          // Ensure notes array exists
          if (!foundTicket.notes) {
            foundTicket.notes = [];
          }
          setTicket(foundTicket);
          setEditForm({
            subject: foundTicket.subject,
            status: foundTicket.status,
            priority: foundTicket.priority,
            assigned_to: foundTicket.assigned_to || '',
            location_id: foundTicket.location_id || '',
            assigned_type: foundTicket.location_id ? 'branch' : foundTicket.assigned_to ? 'staff' : ''
          });
        } else {
          toast.error('Ticket not found');
        }
      }
    } catch (error) {
      console.error('Error fetching ticket:', error);
      toast.error('Failed to fetch ticket');
    } finally {
      setLoading(false);
    }
  };

  const fetchAgents = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('support-agents', {
        body: {}
      });
      
      if (error) {
        console.error('Error fetching agents:', error);
      } else {
        // Handle wrapped response
        const agentsData = data?.data || data || { branches: [], head_office: [] };
        setAgents(agentsData);
      }
    } catch (error) {
      console.error('Error fetching agents:', error);
    }
  };

  const handleUpdateTicket = async () => {
    try {
      const updateData: any = {
        ticket_id: id,
        subject: editForm.subject,
        status: editForm.status,
        priority: editForm.priority
      };

      // Handle assignment based on type
      if (editForm.assigned_type === 'branch' && editForm.location_id) {
        updateData.location_id = editForm.location_id;
        updateData.assigned_to = null;
      } else if (editForm.assigned_type === 'staff' && editForm.assigned_to) {
        updateData.assigned_to = editForm.assigned_to;
        updateData.location_id = null;
      } else {
        updateData.assigned_to = null;
        updateData.location_id = null;
      }

      const { data, error } = await supabase.functions.invoke('support-ticket-update', {
        body: updateData
      });
      
      if (error) {
        console.error('Error updating ticket:', error);
        toast.error(error.message || 'Failed to update ticket');
      } else {
        toast.success('Ticket updated successfully');
        setIsEditing(false);
        fetchTicket();
      }
    } catch (error) {
      console.error('Error updating ticket:', error);
      toast.error('Failed to update ticket');
    }
  };

  const handleAddNote = async () => {
    if (!newNote.trim()) return;

    try {
      const { data, error } = await supabase.functions.invoke('support-ticket-add-note', {
        body: {
          ticket_id: id,
          note: newNote,
          is_internal: isInternal
        }
      });
      
      if (error) {
        console.error('Error adding note:', error);
        toast.error(error.message || 'Failed to add note');
      } else {
        toast.success('Note added successfully');
        setNewNote('');
        setIsInternal(false);
        fetchTicket();
      }
    } catch (error) {
      console.error('Error adding note:', error);
      toast.error('Failed to add note');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-fight-red text-white';
      case 'in_progress': return 'bg-yellow-600 text-white';
      case 'waiting_customer': return 'bg-blue-600 text-white';
      case 'resolved': return 'bg-green-600 text-white';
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
        <Link
          to="/support-tickets"
          className="text-fight-red hover:text-fight-red-light"
        >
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
          <Link
            to="/support-tickets"
            className="flex items-center text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to tickets
          </Link>
          <div className="h-6 w-px bg-gray-600"></div>
          <div>
            <h1 className="text-2xl font-bold text-fight-gradient">#{ticket.ticket_number}</h1>
            <p className="text-gray-400 mt-1">Support Ticket Details</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          {isEditing ? (
            <>
              <button
                onClick={handleUpdateTicket}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center transition-colors"
              >
                <Save className="mr-2 h-4 w-4" />
                Save Changes
              </button>
              <button
                onClick={() => setIsEditing(false)}
                className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg flex items-center transition-colors"
              >
                <X className="mr-2 h-4 w-4" />
                Cancel
              </button>
            </>
          ) : (
            <button
              onClick={() => setIsEditing(true)}
              className="bg-fight-red hover:bg-fight-red-dark text-white px-4 py-2 rounded-lg flex items-center transition-colors"
            >
              <Edit className="mr-2 h-4 w-4" />
              Edit Ticket
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Ticket Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Subject and Description */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-black border border-fight-red/20 rounded-lg p-6"
          >
            <div className="mb-4">
              {isEditing ? (
                <input
                  type="text"
                  value={editForm.subject}
                  onChange={(e) => setEditForm({ ...editForm, subject: e.target.value })}
                  className="w-full text-xl font-semibold bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white px-3 py-2 focus:ring-2 focus:ring-fight-red focus:border-transparent"
                />
              ) : (
                <h2 className="text-xl font-semibold text-white">{ticket.subject}</h2>
              )}
            </div>
            <div className="prose prose-invert max-w-none">
              <p className="text-gray-300 whitespace-pre-wrap">{ticket.description}</p>
            </div>
          </motion.div>

          {/* Notes and Responses */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-black border border-fight-red/20 rounded-lg p-6"
          >
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
              <MessageSquare className="mr-2 h-5 w-5 text-fight-red" />
              Conversation ({ticket.notes?.length || 0})
            </h3>
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {ticket.notes?.map((note, index) => (
                <motion.div
                  key={note.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className={`p-4 rounded-lg border ${
                    note.is_customer_response
                      ? 'bg-blue-900/20 border-blue-600/50'
                      : note.is_internal
                      ? 'bg-yellow-900/20 border-yellow-600/50'
                      : 'bg-fight-gray-800 border-fight-gray-600'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <div className="w-6 h-6 bg-fight-red rounded-full flex items-center justify-center">
                        <User className="h-3 w-3 text-white" />
                      </div>
                      <span className="text-sm font-medium text-white">{note.author_name}</span>
                      {note.is_internal && (
                        <span className="text-xs bg-yellow-600 text-white px-2 py-1 rounded-full">
                          Internal
                        </span>
                      )}
                      {note.is_customer_response && (
                        <span className="text-xs bg-blue-600 text-white px-2 py-1 rounded-full">
                          Customer
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-gray-400">
                      {new Date(note.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-gray-300 whitespace-pre-wrap">{note.content}</p>
                </motion.div>
              ))}
            </div>

            {/* Add Note Form */}
            <div className="mt-6 pt-6 border-t border-fight-gray-700">
              <div className="space-y-4">
                <textarea
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Add a note or response..."
                  rows={4}
                  className="w-full bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white placeholder-gray-400 px-3 py-2 focus:ring-2 focus:ring-fight-red focus:border-transparent"
                />
                <div className="flex items-center justify-between">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={isInternal}
                      onChange={(e) => setIsInternal(e.target.checked)}
                      className="mr-2 rounded bg-fight-gray-800 border-fight-gray-600 text-fight-red focus:ring-fight-red"
                    />
                    <span className="text-sm text-gray-300">Internal note (not visible to customer)</span>
                  </label>
                  <button
                    onClick={handleAddNote}
                    disabled={!newNote.trim()}
                    className="bg-fight-red hover:bg-fight-red-dark disabled:bg-gray-600 text-white px-4 py-2 rounded-lg flex items-center transition-colors"
                  >
                    <Send className="mr-2 h-4 w-4" />
                    Add Note
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Ticket Information */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-black border border-fight-red/20 rounded-lg p-6"
          >
            <h3 className="text-lg font-semibold text-white mb-4">Ticket Information</h3>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-gray-400">Status</label>
                {isEditing ? (
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    className="w-full mt-1 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white px-3 py-2 focus:ring-2 focus:ring-fight-red focus:border-transparent"
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="waiting_customer">Waiting Customer</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                ) : (
                  <div className="mt-1">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(ticket.status)}`}>
                      {ticket.status.replace('_', ' ')}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label className="text-sm text-gray-400">Priority</label>
                {isEditing ? (
                  <select
                    value={editForm.priority}
                    onChange={(e) => setEditForm({ ...editForm, priority: e.target.value })}
                    className="w-full mt-1 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white px-3 py-2 focus:ring-2 focus:ring-fight-red focus:border-transparent"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                ) : (
                  <div className={`mt-1 flex items-center ${getPriorityColor(ticket.priority)}`}>
                    {ticket.priority === 'urgent' || ticket.priority === 'high' ? (
                      <AlertCircle className="h-4 w-4 mr-1" />
                    ) : (
                      <Clock className="h-4 w-4 mr-1" />
                    )}
                    <span className="text-sm font-medium capitalize">{ticket.priority}</span>
                  </div>
                )}
              </div>

              <div>
                <label className="text-sm text-gray-400">Assigned Agent</label>
                {isEditing ? (
                  <select
                    value={editForm.assigned_type === 'branch' ? editForm.location_id : editForm.assigned_to}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (!value) {
                        setEditForm({ ...editForm, assigned_to: '', location_id: '', assigned_type: '' });
                      } else if (agents.branches.find(b => b.id === value)) {
                        setEditForm({ ...editForm, location_id: value, assigned_to: '', assigned_type: 'branch' });
                      } else if (agents.head_office.find(h => h.id === value)) {
                        setEditForm({ ...editForm, assigned_to: value, location_id: '', assigned_type: 'staff' });
                      }
                    }}
                    className="w-full mt-1 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white px-3 py-2 focus:ring-2 focus:ring-fight-red focus:border-transparent"
                  >
                    <option value="">Unassigned</option>
                    <optgroup label="Branches">
                      {agents.branches.map(branch => (
                        <option key={branch.id} value={branch.id}>
                          {branch.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Head Office">
                      {agents.head_office.map(staff => (
                        <option key={staff.id} value={staff.id}>
                          {staff.name}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                ) : (
                  <div className="mt-1 text-sm text-white">
                    {ticket.location_id && ticket.location ? ticket.location.name : 
                     ticket.assigned_to && ticket.assigned_user ? `${ticket.assigned_user.first_name} ${ticket.assigned_user.last_name} (Head Office)` : 
                     'Unassigned'}
                  </div>
                )}
              </div>

              <div>
                <label className="text-sm text-gray-400">Category</label>
                <div className="mt-1 text-sm text-white">
                  {ticket.category || 'General'}
                </div>
              </div>
            </div>
          </motion.div>

          {/* Customer Information */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-black border border-fight-red/20 rounded-lg p-6"
          >
            <h3 className="text-lg font-semibold text-white mb-4">Customer Information</h3>
            <div className="space-y-3">
              <div className="flex items-center">
                <User className="h-4 w-4 text-fight-red mr-2" />
                <span className="text-sm text-white">{ticket.member ? `${ticket.member.first_name || ''} ${ticket.member.last_name || ''}`.trim() || 'Guest User' : 'Guest User'}</span>
              </div>
              {ticket.member?.email && (
                <div className="flex items-center">
                  <Mail className="h-4 w-4 text-fight-red mr-2" />
                  <a
                    href={`mailto:${ticket.member.email}`}
                    className="text-sm text-fight-red hover:text-fight-red-light"
                  >
                    {ticket.member.email}
                  </a>
                </div>
              )}
            </div>
          </motion.div>

          {/* Timeline */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-black border border-fight-red/20 rounded-lg p-6"
          >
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
                  <X className="h-4 w-4 text-gray-500 mr-2" />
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