import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Star, X } from 'lucide-react';

interface Ticket {
  id: string;
  ticket_number: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  created_at: string;
  updated_at: string;
}

interface Package {
  id: string;
  name: string;
  price: number;
  package_category: string | null;
}

interface PopupSupportProps {
  isPopup?: boolean;
}

const PopupMemberTicketDashboard: React.FC<PopupSupportProps> = ({ isPopup = true }) => {
  const navigate = useNavigate();
  const { supabaseUser } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showTicketDetailModal, setShowTicketDetailModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [newTicket, setNewTicket] = useState({ 
    subject: '', 
    description: '', 
    priority: 'medium',
    category: 'general',
    selectedPackage: '',
    starRating: 0,
    preferredDate: '',
    cancelMonth: ''
  });
  const [memberId, setMemberId] = useState<string | null>(null);
  const [packages, setPackages] = useState<Package[]>([]);
  const [groupedPackages, setGroupedPackages] = useState<Record<string, Package[]>>({});

  useEffect(() => {
    if (supabaseUser) {
      fetchMemberId();
    }
  }, [supabaseUser]);

  useEffect(() => {
    if (memberId) {
      fetchTickets();
    }
  }, [memberId]);

  useEffect(() => {
    fetchPackages();
  }, []);

  const handleTicketClick = (ticket: Ticket) => {
    setSelectedTicket(ticket);
    setShowTicketDetailModal(true);
  };

  const fetchMemberId = async () => {
    try {
      const { data, error } = await supabase
        .from('members')
        .select('id')
        .eq('user_id', supabaseUser?.id)
        .maybeSingle();

      if (error) {
        console.error('Error fetching member ID:', error);
      } else if (data) {
        setMemberId(data.id);
      } else {
        console.error('Member ID not found for user_id:', supabaseUser?.id);
      }
    } catch (err) {
      console.error('Error fetching member ID:', err);
    }
  };

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase.functions.invoke('support-tickets', {
        body: { member_id: memberId }
      });

      if (error) throw error;
      setTickets(data?.data || []);
    } catch (err) {
      console.error('Error fetching tickets:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPackages = async () => {
    try {
      const { data, error } = await supabase
        .from('packages')
        .select('id, name, price, package_category')
        .order('package_category', { ascending: true })
        .order('price', { ascending: true });

      if (error) throw error;

      const packagesData = data || [];
      setPackages(packagesData);

      // Group packages by category
      const groups: Record<string, Package[]> = {};
      packagesData.forEach(pkg => {
        const category = pkg.package_category || 'Other Packages';
        if (!groups[category]) {
          groups[category] = [];
        }
        groups[category].push(pkg);
      });

      setGroupedPackages(groups);
    } catch (err) {
      console.error('Error fetching packages:', err);
    }
  };

  const getMonthOptions = () => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    const months = [
      {
        value: `${currentMonth + 1}-${currentYear}`,
        label: new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(now)
      }
    ];
    
    // Next month
    const nextMonth = new Date(currentYear, currentMonth + 1, 1);
    months.push({
      value: `${nextMonth.getMonth() + 1}-${nextMonth.getFullYear()}`,
      label: new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(nextMonth)
    });
    
    // Month after next
    const monthAfterNext = new Date(currentYear, currentMonth + 2, 1);
    months.push({
      value: `${monthAfterNext.getMonth() + 1}-${monthAfterNext.getFullYear()}`,
      label: new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(monthAfterNext)
    });
    
    return months;
  };

  const generateSubject = () => {
    switch (newTicket.category) {
      case 'package_change':
        const selectedPkg = packages.find(p => p.id === newTicket.selectedPackage);
        return `Package Change Request - ${selectedPkg?.name || ''}`;
      case 'rate_session':
        return `Session Rating - ${newTicket.starRating} star${newTicket.starRating !== 1 ? 's' : ''}`;
      case 'debit_date':
        return `Debit Date Change Request - ${newTicket.preferredDate}`;
      case 'cancellation':
        return `Cancellation Request - ${newTicket.cancelMonth}`;
      default:
        return newTicket.subject;
    }
  };

  const createTicket = async () => {
    try {
      // Validate based on category
      if (newTicket.category === 'package_change' && !newTicket.selectedPackage) {
        alert('Please select a package to change to');
        return;
      }
      if (newTicket.category === 'rate_session' && newTicket.starRating === 0) {
        alert('Please provide a star rating');
        return;
      }
      if (newTicket.category === 'debit_date' && !newTicket.preferredDate) {
        alert('Please select a preferred debit date');
        return;
      }
      if (newTicket.category === 'cancellation' && !newTicket.cancelMonth) {
        alert('Please select a cancellation month');
        return;
      }
      if (newTicket.category === 'general' && !newTicket.subject.trim()) {
        alert('Please provide a subject');
        return;
      }

      // Generate subject based on category
      const subject = generateSubject();
      
      // Build description based on category
      let description = '';
      switch (newTicket.category) {
        case 'package_change':
          description = `Package change request to: ${packages.find(p => p.id === newTicket.selectedPackage)?.name || ''}`;
          if (newTicket.description.trim()) {
            description += `\n\nAdditional details: ${newTicket.description}`;
          }
          break;
        case 'rate_session':
          description = `Session rating: ${newTicket.starRating} star${newTicket.starRating !== 1 ? 's' : ''}`;
          if (newTicket.description.trim()) {
            description += `\n\nComments: ${newTicket.description}`;
          }
          break;
        case 'debit_date':
          description = `Preferred debit date: ${newTicket.preferredDate}`;
          if (newTicket.description.trim()) {
            description += `\n\nAdditional details: ${newTicket.description}`;
          }
          break;
        case 'cancellation':
          const cancelMonthData = getMonthOptions().find(m => m.value === newTicket.cancelMonth);
          description = `Cancellation requested from: ${cancelMonthData?.label || newTicket.cancelMonth}`;
          if (newTicket.description.trim()) {
            description += `\n\nReason: ${newTicket.description}`;
          }
          break;
        default:
          description = newTicket.description;
      }

      const { data, error } = await supabase.functions.invoke('support-tickets', {
        body: {
          subject,
          description,
          priority: newTicket.priority,
          member_id: memberId,
          category: newTicket.category
        }
      });

      if (error) throw error;

      setShowCreateModal(false);
      setNewTicket({ 
        subject: '', 
        description: '', 
        priority: 'medium',
        category: 'general',
        selectedPackage: '',
        starRating: 0,
        preferredDate: '',
        cancelMonth: ''
      });
      fetchTickets();
    } catch (err: any) {
      console.error('Error creating ticket:', err);
      alert('Failed to create ticket: ' + err.message);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-yellow-600'; // In Progress - Yellow
      case 'pending': return 'bg-green-600'; // Agent Responded - Green
      case 'resolved': return 'bg-green-600'; // Resolved - Green
      case 'closed': return 'bg-gray-600'; // Closed - Gray
      default: return 'bg-gray-600';
    }
  };

  const getStatusDisplay = (status: string) => {
    switch (status) {
      case 'open': return 'In Progress';
      case 'pending': return 'Agent Responded';
      case 'resolved': return 'Resolved';
      case 'closed': return 'Closed';
      default: return status;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 text-white">
      {!isPopup && (
        <header className="bg-black/50 backdrop-blur-sm border-b border-gray-800">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold">Support Tickets</h1>
                <p className="text-sm text-gray-400">Manage your support requests</p>
              </div>
              <div className="flex gap-4">
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg"
                >
                  Create Ticket
                </button>
              </div>
            </div>
          </div>
        </header>
      )}

      <div className="max-w-7xl mx-auto px-6 py-8">
        {loading ? (
          <div className="text-center">Loading tickets...</div>
        ) : tickets.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-400 mb-4">You have no support tickets yet.</p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg"
            >
              Create Your First Ticket
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {isPopup && (
              <div className="flex justify-end mb-4">
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg shadow-lg font-semibold"
                >
                  Create Ticket
                </button>
              </div>
            )}
            {tickets.map((ticket) => (
              <div
                key={ticket.id}
                onClick={() => handleTicketClick(ticket)}
                className="bg-gray-800/50 border border-gray-700 rounded-lg p-6 cursor-pointer hover:bg-gray-800/70 transition-all"
              >
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-lg font-semibold">{ticket.subject}</h3>
                  <span className={`${getStatusColor(ticket.status)} text-white px-3 py-1 rounded-full text-xs`}>
                    {getStatusDisplay(ticket.status)}
                  </span>
                </div>
                <p className="text-gray-400 text-sm mb-2">{ticket.ticket_number}</p>
                <p className="text-gray-300 text-sm line-clamp-2">{ticket.description}</p>
                <div className="mt-4 text-xs text-gray-500">
                  Created: {new Date(ticket.created_at).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-lg p-8 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold">Create Support Ticket</h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-gray-400 hover:text-white"
              >
                <X size={24} />
              </button>
            </div>
            
            <div className="space-y-4">
              {/* Category Selection */}
              <div>
                <label className="block text-sm font-medium mb-2">What is this about?</label>
                <select
                  value={newTicket.category}
                  onChange={(e) => setNewTicket({ 
                    ...newTicket, 
                    category: e.target.value,
                    selectedPackage: '',
                    starRating: 0,
                    preferredDate: '',
                    cancelMonth: '',
                    subject: '',
                    description: ''
                  })}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white"
                >
                  <option value="package_change">Package Change</option>
                  <option value="rate_session">Rate Your Session</option>
                  <option value="debit_date">Change Debit Date</option>
                  <option value="cancellation">Cancellation Request</option>
                  <option value="general">General</option>
                </select>
              </div>

              {/* Package Change Selection */}
              {newTicket.category === 'package_change' && (
                <div>
                  <label className="block text-sm font-medium mb-2">Which package do you want to change to?</label>
                  <select
                    value={newTicket.selectedPackage}
                    onChange={(e) => setNewTicket({ ...newTicket, selectedPackage: e.target.value })}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white"
                  >
                    <option value="">Select a package</option>
                    {Object.entries(groupedPackages).map(([category, categoryPackages]) => (
                      <optgroup key={category} label={category}>
                        {categoryPackages.map(pkg => (
                          <option key={pkg.id} value={pkg.id}>
                            {pkg.name} - R{pkg.price}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  <div className="mt-3">
                    <label className="block text-sm font-medium mb-2">Additional details (optional)</label>
                    <textarea
                      value={newTicket.description}
                      onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white h-24"
                      placeholder="Any additional information about your package change"
                    />
                  </div>
                </div>
              )}

              {/* Session Rating */}
              {newTicket.category === 'rate_session' && (
                <div>
                  <label className="block text-sm font-medium mb-2">How would you rate your session?</label>
                  <div className="flex gap-2 mb-3">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setNewTicket({ ...newTicket, starRating: star })}
                        className={`p-1 ${newTicket.starRating >= star ? 'text-yellow-400' : 'text-gray-600'}`}
                      >
                        <Star size={32} fill={newTicket.starRating >= star ? 'currentColor' : 'none'} />
                      </button>
                    ))}
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Comments (optional)</label>
                    <textarea
                      value={newTicket.description}
                      onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white h-24"
                      placeholder="Tell us about your session experience"
                    />
                  </div>
                </div>
              )}

              {/* General Category */}
              {newTicket.category === 'general' && (
                <div>
                  <label className="block text-sm font-medium mb-2">Subject</label>
                  <input
                    type="text"
                    value={newTicket.subject}
                    onChange={(e) => setNewTicket({ ...newTicket, subject: e.target.value })}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white"
                    placeholder="Brief description of your issue"
                  />
                  <div className="mt-3">
                    <label className="block text-sm font-medium mb-2">Description</label>
                    <textarea
                      value={newTicket.description}
                      onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white h-32"
                      placeholder="Provide detailed information about your issue"
                    />
                  </div>
                </div>
              )}

              {/* Debit Date Change */}
              {newTicket.category === 'debit_date' && (
                <div>
                  <label className="block text-sm font-medium mb-2">What date would you prefer?</label>
                  <select
                    value={newTicket.preferredDate}
                    onChange={(e) => setNewTicket({ ...newTicket, preferredDate: e.target.value })}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white"
                  >
                    <option value="">Select a date</option>
                    <option value="1st">1st</option>
                    <option value="5th">5th</option>
                    <option value="15th">15th</option>
                    <option value="25th">25th</option>
                    <option value="28th">28th</option>
                  </select>
                  <div className="mt-3">
                    <label className="block text-sm font-medium mb-2">Additional details (optional)</label>
                    <textarea
                      value={newTicket.description}
                      onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white h-24"
                      placeholder="Any additional information about your debit date change"
                    />
                  </div>
                </div>
              )}

              {/* Cancellation Request */}
              {newTicket.category === 'cancellation' && (
                <div>
                  <label className="block text-sm font-medium mb-2">Which month would you prefer to cancel from?</label>
                  <select
                    value={newTicket.cancelMonth}
                    onChange={(e) => setNewTicket({ ...newTicket, cancelMonth: e.target.value })}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white"
                  >
                    <option value="">Select a month</option>
                    {getMonthOptions().map(month => (
                      <option key={month.value} value={month.value}>
                        {month.label}
                      </option>
                    ))}
                  </select>
                  <div className="mt-3">
                    <label className="block text-sm font-medium mb-2">Reason (optional)</label>
                    <textarea
                      value={newTicket.description}
                      onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white h-24"
                      placeholder="Please let us know the reason for your cancellation"
                    />
                  </div>
                </div>
              )}

              {/* Priority - only show if not rate_session */}
              {newTicket.category !== 'rate_session' && (
                <div>
                  <label className="block text-sm font-medium mb-2">Priority</label>
                  <select
                    value={newTicket.priority}
                    onChange={(e) => setNewTicket({ ...newTicket, priority: e.target.value })}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              )}
            </div>
            
            <div className="flex gap-4 mt-6">
              <button
                onClick={createTicket}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg"
              >
                Create Ticket
              </button>
              <button
                onClick={() => setShowCreateModal(false)}
                className="flex-1 bg-gray-700 hover:bg-gray-600 text-white px-6 py-3 rounded-lg"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ticket Detail Modal */}
      {showTicketDetailModal && selectedTicket && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-lg p-8 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold">Ticket Details</h2>
              <button
                onClick={() => setShowTicketDetailModal(false)}
                className="text-gray-400 hover:text-white"
              >
                <X size={24} />
              </button>
            </div>
            
            <div className="space-y-6">
              <div className="bg-gray-700/50 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-semibold">{selectedTicket.subject}</h3>
                  <span className={`${getStatusColor(selectedTicket.status)} text-white px-3 py-1 rounded-full text-xs`}>
                    {getStatusDisplay(selectedTicket.status)}
                  </span>
                </div>
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-400">Ticket Number:</span>
                    <p className="text-white font-medium">{selectedTicket.ticket_number}</p>
                  </div>
                  <div>
                    <span className="text-gray-400">Priority:</span>
                    <p className="text-white font-medium capitalize">{selectedTicket.priority}</p>
                  </div>
                  <div>
                    <span className="text-gray-400">Created:</span>
                    <p className="text-white font-medium">{new Date(selectedTicket.created_at).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <span className="text-gray-400">Last Updated:</span>
                    <p className="text-white font-medium">{new Date(selectedTicket.updated_at).toLocaleDateString()}</p>
                  </div>
                </div>
                
                <div className="mt-4">
                  <span className="text-gray-400">Description:</span>
                  <p className="text-white mt-2 p-4 bg-gray-600/30 rounded-lg">
                    {selectedTicket.description}
                  </p>
                </div>
              </div>
              
              <div className="flex justify-end">
                <button
                  onClick={() => setShowTicketDetailModal(false)}
                  className="bg-gray-700 hover:bg-gray-600 text-white px-6 py-3 rounded-lg"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PopupMemberTicketDashboard;
