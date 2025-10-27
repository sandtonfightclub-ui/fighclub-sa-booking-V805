import React, { useState, useEffect, useRef, ReactNode } from 'react';
import { supabase } from '../supabase';

interface MonitoringLog {
  id: string;
  log_type: string;
  severity: string;
  metric_name: string;
  metric_value: number;
  description: string;
  resolved: boolean;
  created_at: string;
}

interface Alert {
  id: string;
  alert_type: string;
  severity: string;
  title: string;
  message: string;
  status: string;
  created_at: string;
}

interface FinancialMetric {
  id: string;
  metric_type: string;
  period_start: string;
  period_end: string;
  metric_data: any;
  insights: string;
  recommendations: string;
  created_at: string;
}

interface Decision {
  id: string;
  decision_type: string;
  trigger_event: string;
  decision_logic: string;
  action_taken: string;
  outcome: string;
  created_at: string;
  executed_at: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const AIManagementDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'website' | 'financial' | 'decisions' | 'alerts' | 'settings' | 'chat'>('overview');
  const [logs, setLogs] = useState<MonitoringLog[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [financialMetrics, setFinancialMetrics] = useState<FinancialMetric[]>([]);
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [loading, setLoading] = useState(true);
  const [runningAnalysis, setRunningAnalysis] = useState(false);
  
  // Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [conversationId] = useState(() => crypto.randomUUID());
  const chatEndRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Auto-scroll chat to bottom when new messages arrive
  useEffect(() => {
    if (activeTab === 'chat' && chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, activeTab]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // Fetch recent monitoring logs
      const { data: logsData } = await supabase
        .from('ai_monitoring_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      // Fetch recent alerts
      const { data: alertsData } = await supabase
        .from('ai_alerts')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);

      // Fetch recent financial metrics
      const { data: metricsData } = await supabase
        .from('ai_financial_metrics')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);

      // Fetch recent decisions
      const { data: decisionsData } = await supabase
        .from('ai_decisions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);

      setLogs(logsData || []);
      setAlerts(alertsData || []);
      setFinancialMetrics(metricsData || []);
      setDecisions(decisionsData || []);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const runFinancialAnalysis = async () => {
    setRunningAnalysis(true);
    try {
      const { data, error } = await supabase.functions.invoke('ai-financial-analyzer', {
        body: { action: 'analyze', period_days: 30 }
      });

      if (error) throw error;
      
      alert('Financial analysis completed successfully!');
      fetchDashboardData();
    } catch (error) {
      console.error('Financial analysis error:', error);
      alert('Failed to run financial analysis');
    } finally {
      setRunningAnalysis(false);
    }
  };

  const acknowledgeAlert = async (alertId: string) => {
    try {
      await supabase
        .from('ai_alerts')
        .update({ status: 'acknowledged', acknowledged_at: new Date().toISOString() })
        .eq('id', alertId);
      
      fetchDashboardData();
    } catch (error) {
      console.error('Error acknowledging alert:', error);
    }
  };

  const resolveAlert = async (alertId: string) => {
    try {
      await supabase
        .from('ai_alerts')
        .update({ status: 'resolved', resolved_at: new Date().toISOString() })
        .eq('id', alertId);
      
      fetchDashboardData();
    } catch (error) {
      console.error('Error resolving alert:', error);
    }
  };

  const sendChatMessage = async () => {
    if (!chatInput.trim() || isSending) return;

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: chatInput,
      timestamp: new Date()
    };

    setChatMessages(prev => [...prev, userMessage]);
    setChatInput('');
    setIsSending(true);

    try {
      const { data: userData } = await supabase.auth.getUser();
      
      const { data, error } = await supabase.functions.invoke('ai-chat-interaction', {
        body: {
          message: userMessage.content,
          conversationId: conversationId,
          userId: userData?.user?.id,
          userEmail: userData?.user?.email
        }
      });

      if (error) throw error;

      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: data.response,
        timestamp: new Date()
      };

      setChatMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Chat error:', error);
      const errorMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again or contact support if the issue persists.',
        timestamp: new Date()
      };
      setChatMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsSending(false);
      chatInputRef.current?.focus();
    }
  };

