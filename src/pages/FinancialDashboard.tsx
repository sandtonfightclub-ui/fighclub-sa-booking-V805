// @ts-nocheck
import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

const FinancialDashboard: React.FC = () => {
  const { user } = useAuth();
  const [locations, setLocations] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`);
  const [financialData, setFinancialData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    checkAdminStatus();
    fetchLocations();
  }, []);

  useEffect(() => {
    if (isAdmin) {
      fetchFinancialData();
    }
  }, [selectedLocation, selectedMonth, isAdmin]);

  const checkAdminStatus = async () => {
    try {
      // For now, allow all authenticated staff users to access
      // TODO: Implement proper role-based access control
      setIsAdmin(true);
    } catch (error) {
      console.error('Error checking admin status:', error);
      setIsAdmin(false);
    }
  };

  const fetchLocations = async () => {
    const { data } = await supabase.from('locations').select('*').order('name');
    setLocations(data || []);
  };

  const fetchFinancialData = async () => {
    setLoading(true);
    try {
      const [year, month] = selectedMonth.split('-').map(Number);
      const { data, error } = await supabase.functions.invoke('dashboard-financial-overview', {
        body: {
          location_id: selectedLocation || null,
          month,
          year,
        },
      });

      if (error) {
        console.error('Error fetching financial data:', error);
        return;
      }

      // Handle wrapped response from edge function
      setFinancialData(data?.data || data);
    } catch (error) {
      console.error('Error fetching financial data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return `R ${amount.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const renderTrendIndicator = (change: number, changePercent: number, isInverted: boolean = false) => {
    const isPositive = isInverted ? change < 0 : change > 0;
    const color = isPositive ? 'text-green-500' : 'text-red-500';
    const arrow = change > 0 ? '↑' : '↓';
    
    return (
      <span className={`${color} font-semibold`}>
        {arrow} {Math.abs(change)} ({Math.abs(changePercent)}%)
      </span>
    );
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#0F1419] flex items-center justify-center p-6">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Access Denied</h2>
          <p className="text-gray-400">Only admins and head office users can access the Financial Dashboard.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0F1419] p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Financial Dashboard</h1>
          <p className="text-gray-400">Comprehensive financial analytics and trends</p>
        </div>

        {/* Global Filters */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          {/* Location Filter */}
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-400 mb-2">Location</label>
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="w-72 h-12 px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
            >
              <option value="">All Locations</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}
                </option>
              ))}
            </select>
          </div>

          {/* Month Filter */}
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-400 mb-2">Month/Year</label>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-72 h-12 px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
          </div>
        ) : financialData ? (
          <div className="space-y-8">
            {/* SECTION A: TOTAL INCOME */}
            <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-8 shadow-xl border border-gray-700">
              <h2 className="text-2xl font-bold text-white mb-6">Total Income</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div>
                  <p className="text-sm text-gray-400 uppercase mb-2">Total Income</p>
                  <p className="text-4xl font-extrabold text-white">{formatCurrency(financialData.income.total)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-400 uppercase mb-2">Paid</p>
                  <p className="text-4xl font-extrabold text-green-500">{formatCurrency(financialData.income.paid)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-400 uppercase mb-2">Unpaid</p>
                  <p className="text-4xl font-extrabold text-red-500">{formatCurrency(financialData.income.unpaid)}</p>
                </div>
              </div>
            </div>

            {/* SECTION B: CANCELLATIONS */}
            <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-8 shadow-xl border border-gray-700">
              <h2 className="text-2xl font-bold text-white mb-6">Cancellations</h2>
              
              {/* Current Month */}
              <div className="mb-6 pb-6 border-b border-gray-700">
                <h3 className="text-lg font-semibold text-gray-300 mb-4">Current Month</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <p className="text-sm text-gray-400 uppercase mb-2">Members</p>
                    <p className="text-5xl font-extrabold text-white">{financialData.cancellations.currentMonth.count}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400 uppercase mb-2">Total Value</p>
                    <p className="text-5xl font-extrabold text-red-500">{formatCurrency(financialData.cancellations.currentMonth.amount)}</p>
                  </div>
                </div>
              </div>

              {/* vs Previous Month */}
              <div className="mb-6 pb-6 border-b border-gray-700">
                <h3 className="text-lg font-semibold text-gray-300 mb-4">vs Previous Month</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <p className="text-sm text-gray-400 uppercase mb-2">Member Change</p>
                    <p className="text-3xl font-bold">
                      {renderTrendIndicator(financialData.cancellations.prevMonth.countChange, financialData.cancellations.prevMonth.countChangePercent, true)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400 uppercase mb-2">Value Change</p>
                    <p className="text-3xl font-bold">
                      {renderTrendIndicator(financialData.cancellations.prevMonth.amountChange, financialData.cancellations.prevMonth.amountChangePercent, true)}
                    </p>
                  </div>
                </div>
              </div>

              {/* vs Previous Year Same Month */}
              <div>
                <h3 className="text-lg font-semibold text-gray-300 mb-4">vs Previous Year Same Month</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <p className="text-sm text-gray-400 uppercase mb-2">Member Change</p>
                    <p className="text-3xl font-bold">
                      {renderTrendIndicator(financialData.cancellations.prevYearSameMonth.countChange, financialData.cancellations.prevYearSameMonth.countChangePercent, true)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400 uppercase mb-2">Value Change</p>
                    <p className="text-3xl font-bold">
                      {renderTrendIndicator(financialData.cancellations.prevYearSameMonth.amountChange, financialData.cancellations.prevYearSameMonth.amountChangePercent, true)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION C: NEW SIGNUPS */}
            <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-8 shadow-xl border border-gray-700">
              <h2 className="text-2xl font-bold text-white mb-6">New Signups</h2>
              
              {/* Current Month */}
              <div className="mb-6 pb-6 border-b border-gray-700">
                <h3 className="text-lg font-semibold text-gray-300 mb-4">Current Month</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <p className="text-sm text-gray-400 uppercase mb-2">Members</p>
                    <p className="text-5xl font-extrabold text-white">{financialData.signups.currentMonth.count}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400 uppercase mb-2">Total Value</p>
                    <p className="text-5xl font-extrabold text-green-500">{formatCurrency(financialData.signups.currentMonth.amount)}</p>
                  </div>
                </div>
              </div>

              {/* vs Previous Month */}
              <div className="mb-6 pb-6 border-b border-gray-700">
                <h3 className="text-lg font-semibold text-gray-300 mb-4">vs Previous Month</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <p className="text-sm text-gray-400 uppercase mb-2">Member Change</p>
                    <p className="text-3xl font-bold">
                      {renderTrendIndicator(financialData.signups.prevMonth.countChange, financialData.signups.prevMonth.countChangePercent)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400 uppercase mb-2">Value Change</p>
                    <p className="text-3xl font-bold">
                      {renderTrendIndicator(financialData.signups.prevMonth.amountChange, financialData.signups.prevMonth.amountChangePercent)}
                    </p>
                  </div>
                </div>
              </div>

              {/* vs Previous Year Same Month */}
              <div>
                <h3 className="text-lg font-semibold text-gray-300 mb-4">vs Previous Year Same Month</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <p className="text-sm text-gray-400 uppercase mb-2">Member Change</p>
                    <p className="text-3xl font-bold">
                      {renderTrendIndicator(financialData.signups.prevYearSameMonth.countChange, financialData.signups.prevYearSameMonth.countChangePercent)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400 uppercase mb-2">Value Change</p>
                    <p className="text-3xl font-bold">
                      {renderTrendIndicator(financialData.signups.prevYearSameMonth.amountChange, financialData.signups.prevYearSameMonth.amountChangePercent)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION D: HANDOVERS */}
            <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-8 shadow-xl border border-gray-700">
              <h2 className="text-2xl font-bold text-white mb-6">Handovers to Collections</h2>
              
              {/* Current Month */}
              <div className="mb-6 pb-6 border-b border-gray-700">
                <h3 className="text-lg font-semibold text-gray-300 mb-4">Current Month</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <p className="text-sm text-gray-400 uppercase mb-2">Members</p>
                    <p className="text-5xl font-extrabold text-white">{financialData.handovers.currentMonth.count}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400 uppercase mb-2">Total Debt</p>
                    <p className="text-5xl font-extrabold text-red-500">{formatCurrency(financialData.handovers.currentMonth.amount)}</p>
                  </div>
                </div>
              </div>

              {/* vs Previous Month */}
              <div className="mb-6 pb-6 border-b border-gray-700">
                <h3 className="text-lg font-semibold text-gray-300 mb-4">vs Previous Month</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <p className="text-sm text-gray-400 uppercase mb-2">Member Change</p>
                    <p className="text-3xl font-bold">
                      {renderTrendIndicator(financialData.handovers.prevMonth.countChange, financialData.handovers.prevMonth.countChangePercent, true)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400 uppercase mb-2">Debt Change</p>
                    <p className="text-3xl font-bold">
                      {renderTrendIndicator(financialData.handovers.prevMonth.amountChange, financialData.handovers.prevMonth.amountChangePercent, true)}
                    </p>
                  </div>
                </div>
              </div>

              {/* vs Previous Year Same Month */}
              <div>
                <h3 className="text-lg font-semibold text-gray-300 mb-4">vs Previous Year Same Month</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <p className="text-sm text-gray-400 uppercase mb-2">Member Change</p>
                    <p className="text-3xl font-bold">
                      {renderTrendIndicator(financialData.handovers.prevYearSameMonth.countChange, financialData.handovers.prevYearSameMonth.countChangePercent, true)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400 uppercase mb-2">Debt Change</p>
                    <p className="text-3xl font-bold">
                      {renderTrendIndicator(financialData.handovers.prevYearSameMonth.amountChange, financialData.handovers.prevYearSameMonth.amountChangePercent, true)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-400">No financial data available</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default FinancialDashboard;
