import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, CheckCircle, Clock, FileText, TrendingUp, RefreshCw, AlertCircle, Shield } from 'lucide-react';
import toast from 'react-hot-toast';
import { memberService } from '../lib/memberService';

interface SafetyAlert {
  type: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  message: string;
  [key: string]: any;
}

interface SafetySummary {
  monitoring_date: string;
  total_alerts: number;
  alert_breakdown: {
    high_severity: number;
    medium_severity: number;
    low_severity: number;
  };
  alert_types: {
    missing_invoices: number;
    overdue_pre_generated: number;
    upcoming_due: number;
    orphaned_invoices: number;
  };
  system_status: 'HEALTHY' | 'WARNING' | 'CRITICAL';
}

interface Recommendation {
  priority: string;
  action: string;
  details: string;
}

const InvoiceSafetyDashboard: React.FC = () => {
  const [safetyReport, setSafetyReport] = useState<{
    summary: SafetySummary;
    alerts: SafetyAlert[];
    recommendations: Recommendation[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchSafetyReport();
  }, []);

  const fetchSafetyReport = async () => {
    try {
      setLoading(true);
      const report = await memberService.getSafetyMonitoringReport();
      setSafetyReport(report);
    } catch (error: any) {
      console.error('Error fetching safety report:', error);
      toast.error(error.message || 'Failed to fetch safety report');
    } finally {
      setLoading(false);
    }
  };

  const triggerManualCheck = async () => {
    try {
      setRefreshing(true);
      await memberService.getSafetyMonitoringReport();
      await fetchSafetyReport();
      toast.success('Safety monitoring check completed');
    } catch (error: any) {
      console.error('Error triggering safety check:', error);
      toast.error(error.message || 'Failed to run safety check');
    } finally {
      setRefreshing(false);
    }
  };

  const triggerInvoiceScheduler = async () => {
    try {
      const result = await memberService.triggerInvoiceScheduler();
      const message = typeof result === 'object' && result && 'message' in result ? (result as any).message : 'Completed';
      toast.success(`Invoice scheduler completed: ${message}`);
      // Refresh safety report after running scheduler
      fetchSafetyReport();
    } catch (error: any) {
      console.error('Error triggering invoice scheduler:', error);
      toast.error(error.message || 'Failed to run invoice scheduler');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'HEALTHY':
        return 'text-green-400 bg-green-900/20';
      case 'WARNING':
        return 'text-yellow-400 bg-yellow-900/20';
      case 'CRITICAL':
        return 'text-red-400 bg-red-900/20';
      default:
        return 'text-gray-400 bg-gray-900/20';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'HIGH':
        return 'text-red-400 bg-red-900/20';
      case 'MEDIUM':
        return 'text-yellow-400 bg-yellow-900/20';
      case 'LOW':
        return 'text-blue-400 bg-blue-900/20';
      default:
        return 'text-gray-400 bg-gray-900/20';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'HIGH':
        return <AlertTriangle className="w-4 h-4" />;
      case 'MEDIUM':
        return <AlertCircle className="w-4 h-4" />;
      case 'LOW':
        return <Clock className="w-4 h-4" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-fight-red"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white mb-2">Invoice Safety Dashboard</h1>
          <p className="text-gray-400">Monitor invoice system health and resolve issues</p>
        </div>
        <div className="flex items-center gap-3">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={triggerInvoiceScheduler}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <TrendingUp className="w-4 h-4" />
            Run Scheduler
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={triggerManualCheck}
            disabled={refreshing}
            className="flex items-center gap-2 bg-fight-red text-white px-4 py-2 rounded-lg hover:bg-fight-red/90 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Checking...' : 'Manual Check'}
          </motion.button>
        </div>
      </div>

      {safetyReport && (
        <>
          {/* System Status Overview */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gray-900 border border-gray-800 rounded-lg p-6"
            >
              <div className="flex items-center gap-3 mb-2">
                <Shield className="w-5 h-5 text-fight-red" />
                <span className="text-gray-300 font-medium">System Status</span>
              </div>
              <div className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(safetyReport.summary.system_status)}`}>
                {safetyReport.summary.system_status}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-gray-900 border border-gray-800 rounded-lg p-6"
            >
              <div className="flex items-center gap-3 mb-2">
                <AlertTriangle className="w-5 h-5 text-fight-red" />
                <span className="text-gray-300 font-medium">Total Alerts</span>
              </div>
              <div className="text-2xl font-bold text-white">
                {safetyReport.summary.total_alerts}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-gray-900 border border-gray-800 rounded-lg p-6"
            >
              <div className="flex items-center gap-3 mb-2">
                <AlertCircle className="w-5 h-5 text-fight-red" />
                <span className="text-gray-300 font-medium">High Severity</span>
              </div>
              <div className="text-2xl font-bold text-red-400">
                {safetyReport.summary.alert_breakdown.high_severity}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-gray-900 border border-gray-800 rounded-lg p-6"
            >
              <div className="flex items-center gap-3 mb-2">
                <Clock className="w-5 h-5 text-fight-red" />
                <span className="text-gray-300 font-medium">Last Check</span>
              </div>
              <div className="text-sm font-medium text-white">
                {safetyReport.summary.monitoring_date}
              </div>
            </motion.div>
          </div>

          {/* Alert Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-gray-900 border border-gray-800 rounded-lg p-6"
            >
              <h3 className="text-lg font-bold text-white mb-4">Alert Types</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-300">Missing Invoices</span>
                  <span className="text-white font-medium">{safetyReport.summary.alert_types.missing_invoices}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-300">Overdue Pre-Generated</span>
                  <span className="text-white font-medium">{safetyReport.summary.alert_types.overdue_pre_generated}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-300">Upcoming Due</span>
                  <span className="text-white font-medium">{safetyReport.summary.alert_types.upcoming_due}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-300">Orphaned Invoices</span>
                  <span className="text-white font-medium">{safetyReport.summary.alert_types.orphaned_invoices}</span>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="bg-gray-900 border border-gray-800 rounded-lg p-6"
            >
              <h3 className="text-lg font-bold text-white mb-4">Severity Breakdown</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-red-400">High Severity</span>
                  <span className="text-white font-medium">{safetyReport.summary.alert_breakdown.high_severity}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-yellow-400">Medium Severity</span>
                  <span className="text-white font-medium">{safetyReport.summary.alert_breakdown.medium_severity}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-blue-400">Low Severity</span>
                  <span className="text-white font-medium">{safetyReport.summary.alert_breakdown.low_severity}</span>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Recommendations */}
          {safetyReport.recommendations && safetyReport.recommendations.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="bg-gray-900 border border-gray-800 rounded-lg p-6"
            >
              <h3 className="text-lg font-bold text-white mb-4">Recommendations</h3>
              <div className="space-y-4">
                {safetyReport.recommendations.map((rec, index) => (
                  <div key={index} className="bg-gray-800 p-4 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        rec.priority === 'URGENT' ? 'bg-red-900/50 text-red-400' :
                        rec.priority === 'HIGH' ? 'bg-yellow-900/50 text-yellow-400' :
                        'bg-blue-900/50 text-blue-400'
                      }`}>
                        {rec.priority}
                      </span>
                    </div>
                    <h4 className="text-white font-medium mb-1">{rec.action}</h4>
                    <p className="text-gray-400 text-sm">{rec.details}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Active Alerts */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="bg-gray-900 border border-gray-800 rounded-lg p-6"
          >
            <h3 className="text-lg font-bold text-white mb-4">Active Alerts</h3>
            {safetyReport.alerts.length === 0 ? (
              <div className="flex items-center gap-3 text-green-400">
                <CheckCircle className="w-5 h-5" />
                <span>No active alerts - System is healthy</span>
              </div>
            ) : (
              <div className="space-y-3">
                {safetyReport.alerts.map((alert, index) => (
                  <div key={index} className="bg-gray-800 p-4 rounded-lg">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`p-1 rounded ${getSeverityColor(alert.severity)}`}>
                          {getSeverityIcon(alert.severity)}
                        </div>
                        <div>
                          <h4 className="text-white font-medium">{alert.type.replace(/_/g, ' ')}</h4>
                          <p className="text-gray-400 text-sm">{alert.message}</p>
                        </div>
                      </div>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getSeverityColor(alert.severity)}`}>
                        {alert.severity}
                      </span>
                    </div>
                    {alert.invoice_number && (
                      <div className="mt-2 text-xs text-gray-500">
                        Invoice: {alert.invoice_number}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </>
      )}
    </div>
  );
};

export default InvoiceSafetyDashboard;