  const clearChatHistory = () => {
    if (confirm('Are you sure you want to clear the chat history? This cannot be undone.')) {
      setChatMessages([]);
    }
  };

  const handleQuickQuestion = (question: string) => {
    setChatInput(question);
    chatInputRef.current?.focus();
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'high':
      case 'warning':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      default:
        return 'bg-blue-100 text-blue-800 border-blue-300';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'resolved':
        return 'bg-green-100 text-green-800';
      case 'acknowledged':
        return 'bg-blue-100 text-blue-800';
      case 'escalated':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="text-gray-400">Loading AI Management Dashboard...</div>
      </div>
    );
  }

  const criticalAlerts = alerts.filter(a => a.severity === 'critical' && a.status === 'pending').length;
  const pendingAlerts = alerts.filter(a => a.status === 'pending').length;
  const unresolvedLogs = logs.filter(l => !l.resolved).length;
  const latestMetric = financialMetrics[0];

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-white">AI Management System</h1>
          <p className="text-gray-400 mt-1">Intelligent automation and monitoring for Fight Club SA</p>
        </div>
        <button
          onClick={runFinancialAnalysis}
          disabled={runningAnalysis}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {runningAnalysis ? 'Analyzing...' : 'Run Financial Analysis'}
        </button>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gray-800 p-6 rounded-lg border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Critical Alerts</p>
              <p className="text-3xl font-bold text-red-400 mt-2">{criticalAlerts}</p>
            </div>
            <div className="p-3 bg-red-900 bg-opacity-20 rounded-lg">
              <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-gray-800 p-6 rounded-lg border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Pending Alerts</p>
              <p className="text-3xl font-bold text-orange-400 mt-2">{pendingAlerts}</p>
            </div>
            <div className="p-3 bg-orange-900 bg-opacity-20 rounded-lg">
              <svg className="w-8 h-8 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-gray-800 p-6 rounded-lg border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Unresolved Issues</p>
              <p className="text-3xl font-bold text-yellow-400 mt-2">{unresolvedLogs}</p>
            </div>
            <div className="p-3 bg-yellow-900 bg-opacity-20 rounded-lg">
              <svg className="w-8 h-8 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-gray-800 p-6 rounded-lg border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">AI Decisions (24h)</p>
              <p className="text-3xl font-bold text-green-400 mt-2">
                {decisions.filter(d => {
                  const created = new Date(d.created_at);
                  const dayAgo = new Date();
                  dayAgo.setDate(dayAgo.getDate() - 1);
                  return created > dayAgo;
                }).length}
              </p>
            </div>
            <div className="p-3 bg-green-900 bg-opacity-20 rounded-lg">
              <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-gray-800 rounded-lg border border-gray-700">
        <div className="flex border-b border-gray-700">
          {(['overview', 'website', 'financial', 'decisions', 'alerts', 'chat', 'settings'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-6 py-3 text-sm font-medium capitalize ${
                activeTab === tab
                  ? 'text-blue-400 border-b-2 border-blue-400'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              {tab === 'chat' ? 'AI Chat' : tab}
            </button>
          ))}
        </div>

        <div className="p-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-semibold text-white mb-4">System Overview</h3>
                <p className="text-gray-400">
                  The AI Management System is actively monitoring website performance, financial analytics, and automating business processes.
                </p>
              </div>

              {latestMetric && (
                <div className="bg-gray-900 p-6 rounded-lg border border-gray-700">
                  <h4 className="text-lg font-semibold text-white mb-2">Latest Financial Analysis</h4>
                  <p className="text-sm text-gray-400 mb-4">
                    Period: {new Date(latestMetric.period_start).toLocaleDateString()} - {new Date(latestMetric.period_end).toLocaleDateString()}
                  </p>
                  <div className="space-y-2">
                    <p className="text-gray-300"><strong>Insights:</strong> {latestMetric.insights}</p>
                    <p className="text-gray-300"><strong>Recommendations:</strong> {latestMetric.recommendations}</p>
                  </div>
                </div>
              )}

              <div>
                <h4 className="text-lg font-semibold text-white mb-4">Recent Activity</h4>
                <div className="space-y-2">
                  {decisions.slice(0, 5).map((decision) => (
                    <div key={decision.id} className="bg-gray-900 p-4 rounded-lg border border-gray-700">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <p className="text-sm font-medium text-white capitalize">{decision.decision_type.replace(/_/g, ' ')}</p>
                          <p className="text-xs text-gray-400 mt-1">{decision.action_taken}</p>
                        </div>
                        <span className="text-xs text-gray-500">
                          {new Date(decision.created_at).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Website Health Tab */}
          {activeTab === 'website' && (
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-white mb-4">Website Health Monitor</h3>
              {logs.filter(l => l.log_type === 'performance' || l.log_type === 'error').slice(0, 20).map((log) => (
                <div key={log.id} className={`p-4 rounded-lg border ${getSeverityColor(log.severity)}`}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold capitalize">{log.log_type}</span>
                        <span className="text-xs px-2 py-1 rounded bg-white bg-opacity-50">{log.severity}</span>
                      </div>
                      <p className="text-sm mt-2">{log.metric_name}: {log.metric_value}{log.metric_name.includes('time') ? 'ms' : ''}</p>
                      {log.description && <p className="text-xs mt-1">{log.description}</p>}
                    </div>
                    <span className="text-xs opacity-75">
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Financial Analytics Tab */}
          {activeTab === 'financial' && (
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-white mb-4">Financial Analytics</h3>
              {financialMetrics.map((metric) => (
                <div key={metric.id} className="bg-gray-900 p-6 rounded-lg border border-gray-700">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h4 className="text-lg font-semibold text-white capitalize">{metric.metric_type.replace(/_/g, ' ')}</h4>
                      <p className="text-sm text-gray-400">
                        {new Date(metric.period_start).toLocaleDateString()} - {new Date(metric.period_end).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="text-xs text-gray-500">
                      {new Date(metric.created_at).toLocaleString()}
                    </span>
                  </div>
                  
                  {metric.metric_data && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                      {Object.entries(metric.metric_data).map(([key, value]) => (
                        <div key={key} className="bg-gray-800 p-3 rounded">
                          <p className="text-xs text-gray-400 capitalize">{key.replace(/_/g, ' ')}</p>
                          <p className="text-lg font-semibold text-white mt-1">
                            {(value as ReactNode)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="bg-blue-900 bg-opacity-20 p-3 rounded border border-blue-700">
                      <p className="text-xs text-blue-300 font-semibold mb-1">Insights</p>
                      <p className="text-sm text-gray-300">{metric.insights}</p>
                    </div>
                    <div className="bg-green-900 bg-opacity-20 p-3 rounded border border-green-700">
                      <p className="text-xs text-green-300 font-semibold mb-1">Recommendations</p>
                      <p className="text-sm text-gray-300">{metric.recommendations}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Decisions Tab */}
          {activeTab === 'decisions' && (
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-white mb-4">AI Decisions Log</h3>
              {decisions.map((decision) => (
                <div key={decision.id} className="bg-gray-900 p-4 rounded-lg border border-gray-700">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="text-md font-semibold text-white capitalize">{decision.decision_type.replace(/_/g, ' ')}</h4>
                    <span className="text-xs text-gray-500">
                      {new Date(decision.created_at).toLocaleString()}
                    </span>
                  </div>
                  <div className="space-y-1 text-sm">
                    <p className="text-gray-400"><strong>Trigger:</strong> {decision.trigger_event}</p>
                    <p className="text-gray-400"><strong>Logic:</strong> {decision.decision_logic}</p>
                    <p className="text-gray-400"><strong>Action:</strong> {decision.action_taken}</p>
                    <p className="text-green-400"><strong>Outcome:</strong> {decision.outcome}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Alerts Tab */}
          {activeTab === 'alerts' && (
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-white mb-4">Alerts & Notifications</h3>
              {alerts.map((alert) => (
                <div key={alert.id} className={`p-4 rounded-lg border ${getSeverityColor(alert.severity)}`}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="text-md font-semibold">{alert.title}</h4>
                        <span className={`text-xs px-2 py-1 rounded ${getStatusColor(alert.status)}`}>
                          {alert.status}
                        </span>
                      </div>
                      <p className="text-sm mb-2">{alert.message}</p>
                      <p className="text-xs opacity-75">
                        {new Date(alert.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  
                  {alert.status === 'pending' && (
                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={() => acknowledgeAlert(alert.id)}
                        className="text-xs px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
                      >
                        Acknowledge
                      </button>
                      <button
                        onClick={() => resolveAlert(alert.id)}
                        className="text-xs px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700"
                      >
                        Resolve
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* AI Chat Tab */}
          {activeTab === 'chat' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h3 className="text-xl font-semibold text-white">AI Chat Assistant</h3>
                  <p className="text-sm text-gray-400 mt-1">Ask questions about website performance, financial data, or business operations</p>
                </div>
                {chatMessages.length > 0 && (
                  <button
                    onClick={clearChatHistory}
                    className="text-xs px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700"
                  >
                    Clear History
                  </button>
                )}
              </div>

              {/* Quick Questions */}
              {chatMessages.length === 0 && (
                <div className="mb-4">
                  <p className="text-sm text-gray-400 mb-2">Quick questions:</p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      "What's the current website performance?",
                      "How are payment collections doing this month?",
                      "Which members are at risk of churning?",
                      "What optimizations should I focus on?",
                      "Show me the financial trends"
                    ].map((question) => (
                      <button
                        key={question}
                        onClick={() => handleQuickQuestion(question)}
                        className="text-xs px-3 py-2 bg-gray-700 text-gray-300 rounded hover:bg-gray-600 border border-gray-600"
                      >
                        {question}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Chat Messages */}
              <div className="bg-gray-900 rounded-lg border border-gray-700 h-96 overflow-y-auto p-4 space-y-4">
                {chatMessages.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-gray-500">
                    <div className="text-center">
                      <svg className="w-16 h-16 mx-auto mb-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                      </svg>
                      <p>Start a conversation with the AI assistant</p>
                      <p className="text-sm mt-2">Ask about performance metrics, financial insights, or business operations</p>
                    </div>
                  </div>
                ) : (
                  <>
                    {chatMessages.map((msg) => (
                      <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[80%] rounded-lg p-3 ${
                          msg.role === 'user' 
                            ? 'bg-blue-600 text-white' 
                            : 'bg-gray-800 text-gray-200 border border-gray-700'
                        }`}>
                          <div className="flex items-start gap-2">
                            {msg.role === 'assistant' && (
                              <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                              </svg>
                            )}
                            <div className="flex-1">
                              <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                              <p className={`text-xs mt-1 ${msg.role === 'user' ? 'text-blue-200' : 'text-gray-500'}`}>
                                {msg.timestamp.toLocaleTimeString()}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                    {isSending && (
                      <div className="flex justify-start">
                        <div className="bg-gray-800 text-gray-200 border border-gray-700 rounded-lg p-3">
                          <div className="flex items-center gap-2">
                            <div className="flex gap-1">
                              <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                              <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                              <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                            </div>
                            <span className="text-sm text-gray-400">AI is thinking...</span>
                          </div>
                        </div>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </>
                )}
              </div>

              {/* Chat Input */}
              <div className="flex gap-2">
                <input
                  ref={chatInputRef}
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && sendChatMessage()}
                  placeholder="Ask me anything about your business..."
                  disabled={isSending}
                  className="flex-1 px-4 py-3 bg-gray-900 text-white border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                />
                <button
                  onClick={sendChatMessage}
                  disabled={isSending || !chatInput.trim()}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                  Send
                </button>
              </div>

              {/* Chat Info */}
              <div className="bg-blue-900 bg-opacity-20 p-3 rounded-lg border border-blue-700">
                <p className="text-xs text-blue-300">
                  The AI assistant has access to real-time website metrics, financial data, and system alerts to provide accurate, data-driven insights.
                </p>
              </div>
            </div>
          )}

          {/* Settings Tab */}
          {activeTab === 'settings' && (
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-white mb-4">AI System Settings</h3>
              <div className="bg-gray-900 p-6 rounded-lg border border-gray-700">
                <p className="text-gray-400">
                  AI system settings can be configured to control automation thresholds, notification preferences, and performance parameters.
                </p>
                <p className="text-sm text-gray-500 mt-4">
                  Contact your system administrator to modify AI settings.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AIManagementDashboard;
