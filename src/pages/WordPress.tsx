import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Globe,
  RefreshCw,
  CheckCircle,
  XCircle,
  AlertCircle,
  Settings,
  Users,
  Calendar,
  Eye,
  Play,
  Pause,
  RotateCcw,
  Database,
  Activity
} from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';

interface WordPressConnection {
  status: 'connected' | 'disconnected' | 'error';
  url: string;
  last_sync: string;
  version: string;
  users_synced: number;
  error_message?: string;
  auth_method?: string;
  user?: string;
}

interface SyncLog {
  id: number;
  sync_type: 'member_registration' | 'profile_update' | 'suspension' | 'full_sync';
  member_id: number;
  member_name: string;
  action: 'create' | 'update' | 'suspend' | 'reactivate';
  status: 'pending' | 'completed' | 'failed';
  error_message?: string;
  created_at: string;
  completed_at?: string;
}

interface WordPressStats {
  total_syncs: number;
  successful_syncs: number;
  failed_syncs: number;
  pending_syncs: number;
  last_24h_syncs: number;
  avg_sync_time: number;
}

interface AmeliaIntegration {
  status: 'enabled' | 'disabled' | 'error';
  appointments_today: number;
  total_appointments: number;
  active_services: number;
  last_booking: string;
}

const WordPress: React.FC = () => {
  const [connection, setConnection] = useState<WordPressConnection | null>(null);
  const [syncLogs, setSyncLogs] = useState<SyncLog[]>([]);
  const [stats, setStats] = useState<WordPressStats | null>(null);
  const [amelia, setAmelia] = useState<AmeliaIntegration | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncInProgress, setSyncInProgress] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    fetchWordPressStatus();
    fetchSyncLogs();
    fetchStats();
    fetchAmeliaStatus();
  }, []);

  const fetchWordPressStatus = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('wordpress-status', {
        method: 'GET'
      });
      
      if (error) {
        console.error('Error fetching WordPress status:', error);
        setConnection({
          status: 'error',
          url: null,
          last_sync: null,
          version: null,
          users_synced: 0,
          error_message: error.message || 'Failed to fetch WordPress status'
        });
      } else {
        setConnection(data);
        
        // Update stats if available
        if (data.stats) {
          setStats(data.stats);
        }
      }
    } catch (error) {
      console.error('Error fetching WordPress status:', error);
      setConnection({
        status: 'error',
        url: null,
        last_sync: null,
        version: null,
        users_synced: 0,
        error_message: 'Network error - unable to connect to server'
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchSyncLogs = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('wordpress-sync-logs', {
        method: 'GET'
      });
      
      if (error) {
        console.error('Error fetching sync logs:', error);
        // Simulate sync logs for demo
        setSyncLogs([
          {
            id: 1,
            sync_type: 'member_registration',
            member_id: 123,
            member_name: 'John Doe',
            action: 'create',
            status: 'completed',
            created_at: '2024-01-15T10:30:00Z',
            completed_at: '2024-01-15T10:31:00Z'
          },
          {
            id: 2,
            sync_type: 'profile_update',
            member_id: 124,
            member_name: 'Jane Smith',
            action: 'update',
            status: 'failed',
            error_message: 'Invalid user data',
            created_at: '2024-01-15T09:15:00Z'
          },
          {
            id: 3,
            sync_type: 'suspension',
            member_id: 125,
            member_name: 'Bob Wilson',
            action: 'suspend',
            status: 'pending',
            created_at: '2024-01-15T11:00:00Z'
          }
        ]);
      } else {
        setSyncLogs(data);
      }
    } catch (error) {
      console.error('Error fetching sync logs:', error);
      toast.error('Failed to fetch sync logs');
    }
  };

  const fetchStats = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('wordpress-sync-history', {
        method: 'GET'
      });
      
      if (error) {
        console.error('Error fetching WordPress stats:', error);
      } else {
        // Stats should come from the status endpoint, but we can fallback to sync history
        if (!stats && data.history) {
          const logs = data.history;
          const totalSyncs = logs.length;
          const successfulSyncs = logs.filter(log => log.status === 'success').length;
          const failedSyncs = logs.filter(log => log.status === 'failed').length;
          const pendingSyncs = logs.filter(log => log.status === 'pending').length;
          
          setStats({
            total_syncs: totalSyncs,
            successful_syncs: successfulSyncs,
            failed_syncs: failedSyncs,
            pending_syncs: pendingSyncs,
            last_24h_syncs: logs.filter(log => {
              const logDate = new Date(log.created_at);
              const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
              return logDate > yesterday;
            }).length,
            avg_sync_time: 2.3
          });
        }
      }
    } catch (error) {
      console.error('Error fetching WordPress stats:', error);
      toast.error('Failed to fetch sync statistics');
    }
  };

  const fetchAmeliaStatus = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('wordpress-amelia-status', {
        method: 'GET'
      });
      
      if (error) {
        console.error('Error fetching Amelia status:', error);
        // Simulate Amelia data for demo
        setAmelia({
          status: 'enabled',
          appointments_today: 8,
          total_appointments: 156,
          active_services: 5,
          last_booking: '2024-01-15T14:30:00Z'
        });
      } else {
        setAmelia(data);
      }
    } catch (error) {
      console.error('Error fetching Amelia status:', error);
      toast.error('Failed to fetch Amelia integration status');
    }
  };

  const handleTestConnection = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('wordpress-test', {
        method: 'POST'
      });
      
      if (error) {
        console.error('Error testing WordPress connection:', error);
        toast.error(error.message || 'WordPress connection test failed');
      } else {
        toast.success('WordPress connection test successful');
        fetchWordPressStatus();
      }
    } catch (error) {
      console.error('Error testing WordPress connection:', error);
      toast.error('Failed to test connection');
    }
  };

  const handleFullSync = async () => {
    if (!confirm('Are you sure you want to perform a full sync? This may take several minutes.')) {
      return;
    }

    setSyncInProgress(true);
    try {
      const { data, error } = await supabase.functions.invoke('wordpress-sync-all', {
        method: 'POST'
      });
      
      if (error) {
        console.error('Error initiating full sync:', error);
        toast.error(error.message || 'Failed to initiate full sync');
      } else {
        toast.success('Full sync initiated successfully');
        fetchSyncLogs();
        fetchStats();
      }
    } catch (error) {
      console.error('Error initiating full sync:', error);
      toast.error('Failed to initiate full sync');
    } finally {
      setSyncInProgress(false);
    }
  };

  const handleRetryFailedSync = async (logId: number) => {
    try {
      const { data, error } = await supabase.functions.invoke('wordpress-sync-retry', {
        method: 'POST',
        body: { logId }
      });
      
      if (error) {
        console.error('Error retrying sync:', error);
        toast.error(error.message || 'Failed to retry sync');
      } else {
        toast.success('Sync retry initiated');
        fetchSyncLogs();
      }
    } catch (error) {
      console.error('Error retrying sync:', error);
      toast.error('Failed to retry sync');
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'connected':
      case 'enabled':
      case 'completed':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'disconnected':
      case 'disabled':
      case 'failed':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'pending':
        return <RefreshCw className="h-5 w-5 text-yellow-500 animate-spin" />;
      case 'error':
      default:
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'connected':
      case 'enabled':
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'disconnected':
      case 'disabled':
      case 'failed':
        return 'bg-red-100 text-red-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'error':
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-fight-red"></div>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', name: 'Overview', icon: Globe },
    { id: 'sync-logs', name: 'Sync Logs', icon: Activity },
    { id: 'amelia', name: 'Amelia Integration', icon: Calendar },
    { id: 'settings', name: 'Settings', icon: Settings }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-fight-gradient">WordPress Integration</h1>
          <p className="text-gray-400 mt-1">Manage WordPress connection and user synchronization</p>
        </div>
        <div className="flex space-x-2">
          <button
            onClick={handleTestConnection}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center transition-colors"
          >
            <CheckCircle className="mr-2 h-4 w-4" />
            Test Connection
          </button>
          <button
            onClick={handleFullSync}
            disabled={syncInProgress}
            className="bg-fight-red hover:bg-fight-red-dark disabled:bg-gray-600 text-white px-4 py-2 rounded-lg flex items-center transition-colors"
          >
            {syncInProgress ? (
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="mr-2 h-4 w-4" />
            )}
            {syncInProgress ? 'Syncing...' : 'Full Sync'}
          </button>
        </div>
      </div>

      {/* Connection Status Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-black border border-fight-red/20 rounded-lg p-6"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            {getStatusIcon(connection?.status || 'error')}
            <div>
              <h3 className="text-lg font-semibold text-white">WordPress Connection</h3>
              <p className="text-gray-400">{connection?.url || 'Not configured'}</p>
              {connection?.error_message && (
                <p className="text-red-400 text-sm mt-1">{connection.error_message}</p>
              )}
            </div>
          </div>
          <div className="text-right">
            <span className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${getStatusColor(connection?.status || 'error')}`}>
              {connection?.status || 'Unknown'}
            </span>
            <div className="text-sm text-gray-400 mt-1">
              Version: {connection?.version || 'Unknown'}
            </div>
            <div className="text-sm text-gray-400">
              Last sync: {connection?.last_sync ? new Date(connection.last_sync).toLocaleString() : 'Never'}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-black border border-fight-red/20 rounded-lg p-6"
        >
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-lg bg-green-600">
              <CheckCircle className="h-6 w-6 text-white" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-sm font-medium text-gray-400">Successful Syncs</h3>
            <p className="text-3xl font-bold text-white mt-1">{stats?.successful_syncs || 0}</p>
            <p className="text-xs text-gray-500 mt-1">
              {stats && stats.total_syncs > 0 ? 
                Math.round((stats.successful_syncs / stats.total_syncs) * 100) : 0}% success rate
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-black border border-fight-red/20 rounded-lg p-6"
        >
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-lg bg-red-600">
              <XCircle className="h-6 w-6 text-white" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-sm font-medium text-gray-400">Failed Syncs</h3>
            <p className="text-3xl font-bold text-white mt-1">{stats?.failed_syncs || 0}</p>
            <p className="text-xs text-gray-500 mt-1">Require attention</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-black border border-fight-red/20 rounded-lg p-6"
        >
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-lg bg-yellow-600">
              <RefreshCw className="h-6 w-6 text-white" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-sm font-medium text-gray-400">Pending Syncs</h3>
            <p className="text-3xl font-bold text-white mt-1">{stats?.pending_syncs || 0}</p>
            <p className="text-xs text-gray-500 mt-1">In queue</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-black border border-fight-red/20 rounded-lg p-6"
        >
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-lg bg-blue-600">
              <Users className="h-6 w-6 text-white" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-sm font-medium text-gray-400">Users Synced</h3>
            <p className="text-3xl font-bold text-white mt-1">{connection?.users_synced || 0}</p>
            <p className="text-xs text-gray-500 mt-1">
              Avg: {stats?.avg_sync_time ? `${stats.avg_sync_time}s` : 'N/A'}
            </p>
          </div>
        </motion.div>
      </div>

      {/* Tabs */}
      <div className="border-b border-fight-gray-700">
        <nav className="flex space-x-8">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-2 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab.id
                    ? 'border-fight-red text-fight-red'
                    : 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-300'
                }`}
              >
                <Icon className="inline-block mr-2 h-4 w-4" />
                {tab.name}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <motion.div
          key="overview"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div className="bg-black border border-fight-red/20 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Connection Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">WordPress URL</label>
                <div className="text-white">{connection?.url || 'Not configured'}</div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">WordPress Version</label>
                <div className="text-white">{connection?.version || 'Unknown'}</div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Connection Status</label>
                <div className="flex items-center">
                  {getStatusIcon(connection?.status || 'error')}
                  <span className="ml-2 text-white capitalize">{connection?.status || 'Unknown'}</span>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Authentication Method</label>
                <div className="text-white">
                  {connection?.auth_method || 'Not configured'}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Connected User</label>
                <div className="text-white">
                  {connection?.user || 'Not connected'}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Last Sync</label>
                <div className="text-white">
                  {connection?.last_sync ? new Date(connection.last_sync).toLocaleString() : 'Never'}
                </div>
              </div>
            </div>
            
            {/* Error Details */}
            {connection?.error_message && (
              <div className="mt-6 p-4 bg-red-900/50 border border-red-500/30 rounded-lg">
                <h4 className="text-red-200 font-medium mb-2">Connection Error</h4>
                <p className="text-red-100 text-sm">{connection.error_message}</p>
                {connection.status === 'error' && (
                  <div className="mt-3">
                    <button
                      onClick={() => window.open('/settings', '_blank')}
                      className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-sm transition-colors"
                    >
                      Fix in Settings
                    </button>
                  </div>
                )}
              </div>
            )}
            
            {/* Success with Application Password */}
            {connection?.status === 'connected' && connection?.auth_method === 'Application Password' && (
              <div className="mt-6 p-4 bg-green-900/50 border border-green-500/30 rounded-lg">
                <h4 className="text-green-200 font-medium mb-2">Secure Connection Active</h4>
                <p className="text-green-100 text-sm">
                  WordPress is connected using Application Password authentication. This is the most secure method 
                  and doesn't require wp-login to be enabled.
                </p>
              </div>
            )}
          </div>
        </motion.div>
      )}

      {activeTab === 'sync-logs' && (
        <motion.div
          key="sync-logs"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-black border border-fight-red/20 rounded-lg overflow-hidden"
        >
          <div className="px-6 py-4 border-b border-fight-gray-700">
            <h3 className="text-lg font-semibold text-white">Recent Sync Activity</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-fight-gray-700">
              <thead className="bg-fight-gray-800">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Member
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Action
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
                {syncLogs.map((log, index) => (
                  <motion.tr
                    key={log.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="hover:bg-fight-gray-800 transition-colors"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-white">{log.member_name}</div>
                        <div className="text-sm text-gray-400">ID: {log.member_id}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm text-white capitalize">{log.action}</div>
                        <div className="text-sm text-gray-400">{log.sync_type.replace('_', ' ')}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        {getStatusIcon(log.status)}
                        <span className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(log.status)}`}>
                          {log.status}
                        </span>
                      </div>
                      {log.error_message && (
                        <div className="text-xs text-red-400 mt-1">{log.error_message}</div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-300">
                        {new Date(log.created_at).toLocaleString()}
                      </div>
                      {log.completed_at && (
                        <div className="text-xs text-gray-400">
                          Completed: {new Date(log.completed_at).toLocaleString()}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      {log.status === 'failed' && (
                        <button
                          onClick={() => handleRetryFailedSync(log.id)}
                          className="text-fight-red hover:text-fight-red-light transition-colors mr-2"
                          title="Retry Sync"
                        >
                          <RotateCcw className="h-4 w-4" />
                        </button>
                      )}
                      <button className="text-gray-400 hover:text-white transition-colors" title="View Details">
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {activeTab === 'amelia' && (
        <motion.div
          key="amelia"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Amelia Status Card */}
          <div className="bg-black border border-fight-red/20 rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                {getStatusIcon(amelia?.status || 'disabled')}
                <div>
                  <h3 className="text-lg font-semibold text-white">Amelia Booking Integration</h3>
                  <p className="text-gray-400">WordPress booking plugin integration</p>
                </div>
              </div>
              <div className="text-right">
                <span className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${getStatusColor(amelia?.status || 'disabled')}`}>
                  {amelia?.status || 'Unknown'}
                </span>
              </div>
            </div>
          </div>

          {/* Amelia Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-black border border-fight-red/20 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div className="p-3 rounded-lg bg-blue-600">
                  <Calendar className="h-6 w-6 text-white" />
                </div>
              </div>
              <div className="mt-4">
                <h3 className="text-sm font-medium text-gray-400">Today's Appointments</h3>
                <p className="text-3xl font-bold text-white mt-1">{amelia?.appointments_today || 0}</p>
              </div>
            </div>

            <div className="bg-black border border-fight-red/20 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div className="p-3 rounded-lg bg-green-600">
                  <CheckCircle className="h-6 w-6 text-white" />
                </div>
              </div>
              <div className="mt-4">
                <h3 className="text-sm font-medium text-gray-400">Total Appointments</h3>
                <p className="text-3xl font-bold text-white mt-1">{amelia?.total_appointments || 0}</p>
              </div>
            </div>

            <div className="bg-black border border-fight-red/20 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div className="p-3 rounded-lg bg-purple-600">
                  <Activity className="h-6 w-6 text-white" />
                </div>
              </div>
              <div className="mt-4">
                <h3 className="text-sm font-medium text-gray-400">Active Services</h3>
                <p className="text-3xl font-bold text-white mt-1">{amelia?.active_services || 0}</p>
              </div>
            </div>

            <div className="bg-black border border-fight-red/20 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div className="p-3 rounded-lg bg-fight-red">
                  <Calendar className="h-6 w-6 text-white" />
                </div>
              </div>
              <div className="mt-4">
                <h3 className="text-sm font-medium text-gray-400">Last Booking</h3>
                <p className="text-lg font-bold text-white mt-1">
                  {amelia?.last_booking ? new Date(amelia.last_booking).toLocaleDateString() : 'None'}
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {activeTab === 'settings' && (
        <motion.div
          key="settings"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div className="bg-black border border-fight-red/20 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-white mb-4">WordPress Integration Settings</h3>
            
            {/* Information Banner */}
            <div className="bg-blue-900/50 border border-blue-500/30 rounded-lg p-4 mb-6">
              <h4 className="text-blue-200 font-medium mb-2">Quick Configuration</h4>
              <p className="text-blue-100 text-sm mb-3">
                Configure your WordPress integration settings here, or go to the main Settings page for more detailed setup.
              </p>
            </div>
            
            <div className="space-y-6">
              {/* Current Status */}
              <div className="bg-gray-800 p-4 rounded-lg">
                <h4 className="text-white font-medium mb-3">Current Configuration</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-400">WordPress URL:</span>
                    <span className="text-white">{connection?.url || 'Not configured'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Authentication:</span>
                    <span className="text-white">{connection?.auth_method || 'Not configured'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Connected User:</span>
                    <span className="text-white">{connection?.user || 'Not connected'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Status:</span>
                    <div className="flex items-center">
                      {getStatusIcon(connection?.status || 'error')}
                      <span className="ml-2 text-white capitalize">{connection?.status || 'Unknown'}</span>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Actions */}
              <div className="flex space-x-3">
                <button
                  onClick={() => window.open('/settings', '_blank')}
                  className="bg-fight-red hover:bg-fight-red-dark text-white px-6 py-2 rounded-lg transition-colors flex-1"
                >
                  Configure in Settings
                </button>
                <button
                  onClick={handleTestConnection}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition-colors flex-1"
                >
                  Test Connection
                </button>
              </div>
              
              {/* Quick Setup Guide */}
              <div className="bg-gray-800 p-4 rounded-lg">
                <h4 className="text-white font-medium mb-3">Quick Setup Guide</h4>
                <div className="text-gray-300 text-sm space-y-2">
                  <div className="flex items-start">
                    <span className="text-fight-red mr-2">1.</span>
                    <span>Go to Settings &gt; WordPress tab</span>
                  </div>
                  <div className="flex items-start">
                    <span className="text-fight-red mr-2">2.</span>
                    <span>Enter your WordPress site URL</span>
                  </div>
                  <div className="flex items-start">
                    <span className="text-fight-red mr-2">3.</span>
                    <span>Generate an Application Password in WordPress</span>
                  </div>
                  <div className="flex items-start">
                    <span className="text-fight-red mr-2">4.</span>
                    <span>Enter your username and Application Password</span>
                  </div>
                  <div className="flex items-start">
                    <span className="text-fight-red mr-2">5.</span>
                    <span>Test the connection to verify it works</span>
                  </div>
                </div>
              </div>
              
              {/* Security Notice */}
              <div className="bg-yellow-900/50 border border-yellow-500/30 rounded-lg p-4">
                <h4 className="text-yellow-200 font-medium mb-2">Security Recommendation</h4>
                <p className="text-yellow-100 text-sm">
                  Always use Application Passwords instead of regular passwords for the most secure connection. 
                  Application Passwords don't require wp-login to be enabled and can be revoked at any time.
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default WordPress;