import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  CreditCard,
  Plus,
  Search,
  Filter,
  DollarSign,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  Calendar,
  User,
  Receipt,
  AlertCircle,
  TrendingUp,
  Eye,
  MoreHorizontal
} from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';

interface Payment {
  id: number;
  payment_id: string;
  member_name: string;
  member_email: string;
  invoice_number: string;
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'failed';
  payment_method: 'payfast' | 'cash' | 'eft';
  payment_date: string;
  receipt_number: string;
  payfast_payment_id: string;
  payfast_token: string;
  processed_by_name: string;
  notes: string;
  created_at: string;
}

interface PaymentStats {
  total_payments: number;
  completed_payments: number;
  failed_payments: number;
  pending_payments: number;
  total_revenue: number;
  revenue_30d: number;
  revenue_7d: number;
  payfast_payments: number;
  cash_payments: number;
  members_with_tokens: number;
}

interface Member {
  id: number;
  name: string;
  email: string;
  payfast_token: string;
}

const Payments: React.FC = () => {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [stats, setStats] = useState<PaymentStats | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [showManualPaymentModal, setShowManualPaymentModal] = useState(false);
  const [showAdHocPaymentModal, setShowAdHocPaymentModal] = useState(false);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    pages: 0
  });

  const [manualPaymentForm, setManualPaymentForm] = useState({
    member_id: '',
    amount: '',
    payment_method: 'cash',
    notes: '',
    payment_date: new Date().toISOString().split('T')[0]
  });

  const [adHocPaymentForm, setAdHocPaymentForm] = useState({
    member_id: '',
    amount: '',
    item_name: '',
    item_description: ''
  });

  useEffect(() => {
    fetchPayments();
    fetchStats();
    fetchMembers();
  }, [searchTerm, statusFilter, methodFilter, pagination.page]);

  const fetchPayments = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('get-payments', {
        body: {
          page: pagination.page,
          limit: pagination.limit,
          ...(searchTerm && { search: searchTerm }),
          ...(statusFilter && { status: statusFilter }),
          ...(methodFilter && { payment_method: methodFilter })
        }
      });
      
      if (error) {
        console.error('Error fetching payments:', error);
        toast.error('Failed to fetch payments');
        return;
      }
      
      if (data) {
        setPayments(data.payments);
        setPagination(prev => ({ ...prev, ...data.pagination }));
      }
    } catch (error) {
      console.error('Error fetching payments:', error);
      toast.error('Failed to fetch payments');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('get-payment-stats');
      
      if (error) {
        console.error('Error fetching payment stats:', error);
        toast.error('Failed to fetch payment statistics');
        return;
      }
      
      if (data) {
        setStats(data);
      }
    } catch (error) {
      console.error('Error fetching payment stats:', error);
      toast.error('Failed to fetch payment statistics');
    }
  };

  const fetchMembers = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('get-members');
      
      if (error) {
        console.error('Error fetching members:', error);
        toast.error('Failed to fetch members');
        return;
      }
      
      if (data) {
        setMembers(data);
      }
    } catch (error) {
      console.error('Error fetching members:', error);
      toast.error('Failed to fetch members');
    }
  };

  const handleManualPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const { data, error } = await supabase.functions.invoke('create-manual-payment', {
        body: manualPaymentForm
      });
      
      if (error) {
        console.error('Error recording manual payment:', error);
        toast.error(error.message || 'Failed to record payment');
        return;
      }
      
      if (data) {
        toast.success('Manual payment recorded successfully');
        setShowManualPaymentModal(false);
        setManualPaymentForm({
          member_id: '',
          amount: '',
          payment_method: 'cash',
          notes: '',
          payment_date: new Date().toISOString().split('T')[0]
        });
        fetchPayments();
        fetchStats();
      }
    } catch (error) {
      console.error('Error recording manual payment:', error);
      toast.error('Failed to record payment');
    }
  };

  const handleAdHocPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const { data, error } = await supabase.functions.invoke('create-payment-request', {
        body: {
          ...adHocPaymentForm,
          return_url: `${window.location.origin}/payment/success`,
          cancel_url: `${window.location.origin}/payment/cancel`
        }
      });
      
      if (error) {
        console.error('Error creating ad-hoc payment:', error);
        toast.error(error.message || 'Failed to create payment request');
        return;
      }
      
      if (data) {
        toast.success('Payment request created. Redirecting to PayFast...');
        
        // Create form and submit to PayFast
        const form = document.createElement('form');
        form.method = 'POST';
        form.action = data.payment_url;
        
        Object.entries(data.payment_data).forEach(([key, value]) => {
          const input = document.createElement('input');
          input.type = 'hidden';
          input.name = key;
          input.value = value as string;
          form.appendChild(input);
        });
        
        document.body.appendChild(form);
        form.submit();
        
        setShowAdHocPaymentModal(false);
        setAdHocPaymentForm({
          member_id: '',
          amount: '',
          item_name: '',
          item_description: ''
        });
      }
    } catch (error) {
      console.error('Error creating ad-hoc payment:', error);
      toast.error('Failed to create payment request');
    }
  };

  const handleCancelToken = async (memberId: number, memberName: string) => {
    if (!confirm(`Are you sure you want to cancel the payment token for ${memberName}?`)) {
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke('cancel-payment-token', {
        body: { member_id: memberId }
      });
      
      if (error) {
        console.error('Error cancelling token:', error);
        toast.error(error.message || 'Failed to cancel payment token');
        return;
      }
      
      if (data) {
        toast.success('Payment token cancelled successfully');
        fetchMembers();
        fetchStats();
      }
    } catch (error) {
      console.error('Error cancelling token:', error);
      toast.error('Failed to cancel payment token');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'failed': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-600" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-600" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-600" />;
    }
  };

  const getMethodIcon = (method: string) => {
    switch (method) {
      case 'payfast':
        return <CreditCard className="h-4 w-4 text-blue-600" />;
      case 'cash':
        return <DollarSign className="h-4 w-4 text-green-600" />;
      case 'eft':
        return <RefreshCw className="h-4 w-4 text-purple-600" />;
      default:
        return <DollarSign className="h-4 w-4 text-gray-600" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-fight-red"></div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Revenue',
      value: `R${(stats?.total_revenue || 0).toLocaleString()}`,
      icon: TrendingUp,
      color: 'green',
      description: 'All time revenue'
    },
    {
      title: 'Completed Payments',
      value: stats?.completed_payments || 0,
      icon: CheckCircle,
      color: 'blue',
      description: 'Successfully processed'
    },
    {
      title: 'Pending Payments',
      value: stats?.pending_payments || 0,
      icon: Clock,
      color: 'yellow',
      description: 'Awaiting completion'
    },
    {
      title: 'Active Tokens',
      value: stats?.members_with_tokens || 0,
      icon: CreditCard,
      color: 'purple',
      description: 'Recurring payment setup'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-fight-gradient">Payment Management</h1>
          <p className="text-gray-400 mt-1">Manage PayFast payments, tokens, and manual receipts</p>
        </div>
        <div className="flex space-x-2">
          <button
            onClick={() => setShowManualPaymentModal(true)}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center transition-colors"
          >
            <Receipt className="mr-2 h-4 w-4" />
            Manual Payment
          </button>
          <button
            onClick={() => setShowAdHocPaymentModal(true)}
            className="bg-fight-red hover:bg-fight-red-dark text-white px-4 py-2 rounded-lg flex items-center transition-colors"
          >
            <Plus className="mr-2 h-4 w-4" />
            Ad-hoc Payment
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          const colorClasses = {
            green: 'bg-green-600',
            blue: 'bg-blue-600',
            yellow: 'bg-yellow-600',
            purple: 'bg-purple-600'
          };
          
          return (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-black border border-fight-red/20 rounded-lg p-6 hover:border-fight-red/50 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className={`p-3 rounded-lg ${colorClasses[stat.color as keyof typeof colorClasses]}`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
              </div>
              <div className="mt-4">
                <h3 className="text-sm font-medium text-gray-400">{stat.title}</h3>
                <p className="text-3xl font-bold text-white mt-1">{stat.value}</p>
                <p className="text-xs text-gray-500 mt-1">{stat.description}</p>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="bg-black border border-fight-red/20 rounded-lg p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Search payments..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white placeholder-gray-400 focus:ring-2 focus:ring-fight-red focus:border-transparent"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent"
          >
            <option value="">All Statuses</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="px-3 py-2 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent"
          >
            <option value="">All Methods</option>
            <option value="payfast">PayFast</option>
            <option value="cash">Cash</option>
            <option value="eft">EFT</option>
          </select>
          <button
            onClick={() => {
              setSearchTerm('');
              setStatusFilter('');
              setMethodFilter('');
            }}
            className="px-3 py-2 bg-fight-gray-800 hover:bg-fight-gray-700 text-white rounded-md transition-colors"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-black border border-fight-red/20 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-fight-gray-700">
            <thead className="bg-fight-gray-800">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Payment
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Member
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Method
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-black divide-y divide-fight-gray-700">
              {payments.map((payment, index) => (
                <motion.tr
                  key={payment.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="hover:bg-fight-gray-800 transition-colors"
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-white">{payment.payment_id}</div>
                      {payment.invoice_number && (
                        <div className="text-sm text-gray-400">Invoice: {payment.invoice_number}</div>
                      )}
                      {payment.receipt_number && (
                        <div className="text-sm text-gray-400">Receipt: {payment.receipt_number}</div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-fight-red rounded-full flex items-center justify-center mr-3">
                        <User className="h-4 w-4 text-white" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-white">{payment.member_name}</div>
                        <div className="text-sm text-gray-400">{payment.member_email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-white">
                      {payment.currency} {payment.amount.toLocaleString()}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      {getMethodIcon(payment.payment_method)}
                      <span className="ml-2 text-sm text-white capitalize">{payment.payment_method}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      {getStatusIcon(payment.status)}
                      <span className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(payment.status)}`}>
                        {payment.status}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm text-gray-300">
                      <Calendar className="mr-2 h-3 w-3" />
                      {payment.payment_date ? new Date(payment.payment_date).toLocaleDateString() : 'Pending'}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex items-center justify-end space-x-2">
                      <button className="text-fight-red hover:text-fight-red-light transition-colors">
                        <Eye className="h-4 w-4" />
                      </button>
                      <button className="text-gray-400 hover:text-white transition-colors">
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment Token Management */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-black border border-fight-red/20 rounded-lg p-6"
      >
        <h3 className="text-lg font-semibold text-white mb-4">Payment Token Management</h3>
        <div className="space-y-3">
          {members.filter(m => m.payfast_token).map(member => (
            <div key={member.id} className="flex items-center justify-between p-3 bg-fight-gray-800 rounded-lg">
              <div className="flex items-center">
                <div className="w-8 h-8 bg-fight-red rounded-full flex items-center justify-center mr-3">
                  <User className="h-4 w-4 text-white" />
                </div>
                <div>
                  <div className="text-sm font-medium text-white">{member.name}</div>
                  <div className="text-sm text-gray-400">{member.email}</div>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-xs bg-green-600 text-white px-2 py-1 rounded-full">
                  Active Token
                </span>
                <button
                  onClick={() => handleCancelToken(member.id, member.name)}
                  className="text-red-400 hover:text-red-300 transition-colors text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          ))}
          {members.filter(m => m.payfast_token).length === 0 && (
            <div className="text-center py-4 text-gray-400">
              No active payment tokens found
            </div>
          )}
        </div>
      </motion.div>

      {/* Manual Payment Modal */}
      {showManualPaymentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-black border border-fight-red rounded-lg p-6 w-full max-w-md mx-4"
          >
            <h3 className="text-lg font-semibold text-white mb-4">Record Manual Payment</h3>
            <form onSubmit={handleManualPayment} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Member</label>
                <select
                  value={manualPaymentForm.member_id}
                  onChange={(e) => setManualPaymentForm({ ...manualPaymentForm, member_id: e.target.value })}
                  required
                  className="w-full px-3 py-2 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent"
                >
                  <option value="">Select member</option>
                  {members.map(member => (
                    <option key={member.id} value={member.id}>
                      {member.name} - {member.email}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Amount (ZAR)</label>
                <input
                  type="number"
                  step="0.01"
                  value={manualPaymentForm.amount}
                  onChange={(e) => setManualPaymentForm({ ...manualPaymentForm, amount: e.target.value })}
                  required
                  className="w-full px-3 py-2 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Payment Method</label>
                <select
                  value={manualPaymentForm.payment_method}
                  onChange={(e) => setManualPaymentForm({ ...manualPaymentForm, payment_method: e.target.value })}
                  className="w-full px-3 py-2 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent"
                >
                  <option value="cash">Cash</option>
                  <option value="eft">EFT</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Payment Date</label>
                <input
                  type="date"
                  value={manualPaymentForm.payment_date}
                  onChange={(e) => setManualPaymentForm({ ...manualPaymentForm, payment_date: e.target.value })}
                  className="w-full px-3 py-2 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Notes</label>
                <textarea
                  value={manualPaymentForm.notes}
                  onChange={(e) => setManualPaymentForm({ ...manualPaymentForm, notes: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent"
                />
              </div>
              <div className="flex space-x-2 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-fight-red hover:bg-fight-red-dark text-white py-2 px-4 rounded-md transition-colors"
                >
                  Record Payment
                </button>
                <button
                  type="button"
                  onClick={() => setShowManualPaymentModal(false)}
                  className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 px-4 rounded-md transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Ad-hoc Payment Modal */}
      {showAdHocPaymentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-black border border-fight-red rounded-lg p-6 w-full max-w-md mx-4"
          >
            <h3 className="text-lg font-semibold text-white mb-4">Create Ad-hoc Payment</h3>
            <form onSubmit={handleAdHocPayment} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Member</label>
                <select
                  value={adHocPaymentForm.member_id}
                  onChange={(e) => setAdHocPaymentForm({ ...adHocPaymentForm, member_id: e.target.value })}
                  required
                  className="w-full px-3 py-2 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent"
                >
                  <option value="">Select member</option>
                  {members.map(member => (
                    <option key={member.id} value={member.id}>
                      {member.name} - {member.email}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Amount (ZAR)</label>
                <input
                  type="number"
                  step="0.01"
                  value={adHocPaymentForm.amount}
                  onChange={(e) => setAdHocPaymentForm({ ...adHocPaymentForm, amount: e.target.value })}
                  required
                  className="w-full px-3 py-2 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Item Name</label>
                <input
                  type="text"
                  value={adHocPaymentForm.item_name}
                  onChange={(e) => setAdHocPaymentForm({ ...adHocPaymentForm, item_name: e.target.value })}
                  required
                  className="w-full px-3 py-2 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Description</label>
                <textarea
                  value={adHocPaymentForm.item_description}
                  onChange={(e) => setAdHocPaymentForm({ ...adHocPaymentForm, item_description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent"
                />
              </div>
              <div className="flex space-x-2 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-fight-red hover:bg-fight-red-dark text-white py-2 px-4 rounded-md transition-colors"
                >
                  Create Payment
                </button>
                <button
                  type="button"
                  onClick={() => setShowAdHocPaymentModal(false)}
                  className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 px-4 rounded-md transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default Payments;