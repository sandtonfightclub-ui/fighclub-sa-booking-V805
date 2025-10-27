import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { 
  Search, 
  Plus, 
  Clock,
  AlertCircle,
  CheckCircle,
  User,
  Calendar,
  ChevronDown,
  X
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';

interface Ticket {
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

const SupportTickets: React.FC = () => {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [agents, setAgents] = useState<Agents>({ branches: [], head_office: [] });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('open');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [selectedAgents, setSelectedAgents] = useState<string[]>([]);
  const [isAgentDropdownOpen, setIsAgentDropdownOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [updatingTicketId, setUpdatingTicketId] = useState<string | null>(null);
  const [newTicket, setNewTicket] = useState({
    subject: '',
    description: '',
    priority: 'medium',
    category: 'general',
    member_id: '',
    location_id: ''
  });
  const [members, setMembers] = useState<any[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const filtersLoadedRef = useRef(false);
  const initialLoadRef = useRef(true);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsAgentDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    initializeUser();
  }, []);

  useEffect(() => {
    // Load saved filters from localStorage after user is initialized (only once)
    if (currentUserId && currentUserId !== 'unknown' && !filtersLoadedRef.current) {
      loadSavedFilters();
      filtersLoadedRef.current = true;
    }
  }, [currentUserId]);

  useEffect(() => {
    // Fetch data after user initialization or filter changes
    if (currentUserId) {
      fetchTickets();
      
      // Only fetch agents and members on initial load
      if (initialLoadRef.current) {
        fetchAgents();
        fetchMembers();
        initialLoadRef.current = false;
      }
    }
  }, [statusFilter, priorityFilter, selectedAgents, currentUserId]);

  useEffect(() => {
    // Save filters whenever they change
    if (currentUserId && currentUserId !== 'unknown') {
      saveFilters();
    }
  }, [selectedAgents, statusFilter, currentUserId]);

  const loadSavedFilters = () => {
    try {
      const savedFiltersKey = `supportDeskFilters_${currentUserId}`;
      const savedFilters = localStorage.getItem(savedFiltersKey);
      if (savedFilters) {
        const filters = JSON.parse(savedFilters);
        if (filters.selectedAgents && Array.isArray(filters.selectedAgents)) {
          setSelectedAgents(filters.selectedAgents);
        }
        if (filters.selectedStatus) {
          setStatusFilter(filters.selectedStatus);
        }
      }
    } catch (error) {
      console.error('Error loading saved filters:', error);
    }
  };

  const saveFilters = () => {
    try {
      const savedFiltersKey = `supportDeskFilters_${currentUserId}`;
      const filters = {
        selectedAgents,
        selectedStatus: statusFilter
      };
      localStorage.setItem(savedFiltersKey, JSON.stringify(filters));
    } catch (error) {
      console.error('Error saving filters:', error);
    }
  };

  const initializeUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const role = user.user_metadata?.role;
        setIsAdmin(role === 'admin' || role === 'branch_admin');
        
        // Try to get admin user ID from database
        const { data: adminUser } = await supabase
          .from('admin_users')
          .select('id')
          .eq('auth_user_id', user.id)
          .maybeSingle();
        
        if (adminUser) {
          setCurrentUserId(adminUser.id);
        } else {
          // If no auth_user_id link exists, try email match
          const { data: adminByEmail } = await supabase
            .from('admin_users')
            .select('id')
            .eq('email', user.email)
            .maybeSingle();
          
          if (adminByEmail) {
            setCurrentUserId(adminByEmail.id);
          } else {
            // Set a placeholder to allow page to load
            setCurrentUserId('unknown');
          }
        }
      } else {
        // No user logged in
        setCurrentUserId('unknown');
        setLoading(false);
      }
    } catch (error) {
      console.error('Error initializing user:', error);
      // Allow page to load even on error
      setCurrentUserId('unknown');
      setLoading(false);
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      setSearchQuery(searchTerm);
    }
  };

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const params: any = {
        current_user_id: currentUserId !== 'unknown' ? currentUserId : null,
        is_admin: isAdmin
      };
      
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;
      
      // Send selected agents array
      if (selectedAgents && selectedAgents.length > 0) {
        params.selected_agents = selectedAgents;
      }

      const { data, error } = await supabase.functions.invoke('support-tickets', {
        body: params
      });
      
      if (error) {
        console.error('Error fetching tickets:', error);
        toast.error(error.message || 'Failed to fetch tickets');
      } else {
        const ticketsData = data?.data || data || [];
        setTickets(ticketsData);
      }
    } catch (error) {
      console.error('Error fetching tickets:', error);
      toast.error('Failed to fetch tickets');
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
        const agentsData = data?.data || data || { branches: [], head_office: [] };
        setAgents(agentsData);
      }
    } catch (error) {
      console.error('Error fetching agents:', error);
    }
  };

  const fetchMembers = async () => {
    try {
      const { data, error } = await supabase
        .from('members')
        .select('id, first_name, last_name, email')
        .order('first_name')
        .limit(1000);
      
      if (!error && data) {
        setMembers(data);
      }
    } catch (error) {
      console.error('Error fetching members:', error);
    }
  };

  const createTicket = async () => {
    try {
      if (!newTicket.subject || !newTicket.description) {
        toast.error('Please fill in subject and description');
        return;
      }

      const { data: { user } } = await supabase.auth.getUser();

      // Create ticket directly via database
      const ticketData = {
        ticket_number: `TKT-${Date.now()}`,
        subject: newTicket.subject,
        description: newTicket.description,
        priority: newTicket.priority,
        category: newTicket.category,
        member_id: newTicket.member_id || null,
        location_id: newTicket.location_id || null,
        created_by: user?.id || null,
        status: 'open'
      };

      const { error } = await supabase
        .from('support_tickets')
        .insert([ticketData]);

      if (error) throw error;

      toast.success('Ticket created successfully');
      setIsCreateModalOpen(false);
      setNewTicket({
        subject: '',
        description: '',
        priority: 'medium',
        category: 'general',
        member_id: '',
        location_id: ''
      });
      fetchTickets();
    } catch (error) {
      console.error('Error creating ticket:', error);
      toast.error('Failed to create ticket');
    }
  };

  const handleStatusChange = async (ticketId: string, newStatus: string) => {
    try {
      setUpdatingTicketId(ticketId);
      const { error } = await supabase.functions.invoke('support-ticket-update', {
        body: {
          ticket_id: ticketId,
          status: newStatus
        }
      });
      
      if (error) throw error;
      
      toast.success('Status updated');
      fetchTickets();
    } catch (error: any) {
      console.error('Error updating status:', error);
      toast.error(error.message || 'Failed to update status');
    } finally {
      setUpdatingTicketId(null);
    }
  };

  const handleAssignmentChange = async (ticketId: string, agentId: string) => {
    try {
      setUpdatingTicketId(ticketId);
      const isBranch = agents.branches.find(b => b.id === agentId);
      
      const updateData: any = {
        ticket_id: ticketId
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
      
      toast.success('Assignment updated');
      fetchTickets();
    } catch (error: any) {
      console.error('Error updating assignment:', error);
      toast.error(error.message || 'Failed to update assignment');
    } finally {
      setUpdatingTicketId(null);
    }
  };

  const toggleAgentSelection = (agentId: string) => {
    setSelectedAgents(prev => {
      if (prev.includes(agentId)) {
        return prev.filter(id => id !== agentId);
      } else {
        return [...prev, agentId];
      }
    });
  };

  const clearAllAgentFilters = () => {
    setSelectedAgents([]);
  };

  const getSelectedAgentNames = () => {
    if (selectedAgents.length === 0) return 'All Agents';
    
    const names = selectedAgents.map(id => {
      if (id === 'unassigned') return 'Unassigned';
      const branch = agents.branches.find(b => b.id === id);
      if (branch) return branch.name;
      const staff = agents.head_office.find(s => s.id === id);
      if (staff) return staff.name;
      return '';
    }).filter(Boolean);

    if (names.length === 1) return names[0];
    if (names.length === 2) return `${names[0]} + ${names[1]}`;
    return `${names[0]} + ${names.length - 1} more`;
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

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'urgent':
      case 'high':
        return <AlertCircle className="h-4 w-4" />;
      case 'medium':
        return <Clock className="h-4 w-4" />;
      case 'low':
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const handleRowClick = (ticketId: string) => {
    navigate(`/support-tickets/${ticketId}`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-fight-red"></div>
      </div>
    );
  }

  const filteredTickets = tickets.filter(ticket => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      ticket.ticket_number.toLowerCase().includes(query) ||
      ticket.subject.toLowerCase().includes(query) ||
      ticket.description?.toLowerCase().includes(query) ||
      (ticket.members && `${ticket.members.first_name} ${ticket.members.last_name}`.toLowerCase().includes(query)) ||
      ticket.members?.email?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-fight-gradient">Support Tickets</h1>
          <p className="text-gray-400 mt-1">Manage customer support requests</p>
        </div>
        <button 
          onClick={() => setIsCreateModalOpen(true)}
          className="bg-fight-red hover:bg-fight-red-dark text-white px-4 py-2 rounded-lg flex items-center transition-colors"
        >
          <Plus className="mr-2 h-4 w-4" />
          New Ticket
        </button>
      </div>

      {/* Filters */}
      <div className="bg-black border border-fight-red/20 rounded-lg p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Search tickets... (Press Enter)"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              className="w-full pl-10 pr-4 py-2 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white placeholder-gray-400 focus:ring-2 focus:ring-fight-red focus:border-transparent"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent"
          >
            <option value="">All Statuses</option>
            <option value="open">Open</option>
            <option value="pending">Pending</option>
            <option value="closed">Closed</option>
          </select>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3 py-2 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent"
          >
            <option value="">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          
          {/* Multi-Select Agent Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsAgentDropdownOpen(!isAgentDropdownOpen)}
              className="w-full px-3 py-2 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent flex items-center justify-between hover:bg-fight-gray-700 transition-colors"
            >
              <span className="truncate">{getSelectedAgentNames()}</span>
              <ChevronDown className={`h-4 w-4 ml-2 transition-transform ${isAgentDropdownOpen ? 'transform rotate-180' : ''}`} />
            </button>

            {isAgentDropdownOpen && (
              <div className="absolute z-50 mt-1 w-full bg-black border border-fight-red/30 rounded-md shadow-2xl max-h-80 overflow-y-auto">
                <div className="p-2 border-b border-fight-gray-600 flex justify-between items-center">
                  <span className="text-xs text-gray-400">
                    {selectedAgents.length} selected
                  </span>
                  {selectedAgents.length > 0 && (
                    <button
                      onClick={clearAllAgentFilters}
                      className="text-xs text-fight-red hover:text-fight-red-light transition-colors"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                {/* Unassigned Option */}
                <label className="flex items-center px-3 py-2 hover:bg-fight-gray-700 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={selectedAgents.includes('unassigned')}
                    onChange={() => toggleAgentSelection('unassigned')}
                    className="mr-3 h-4 w-4 text-fight-red focus:ring-fight-red border-fight-gray-600 rounded"
                  />
                  <span className="text-white text-sm">Unassigned</span>
                </label>

                {/* Branches */}
                {agents.branches.length > 0 && (
                  <>
                    <div className="px-3 py-2 bg-fight-gray-900 text-xs text-gray-400 font-semibold">
                      BRANCHES
                    </div>
                    {agents.branches.map(branch => (
                      <label
                        key={branch.id}
                        className="flex items-center px-3 py-2 hover:bg-fight-gray-700 cursor-pointer transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={selectedAgents.includes(branch.id)}
                          onChange={() => toggleAgentSelection(branch.id)}
                          className="mr-3 h-4 w-4 text-fight-red focus:ring-fight-red border-fight-gray-600 rounded"
                        />
                        <span className="text-white text-sm">{branch.name}</span>
                      </label>
                    ))}
                  </>
                )}

                {/* Head Office */}
                {agents.head_office.length > 0 && (
                  <>
                    <div className="px-3 py-2 bg-fight-gray-900 text-xs text-gray-400 font-semibold">
                      HEAD OFFICE
                    </div>
                    {agents.head_office.map(staff => (
                      <label
                        key={staff.id}
                        className="flex items-center px-3 py-2 hover:bg-fight-gray-700 cursor-pointer transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={selectedAgents.includes(staff.id)}
                          onChange={() => toggleAgentSelection(staff.id)}
                          className="mr-3 h-4 w-4 text-fight-red focus:ring-fight-red border-fight-gray-600 rounded"
                        />
                        <span className="text-white text-sm">{staff.name}</span>
                      </label>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Selected Agents Tags */}
        {selectedAgents.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-4">
            {selectedAgents.map(id => {
              let name = '';
              if (id === 'unassigned') {
                name = 'Unassigned';
              } else {
                const branch = agents.branches.find(b => b.id === id);
                if (branch) name = branch.name;
                else {
                  const staff = agents.head_office.find(s => s.id === id);
                  if (staff) name = staff.name;
                }
              }
              
              return (
                <span
                  key={id}
                  className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-fight-red/20 text-fight-red border border-fight-red/30"
                >
                  {name}
                  <button
                    onClick={() => toggleAgentSelection(id)}
                    className="ml-2 hover:text-white transition-colors"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* Tickets List */}
      <div className="bg-black border border-fight-red/20 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-fight-gray-700">
            <thead className="bg-fight-gray-800">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Ticket
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Customer
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Priority
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Assigned To
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Created
                </th>
              </tr>
            </thead>
            <tbody className="bg-black divide-y divide-fight-gray-700">
              {filteredTickets.map((ticket, index) => (
                <motion.tr
                  key={ticket.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  onClick={() => handleRowClick(ticket.id)}
                  className="hover:bg-fight-gray-800 transition-colors cursor-pointer"
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-white">#{ticket.ticket_number}</div>
                      <div className="text-sm text-gray-400 truncate max-w-xs">{ticket.subject}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-fight-red rounded-full flex items-center justify-center mr-3">
                        <User className="h-4 w-4 text-white" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-white">
                          {ticket.members ? `${ticket.members.first_name || ''} ${ticket.members.last_name || ''}`.trim() || 'Guest' : 'Guest'}
                        </div>
                        <div className="text-sm text-gray-400">{ticket.members?.email || 'N/A'}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                    <select
                      value={ticket.status}
                      onChange={(e) => handleStatusChange(ticket.id, e.target.value)}
                      disabled={updatingTicketId === ticket.id}
                      className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(ticket.status)} border-0 cursor-pointer hover:opacity-80 transition-opacity disabled:opacity-50`}
                    >
                      <option value="open">Open</option>
                      <option value="pending">Pending</option>
                      <option value="closed">Closed</option>
                    </select>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className={`flex items-center ${getPriorityColor(ticket.priority)}`}>
                      {getPriorityIcon(ticket.priority)}
                      <span className="ml-1 text-sm font-medium capitalize">{ticket.priority}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                    <select
                      value={ticket.location_id || ticket.staff_assigned_id || ''}
                      onChange={(e) => handleAssignmentChange(ticket.id, e.target.value)}
                      disabled={updatingTicketId === ticket.id}
                      className="px-2 py-1 text-xs bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red cursor-pointer disabled:opacity-50"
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
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm text-gray-300">
                      <Calendar className="mr-2 h-3 w-3" />
                      {new Date(ticket.created_at).toLocaleDateString()}
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Ticket Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
          <div className="bg-fight-gray-800 rounded-lg p-6 w-full max-w-lg border border-fight-red/20">
            <h2 className="text-xl font-bold text-white mb-4">Create New Ticket</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Subject</label>
                <input
                  type="text"
                  value={newTicket.subject}
                  onChange={(e) => setNewTicket({ ...newTicket, subject: e.target.value })}
                  className="w-full px-3 py-2 bg-fight-gray-900 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent"
                  placeholder="Enter ticket subject"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
                <textarea
                  value={newTicket.description}
                  onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 bg-fight-gray-900 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent"
                  placeholder="Describe the issue"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Member (Optional)</label>
                <select
                  value={newTicket.member_id}
                  onChange={(e) => setNewTicket({ ...newTicket, member_id: e.target.value })}
                  className="w-full px-3 py-2 bg-fight-gray-900 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent"
                >
                  <option value="">No Member (General Inquiry)</option>
                  {members.map(member => (
                    <option key={member.id} value={member.id}>
                      {member.first_name} {member.last_name} ({member.email})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Priority</label>
                  <select
                    value={newTicket.priority}
                    onChange={(e) => setNewTicket({ ...newTicket, priority: e.target.value })}
                    className="w-full px-3 py-2 bg-fight-gray-900 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Category</label>
                  <select
                    value={newTicket.category}
                    onChange={(e) => setNewTicket({ ...newTicket, category: e.target.value })}
                    className="w-full px-3 py-2 bg-fight-gray-900 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent"
                  >
                    <option value="general">General</option>
                    <option value="billing">Billing</option>
                    <option value="technical">Technical</option>
                    <option value="classes">Classes</option>
                    <option value="membership">Membership</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setIsCreateModalOpen(false);
                  setNewTicket({
                    subject: '',
                    description: '',
                    priority: 'medium',
                    category: 'general',
                    member_id: '',
                    location_id: ''
                  });
                }}
                className="px-4 py-2 bg-fight-gray-700 text-white rounded-md hover:bg-fight-gray-600 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={createTicket}
                className="px-4 py-2 bg-fight-red text-white rounded-md hover:bg-fight-red-dark transition-colors"
              >
                Create Ticket
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {filteredTickets.length === 0 && (
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-fight-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
            <Search className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-white mb-2">No tickets found</h3>
          <p className="text-gray-400 mb-6">
            {searchTerm || statusFilter || priorityFilter || selectedAgents.length > 0
              ? 'Try adjusting your search criteria'
              : 'No support tickets match your current filters'
            }
          </p>
        </div>
      )}
    </div>
  );
};

export default SupportTickets;
