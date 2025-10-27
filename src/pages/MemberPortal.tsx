import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Users,
  UserPlus,
  Key,
  Shield,
  Globe,
  RefreshCw,
  CheckCircle,
  XCircle,
  AlertCircle,
  Settings,
  Eye,
  Edit,
  Trash2
} from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';

interface MemberPortalUser {
  id: number;
  username: string;
  email: string;
  display_name: string;
  roles: string[];
  status: 'active' | 'inactive';
  last_login: string;
  member_id: number;
  member_name: string;
  created_at: string;
}

interface MemberPortalStats {
  total_members: number;
  active_members: number;
  portal_users: number;
  login_sessions_today: number;
  wordpress_connection_status: 'connected' | 'disconnected' | 'error';
}

const MemberPortal: React.FC = () => {
  const [portalUsers, setPortalUsers] = useState<MemberPortalUser[]>([]);
  const [stats, setStats] = useState<MemberPortalStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<MemberPortalUser | null>(null);
  const [newUserForm, setNewUserForm] = useState({
    member_id: '',
    username: '',
    email: '',
    password: '',
    display_name: '',
    role: 'subscriber'
  });
  const [passwordForm, setPasswordForm] = useState({
    user_id: '',
    password: ''
  });

  useEffect(() => {
    fetchPortalUsers();
    fetchStats();
  }, []);

  const fetchPortalUsers = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('member-portal-users', {
        body: { action: 'list' }
      });
      
      if (error) {
        console.error('Error fetching portal users:', error);
        toast.error('Failed to fetch portal users');
        // Simulate data for demo
        setPortalUsers([
          {
            id: 1,
            username: 'john_doe',
            email: 'john@example.com',
            display_name: 'John Doe',
            roles: ['subscriber'],
            status: 'active',
            last_login: '2024-01-15T10:30:00Z',
            member_id: 1,
            member_name: 'John Doe',
            created_at: '2024-01-01T09:00:00Z'
          },
          {
            id: 2,
            username: 'jane_smith',
            email: 'jane@example.com',
            display_name: 'Jane Smith',
            roles: ['subscriber'],
            status: 'active',
            last_login: '2024-01-14T15:45:00Z',
            member_id: 2,
            member_name: 'Jane Smith',
            created_at: '2024-01-02T11:15:00Z'
          }
        ]);
      } else {
        setPortalUsers(data || []);
      }
    } catch (error) {
      console.error('Error fetching portal users:', error);
      toast.error('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('member-portal-stats', {
        body: {}
      });
      
      if (error) {
        console.error('Error fetching portal stats:', error);
        // Simulate stats for demo
        setStats({
          total_members: 247,
          active_members: 235,
          portal_users: 156,
          login_sessions_today: 23,
          wordpress_connection_status: 'error'
        });
      } else {
        setStats(data || {
          total_members: 247,
          active_members: 235,
          portal_users: 156,
          login_sessions_today: 23,
          wordpress_connection_status: 'connected'
        });
      }
    } catch (error) {
      console.error('Error fetching portal stats:', error);
      setStats({
        total_members: 247,
        active_members: 235,
        portal_users: 156,
        login_sessions_today: 23,
        wordpress_connection_status: 'error'
      });
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const { data, error } = await supabase.functions.invoke('member-portal-users', {
        body: {
          action: 'create',
          ...newUserForm
        }
      });
      
      if (error) {
        console.error('Error creating user:', error);
        toast.error(error.message || 'Failed to create user');
      } else {
        toast.success('Portal user created successfully');
        setShowCreateUserModal(false);
        setNewUserForm({
          member_id: '',
          username: '',
          email: '',
          password: '',
          display_name: '',
          role: 'subscriber'
        });
        fetchPortalUsers();
        fetchStats();
      }
    } catch (error) {
      console.error('Error creating user:', error);
      toast.error('Failed to create user');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const { data, error } = await supabase.functions.invoke('member-portal-password', {
        body: {
          user_id: passwordForm.user_id,
          password: passwordForm.password
        }
      });
      
      if (error) {
        console.error('Error resetting password:', error);
        toast.error(error.message || 'Failed to reset password');
      } else {
        toast.success('Password reset successfully');
        setShowPasswordModal(false);
        setPasswordForm({ user_id: '', password: '' });
        setSelectedUser(null);
      }
    } catch (error) {
      console.error('Error resetting password:', error);
      toast.error('Failed to reset password');
    }
  };

  const handleSuspendUser = async (userId: number, username: string) => {
    if (!confirm(`Are you sure you want to suspend the user ${username}?`)) {
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke('member-portal-suspend', {
        body: {
          user_id: userId
        }
      });
      
      if (error) {
        console.error('Error suspending user:', error);
        toast.error(error.message || 'Failed to suspend user');
      } else {
        toast.success('User suspended successfully');
        fetchPortalUsers();
      }
    } catch (error) {
      console.error('Error suspending user:', error);
      toast.error('Failed to suspend user');
    }
  };

  const handleSyncWordPress = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('wordpress-sync-users', {
        body: {}
      });
      
      if (error) {
        console.error('Error syncing WordPress:', error);
        toast.error(error.message || 'Failed to sync with WordPress');
      } else {
        toast.success('WordPress sync initiated successfully');
        fetchPortalUsers();
        fetchStats();
      }
    } catch (error) {
      console.error('Error syncing WordPress:', error);
      toast.error('Failed to sync with WordPress');
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'inactive':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
    }
  };

  const getConnectionStatus = () => {
    if (!stats) return { icon: AlertCircle, color: 'text-gray-500', text: 'Unknown' };
    
    switch (stats.wordpress_connection_status) {
      case 'connected':
        return { icon: CheckCircle, color: 'text-green-500', text: 'Connected' };
      case 'disconnected':
        return { icon: XCircle, color: 'text-red-500', text: 'Disconnected' };
      case 'error':
        return { icon: AlertCircle, color: 'text-yellow-500', text: 'Error' };
      default:
        return { icon: AlertCircle, color: 'text-gray-500', text: 'Unknown' };
    }
  };

  const filteredUsers = portalUsers.filter(user => 
    user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.display_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-fight-red"></div>
      </div>
    );
  }

  const connectionStatus = getConnectionStatus();
  const ConnectionIcon = connectionStatus.icon;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-fight-gradient">Member Portal</h1>
          <p className="text-gray-400 mt-1">Manage member portal access and WordPress integration</p>
        </div>
        <div className="flex space-x-2">
          <button
            onClick={handleSyncWordPress}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center transition-colors"
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Sync WordPress
          </button>
          <button
            onClick={() => setShowCreateUserModal(true)}
            className="bg-fight-red hover:bg-fight-red-dark text-white px-4 py-2 rounded-lg flex items-center transition-colors"
          >
            <UserPlus className="mr-2 h-4 w-4" />
            Create Portal User
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-black border border-fight-red/20 rounded-lg p-6"
        >
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-lg bg-blue-600">
              <Users className="h-6 w-6 text-white" />
            </div>
            <ConnectionIcon className={`h-6 w-6 ${connectionStatus.color}`} />
          </div>
          <div className="mt-4">
            <h3 className="text-sm font-medium text-gray-400">Portal Users</h3>
            <p className="text-3xl font-bold text-white mt-1">{stats?.portal_users || 0}</p>
            <p className="text-xs text-gray-500 mt-1">{connectionStatus.text}</p>
          </div>
        </motion.div>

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
            <h3 className="text-sm font-medium text-gray-400">Active Members</h3>
            <p className="text-3xl font-bold text-white mt-1">{stats?.active_members || 0}</p>
            <p className="text-xs text-gray-500 mt-1">Can access portal</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-black border border-fight-red/20 rounded-lg p-6"
        >
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-lg bg-fight-red">
              <Globe className="h-6 w-6 text-white" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-sm font-medium text-gray-400">Logins Today</h3>
            <p className="text-3xl font-bold text-white mt-1">{stats?.login_sessions_today || 0}</p>
            <p className="text-xs text-gray-500 mt-1">Portal sessions</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-black border border-fight-red/20 rounded-lg p-6"
        >
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-lg bg-purple-600">
              <Shield className="h-6 w-6 text-white" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-sm font-medium text-gray-400">Coverage</h3>
            <p className="text-3xl font-bold text-white mt-1">
              {stats && stats.total_members > 0 ? 
                Math.round((stats.portal_users / stats.total_members) * 100) : 0}%
            </p>
            <p className="text-xs text-gray-500 mt-1">Members with portal access</p>
          </div>
        </motion.div>
      </div>

      {/* Search and Filters */}
      <div className="bg-black border border-fight-red/20 rounded-lg p-6">
        <div className="flex items-center space-x-4">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Search portal users..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-4 pr-4 py-2 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white placeholder-gray-400 focus:ring-2 focus:ring-fight-red focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Portal Users Table */}
      <div className="bg-black border border-fight-red/20 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-fight-gray-700">
            <thead className="bg-fight-gray-800">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Member
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Role
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Last Login
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-black divide-y divide-fight-gray-700">
              {filteredUsers.map((user, index) => (
                <motion.tr
                  key={user.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="hover:bg-fight-gray-800 transition-colors"
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-fight-red rounded-full flex items-center justify-center mr-3">
                        <span className="text-white font-medium text-sm">
                          {user.display_name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <div className="text-sm font-medium text-white">{user.display_name}</div>
                        <div className="text-sm text-gray-400">@{user.username}</div>
                        <div className="text-sm text-gray-400">{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-white">{user.member_name}</div>
                    <div className="text-sm text-gray-400">ID: {user.member_id}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                      {user.roles.join(', ')}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      {getStatusIcon(user.status)}
                      <span className="ml-2 text-sm text-white capitalize">{user.status}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-300">
                      {user.last_login ? new Date(user.last_login).toLocaleDateString() : 'Never'}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex items-center justify-end space-x-2">
                      <button
                        onClick={() => {
                          setSelectedUser(user);
                          setPasswordForm({ user_id: user.id.toString(), password: '' });
                          setShowPasswordModal(true);
                        }}
                        className="text-blue-400 hover:text-blue-300 transition-colors"
                        title="Reset Password"
                      >
                        <Key className="h-4 w-4" />
                      </button>
                      <button className="text-fight-red hover:text-fight-red-light transition-colors" title="View Details">
                        <Eye className="h-4 w-4" />
                      </button>
                      <button className="text-yellow-400 hover:text-yellow-300 transition-colors" title="Edit User">
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleSuspendUser(user.id, user.username)}
                        className="text-red-400 hover:text-red-300 transition-colors"
                        title="Suspend User"
                      >
                        <XCircle className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Empty State */}
      {filteredUsers.length === 0 && (
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-fight-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
            <Users className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-white mb-2">No portal users found</h3>
          <p className="text-gray-400 mb-6">
            {searchTerm ? 'Try adjusting your search criteria' : 'Start by creating portal access for your members'}
          </p>
          {!searchTerm && (
            <button
              onClick={() => setShowCreateUserModal(true)}
              className="bg-fight-red hover:bg-fight-red-dark text-white px-6 py-2 rounded-lg transition-colors"
            >
              Create First Portal User
            </button>
          )}
        </div>
      )}

      {/* Create User Modal */}
      {showCreateUserModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-black border border-fight-red rounded-lg p-6 w-full max-w-md mx-4"
          >
            <h3 className="text-lg font-semibold text-white mb-4">Create Portal User</h3>
            <form onSubmit={handleCreateUser} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Member</label>
                <select
                  value={newUserForm.member_id}
                  onChange={(e) => setNewUserForm({ ...newUserForm, member_id: e.target.value })}
                  required
                  className="w-full px-3 py-2 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent"
                >
                  <option value="">Select member</option>
                  {/* This would be populated with actual members */}
                  <option value="1">John Doe</option>
                  <option value="2">Jane Smith</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Username</label>
                <input
                  type="text"
                  value={newUserForm.username}
                  onChange={(e) => setNewUserForm({ ...newUserForm, username: e.target.value })}
                  required
                  className="w-full px-3 py-2 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Email</label>
                <input
                  type="email"
                  value={newUserForm.email}
                  onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                  required
                  className="w-full px-3 py-2 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Display Name</label>
                <input
                  type="text"
                  value={newUserForm.display_name}
                  onChange={(e) => setNewUserForm({ ...newUserForm, display_name: e.target.value })}
                  required
                  className="w-full px-3 py-2 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Password</label>
                <input
                  type="password"
                  value={newUserForm.password}
                  onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                  required
                  className="w-full px-3 py-2 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Role</label>
                <select
                  value={newUserForm.role}
                  onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                  className="w-full px-3 py-2 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent"
                >
                  <option value="subscriber">Subscriber</option>
                  <option value="contributor">Contributor</option>
                  <option value="author">Author</option>
                </select>
              </div>
              <div className="flex space-x-2 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-fight-red hover:bg-fight-red-dark text-white py-2 px-4 rounded-md transition-colors"
                >
                  Create User
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateUserModal(false)}
                  className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 px-4 rounded-md transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Password Reset Modal */}
      {showPasswordModal && selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-black border border-fight-red rounded-lg p-6 w-full max-w-md mx-4"
          >
            <h3 className="text-lg font-semibold text-white mb-4">
              Reset Password for {selectedUser.display_name}
            </h3>
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">New Password</label>
                <input
                  type="password"
                  value={passwordForm.password}
                  onChange={(e) => setPasswordForm({ ...passwordForm, password: e.target.value })}
                  required
                  className="w-full px-3 py-2 bg-fight-gray-800 border border-fight-gray-600 rounded-md text-white focus:ring-2 focus:ring-fight-red focus:border-transparent"
                />
              </div>
              <div className="flex space-x-2 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-fight-red hover:bg-fight-red-dark text-white py-2 px-4 rounded-md transition-colors"
                >
                  Reset Password
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordModal(false);
                    setSelectedUser(null);
                    setPasswordForm({ user_id: '', password: '' });
                  }}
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

export default MemberPortal;