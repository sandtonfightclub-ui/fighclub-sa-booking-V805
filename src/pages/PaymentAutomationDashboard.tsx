import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useStaffAuth } from '../contexts/StaffAuthContext';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

interface PaymentAttempt {
  id: string;
  member_id: string;
  invoice_id: string;
  attempt_number: number;
  attempt_date: string;
  status: string;
  amount: number;
  error_message?: string;
}

interface Invoice {
  id: string;
  member_id: string;
  amount: number;
  due_date: string;
  status: string;
  billing_period_start?: string;
  payment_attempts?: number;
}

interface Member {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  booking_allowed: boolean;
  payfast_subscription_id?: string;
}

const PaymentAutomationDashboard: React.FC = () => {
  const { hasPermission } = useStaffAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);

  // Overview stats
  const [stats, setStats] = useState({
    totalDueToday: 0,
    totalFailed: 0,
    totalProcessing: 0,
    totalPaid: 0,
    blockedMembers: 0
  });

  // Payment attempts
  const [recentAttempts, setRecentAttempts] = useState<PaymentAttempt[]>([]);
  
  // Failed payments
  const [failedPayments, setFailedPayments] = useState<Invoice[]>([]);
  
  // Blocked members
  const [blockedMembers, setBlockedMembers] = useState<Member[]>([]);

  useEffect(() => {
    if (activeTab === 'overview') {
      loadOverviewStats();
      loadRecentAttempts();
    } else if (activeTab === 'failed') {
      loadFailedPayments();
    } else if (activeTab === 'blocked') {
      loadBlockedMembers();
    }
  }, [activeTab]);

  const loadOverviewStats = async () => {
    setLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const currentMonthStart = new Date();
      currentMonthStart.setDate(1);
      const currentMonthStartStr = currentMonthStart.toISOString().split('T')[0];

      // Get invoices due today
      const { data: dueToday } = await supabase
        .from('invoices')
        .select('amount')
        .eq('due_date', today)
        .eq('status', 'pending');

      // Get failed payments from current month
      const { data: failed } = await supabase
        .from('invoices')
        .select('amount')
        .eq('status', 'failed')
        .gte('billing_period_start', currentMonthStartStr);

      // Get processing payments
      const { data: processing } = await supabase
        .from('invoices')
        .select('amount')
        .eq('status', 'processing');

      // Get paid invoices from current month
      const { data: paid } = await supabase
        .from('invoices')
        .select('amount')
        .eq('status', 'paid')
        .gte('billing_period_start', currentMonthStartStr);

      // Get blocked members
      const { data: blocked } = await supabase
        .from('members')
        .select('id')
        .eq('booking_allowed', false);

      setStats({
        totalDueToday: dueToday?.length || 0,
        totalFailed: failed?.length || 0,
        totalProcessing: processing?.length || 0,
        totalPaid: paid?.length || 0,
        blockedMembers: blocked?.length || 0
      });
    } catch (error) {
      console.error('Error loading stats:', error);
      toast.error('Failed to load statistics');
    } finally {
      setLoading(false);
    }
  };

  const loadRecentAttempts = async () => {
    try {
      const { data, error } = await supabase
        .from('payment_attempts')
        .select('*')
        .order('attempt_date', { ascending: false })
        .limit(20);

      if (error) throw error;
      setRecentAttempts(data || []);
    } catch (error) {
      console.error('Error loading recent attempts:', error);
    }
  };

  const loadFailedPayments = async () => {
    setLoading(true);
    try {
      const currentMonthStart = new Date();
      currentMonthStart.setDate(1);
      const currentMonthStartStr = currentMonthStart.toISOString().split('T')[0];

      const { data, error } = await supabase
        .from('invoices')
        .select('*')
        .eq('status', 'failed')
        .gte('billing_period_start', currentMonthStartStr)
        .order('due_date', { ascending: false });

      if (error) throw error;
      setFailedPayments(data || []);
    } catch (error) {
      console.error('Error loading failed payments:', error);
      toast.error('Failed to load failed payments');
    } finally {
      setLoading(false);
    }
  };

  const loadBlockedMembers = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('members')
        .select('id, first_name, last_name, email, booking_allowed, payfast_subscription_id')
        .eq('booking_allowed', false)
        .order('last_name', { ascending: true });

      if (error) throw error;
      setBlockedMembers(data || []);
    } catch (error) {
      console.error('Error loading blocked members:', error);
      toast.error('Failed to load blocked members');
    } finally {
      setLoading(false);
    }
  };

  const handleManualProcessDaily = async () => {
    if (!confirm('Manually trigger daily payment processing? This will process all invoices due today.')) {
      return;
    }

    setProcessing(true);
    try {
      const { data, error } = await supabase.functions.invoke('process-daily-payments', {
        body: {}
      });

      if (error) throw error;
      
      toast.success('Daily payment processing completed successfully');
      loadOverviewStats();
      loadRecentAttempts();
    } catch (error: any) {
      console.error('Error processing daily payments:', error);
      toast.error('Failed to process daily payments: ' + (error.message || 'Unknown error'));
    } finally {
      setProcessing(false);
    }
  };

  const handleManualRetryFriday = async () => {
    if (!confirm('Manually trigger Friday retry processing? This will retry all failed payments from current month.')) {
      return;
    }

    setProcessing(true);
    try {
      const { data, error } = await supabase.functions.invoke('process-friday-retries', {
        body: {}
      });

      if (error) throw error;
      
      toast.success('Friday retry processing completed successfully');
      loadOverviewStats();
      loadRecentAttempts();
      loadFailedPayments();
    } catch (error: any) {
      console.error('Error processing retries:', error);
      toast.error('Failed to process retries: ' + (error.message || 'Unknown error'));
    } finally {
      setProcessing(false);
    }
  };

  const handleRetryInvoice = async (invoiceId: string) => {
    if (!confirm('Retry payment for this invoice?')) {
      return;
    }

    setProcessing(true);
    try {
      const { data, error } = await supabase.functions.invoke('payfast-adhoc-charge', {
        body: { invoiceId }
      });

      if (error) throw error;
      
      toast.success('Payment retry initiated successfully');
      loadFailedPayments();
      loadRecentAttempts();
    } catch (error: any) {
      console.error('Error retrying payment:', error);
      toast.error('Failed to retry payment: ' + (error.message || 'Unknown error'));
    } finally {
      setProcessing(false);
    }
  };

  const handleEnableBooking = async (memberId: string) => {
    if (!confirm('Manually enable booking for this member? This should only be done after confirming payment.')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('members')
        .update({ booking_allowed: true })
        .eq('id', memberId);

      if (error) throw error;
      
      toast.success('Booking enabled for member');
      loadBlockedMembers();
      loadOverviewStats();
    } catch (error: any) {
      console.error('Error enabling booking:', error);
      toast.error('Failed to enable booking: ' + (error.message || 'Unknown error'));
    }
  };

  if (!hasPermission('view_financial')) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">You don't have permission to view payment automation.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Payment Automation Dashboard</h1>
        <p className="text-gray-600">Monitor and manage automated payment processing</p>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          {[
            { key: 'overview', label: 'Overview' },
            { key: 'failed', label: 'Failed Payments' },
            { key: 'blocked', label: 'Blocked Members' },
            { key: 'controls', label: 'Manual Controls' }
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.key
                  ? 'border-red-600 text-red-700'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <div className="text-sm text-gray-600 mb-1">Due Today</div>
              <div className="text-3xl font-bold text-blue-700">{stats.totalDueToday}</div>
            </div>
            <div className="bg-red-50 p-4 rounded-lg border border-red-200">
              <div className="text-sm text-gray-600 mb-1">Failed</div>
              <div className="text-3xl font-bold text-red-700">{stats.totalFailed}</div>
            </div>
            <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
              <div className="text-sm text-gray-600 mb-1">Processing</div>
              <div className="text-3xl font-bold text-yellow-700">{stats.totalProcessing}</div>
            </div>
            <div className="bg-green-50 p-4 rounded-lg border border-green-200">
              <div className="text-sm text-gray-600 mb-1">Paid This Month</div>
              <div className="text-3xl font-bold text-green-700">{stats.totalPaid}</div>
            </div>
            <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
              <div className="text-sm text-gray-600 mb-1">Blocked Members</div>
              <div className="text-3xl font-bold text-orange-700">{stats.blockedMembers}</div>
            </div>
          </div>

          {/* Recent Attempts */}
          <div className="bg-white rounded-lg border">
            <div className="px-6 py-4 border-b">
              <h3 className="text-lg font-semibold">Recent Payment Attempts</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Member ID</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Attempt #</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Error</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {recentAttempts.map((attempt) => (
                    <tr key={attempt.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {format(new Date(attempt.attempt_date), 'MMM dd, HH:mm')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-mono">
                        {attempt.member_id.substring(0, 8)}...
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        R{attempt.amount.toFixed(2)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {attempt.attempt_number}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs rounded ${
                          attempt.status === 'success' 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {attempt.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {attempt.error_message || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Failed Payments Tab */}
      {activeTab === 'failed' && (
        <div>
          <div className="mb-4 flex justify-between items-center">
            <p className="text-gray-600">Showing failed payments from current month only</p>
            <button
              onClick={loadFailedPayments}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
            >
              Refresh
            </button>
          </div>

          <div className="bg-white rounded-lg border">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Invoice ID</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Member ID</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Due Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Attempts</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {failedPayments.map((invoice) => (
                    <tr key={invoice.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-mono">
                        {invoice.id.substring(0, 8)}...
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-mono">
                        {invoice.member_id.substring(0, 8)}...
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        R{Number(invoice.amount).toFixed(2)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {format(new Date(invoice.due_date), 'MMM dd, yyyy')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {invoice.payment_attempts || 0}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <button
                          onClick={() => handleRetryInvoice(invoice.id)}
                          disabled={processing}
                          className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
                        >
                          Retry
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Blocked Members Tab */}
      {activeTab === 'blocked' && (
        <div>
          <div className="mb-4 flex justify-between items-center">
            <p className="text-gray-600">Members with booking privileges suspended</p>
            <button
              onClick={loadBlockedMembers}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
            >
              Refresh
            </button>
          </div>

          <div className="bg-white rounded-lg border">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">PayFast Token</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {blockedMembers.map((member) => (
                    <tr key={member.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {member.first_name} {member.last_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {member.email}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {member.payfast_subscription_id ? (
                          <span className="text-green-600">Active</span>
                        ) : (
                          <span className="text-red-600">Missing</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <button
                          onClick={() => handleEnableBooking(member.id)}
                          className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700"
                        >
                          Enable Booking
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Manual Controls Tab */}
      {activeTab === 'controls' && (
        <div className="space-y-6">
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-yellow-900 mb-2">Warning</h3>
            <p className="text-yellow-800">
              These controls manually trigger automated payment processes. Use with caution as they may charge members' cards immediately.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-2">Daily Payment Processing</h3>
              <p className="text-gray-600 mb-4">
                Processes all invoices due TODAY from the current month. Scheduled to run automatically at 6:00 AM daily.
              </p>
              <button
                onClick={handleManualProcessDaily}
                disabled={processing}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
              >
                {processing ? 'Processing...' : 'Run Daily Processing'}
              </button>
            </div>

            <div className="bg-white border rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-2">Friday Retry Processing</h3>
              <p className="text-gray-600 mb-4">
                Retries all failed payments from the current month. Scheduled to run automatically at 7:00 AM every Friday.
              </p>
              <button
                onClick={handleManualRetryFriday}
                disabled={processing}
                className="w-full px-4 py-2 bg-orange-600 text-white rounded hover:bg-orange-700 disabled:bg-gray-400"
              >
                {processing ? 'Processing...' : 'Run Friday Retries'}
              </button>
            </div>
          </div>

          <div className="bg-white border rounded-lg p-6">
            <h3 className="text-lg font-semibold mb-2">Scheduled Jobs Status</h3>
            <div className="space-y-2">
              <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                <span>Daily Payment Processing</span>
                <span className="text-green-600 font-semibold">Active (6:00 AM daily)</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                <span>Friday Retry Processing</span>
                <span className="text-green-600 font-semibold">Active (7:00 AM Fridays)</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                <span>Month-End Cleanup</span>
                <span className="text-green-600 font-semibold">Active (1:00 AM 1st of month)</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentAutomationDashboard;
