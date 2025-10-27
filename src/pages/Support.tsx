import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  LifeBuoy, 
  Ticket, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  TrendingUp,
  Users,
  MessageSquare,
  Plus,
  Search
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';

interface SupportStats {
  total_tickets: number;
  open_tickets: number;
  in_progress_tickets: number;
  waiting_customer_tickets: number;
  resolved_tickets: number;
  closed_tickets: number;
  urgent_open_tickets: number;
  avg_response_time_hours: number;
  tickets_last_7_days: number;
  resolved_last_7_days: number;
}

const Support: React.FC = () => {
  const [stats, setStats] = useState<SupportStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSupportStats();
  }, []);

  const fetchSupportStats = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('support-stats', {
        body: {}
      });
      
      if (error) {
        console.error('Error fetching support stats:', error);
      } else {
        // Handle wrapped response - edge functions may return data.data or direct data
        const statsData = data?.data || data;
        setStats(statsData);
      }
    } catch (error) {
      console.error('Error fetching support stats:', error);
    } finally {
      setLoading(false);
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
      title: 'Total Tickets',
      value: stats?.total_tickets || 0,
      icon: Ticket,
      color: 'blue',
      description: 'All time tickets'
    },
    {
      title: 'Open Tickets',
      value: stats?.open_tickets || 0,
      icon: AlertCircle,
      color: 'red',
      description: 'Awaiting response'
    },
    {
      title: 'In Progress',
      value: stats?.in_progress_tickets || 0,
      icon: Clock,
      color: 'yellow',
      description: 'Being worked on'
    },
    {
      title: 'Resolved (7d)',
      value: stats?.resolved_last_7_days || 0,
      icon: CheckCircle,
      color: 'green',
      description: 'Past 7 days'
    }
  ];

  const getColorClasses = (color: string) => {
    const colors: Record<string, string> = {
      blue: 'bg-blue-600',
      red: 'bg-fight-red',
      yellow: 'bg-yellow-600',
      green: 'bg-green-600'
    };
    return colors[color] || 'bg-gray-600';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-fight-gradient">Support Center</h1>
          <p className="text-gray-400 mt-1">Manage customer support tickets and staff</p>
        </div>
        <Link
          to="/support-tickets"
          className="bg-fight-red hover:bg-fight-red-dark text-white px-6 py-2 rounded-lg flex items-center transition-colors"
        >
          <MessageSquare className="mr-2 h-4 w-4" />
          View All Tickets
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-black border border-fight-red/20 rounded-lg p-6 hover:border-fight-red/50 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className={`p-3 rounded-lg ${getColorClasses(stat.color)}`}>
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

      {/* Performance Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Response Time */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-black border border-fight-red/20 rounded-lg p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
            <Clock className="mr-2 h-5 w-5 text-fight-red" />
            Performance Metrics
          </h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Average Response Time</span>
              <span className="text-fight-red font-semibold">
                {stats?.avg_response_time_hours ? 
                  `${stats.avg_response_time_hours.toFixed(1)} hours` : 
                  'N/A'
                }
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Urgent Open Tickets</span>
              <span className="text-fight-red-light font-semibold">
                {stats?.urgent_open_tickets || 0}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-400">New Tickets (7d)</span>
              <span className="text-white font-semibold">
                {stats?.tickets_last_7_days || 0}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Resolution Rate (7d)</span>
              <span className="text-green-400 font-semibold">
                {stats?.tickets_last_7_days ? 
                  `${Math.round((stats.resolved_last_7_days / stats.tickets_last_7_days) * 100)}%` : 
                  '0%'
                }
              </span>
            </div>
          </div>
        </motion.div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-black border border-fight-red/20 rounded-lg p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
            <LifeBuoy className="mr-2 h-5 w-5 text-fight-red" />
            Quick Actions
          </h3>
          <div className="space-y-3">
            <Link
              to="/support-tickets"
              className="w-full flex items-center justify-between p-3 bg-fight-gray-800 hover:bg-fight-gray-700 rounded-lg text-white transition-colors"
            >
              <div className="flex items-center">
                <Search className="mr-3 h-4 w-4 text-fight-red" />
                <span>View All Tickets</span>
              </div>
            </Link>
            <button className="w-full flex items-center justify-between p-3 bg-fight-gray-800 hover:bg-fight-gray-700 rounded-lg text-white transition-colors">
              <div className="flex items-center">
                <Plus className="mr-3 h-4 w-4 text-fight-red" />
                <span>Create New Ticket</span>
              </div>
            </button>
            <button className="w-full flex items-center justify-between p-3 bg-fight-gray-800 hover:bg-fight-gray-700 rounded-lg text-white transition-colors">
              <div className="flex items-center">
                <Users className="mr-3 h-4 w-4 text-fight-red" />
                <span>Manage Staff</span>
              </div>
            </button>
            <button className="w-full flex items-center justify-between p-3 bg-fight-gray-800 hover:bg-fight-gray-700 rounded-lg text-white transition-colors">
              <div className="flex items-center">
                <TrendingUp className="mr-3 h-4 w-4 text-fight-red" />
                <span>View Reports</span>
              </div>
            </button>
          </div>
        </motion.div>
      </div>

      {/* Status Distribution */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-black border border-fight-red/20 rounded-lg p-6"
      >
        <h3 className="text-lg font-semibold text-white mb-4">Ticket Status Distribution</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-fight-red">{stats?.open_tickets || 0}</div>
            <div className="text-sm text-gray-400">Open</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-yellow-500">{stats?.in_progress_tickets || 0}</div>
            <div className="text-sm text-gray-400">In Progress</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-500">{stats?.waiting_customer_tickets || 0}</div>
            <div className="text-sm text-gray-400">Waiting Customer</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-500">{stats?.resolved_tickets || 0}</div>
            <div className="text-sm text-gray-400">Resolved</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-500">{stats?.closed_tickets || 0}</div>
            <div className="text-sm text-gray-400">Closed</div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Support;