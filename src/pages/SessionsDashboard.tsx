// @ts-nocheck
import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

const SessionsDashboard: React.FC = () => {
  const [locations, setLocations] = useState([]);
  const [allTrainers, setAllTrainers] = useState([]);
  const [filteredTrainers, setFilteredTrainers] = useState([]);
  
  // Section A: Sessions by Type filters
  const [selectedLocationA, setSelectedLocationA] = useState('');
  const [selectedMonthA, setSelectedMonthA] = useState(`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`);
  
  // Section B: Sessions by Trainer filters
  const [selectedLocationB, setSelectedLocationB] = useState('');
  const [selectedTrainer, setSelectedTrainer] = useState('');
  const [selectedMonthB, setSelectedMonthB] = useState(`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`);
  
  const [sessionsByType, setSessionsByType] = useState([]);
  const [sessionsByTrainer, setSessionsByTrainer] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchLocations();
    fetchTrainers();
  }, []);

  useEffect(() => {
    // Filter trainers based on selected location
    if (selectedLocationB) {
      const filtered = allTrainers.filter(trainer => trainer.branch_id === selectedLocationB);
      setFilteredTrainers(filtered);
    } else {
      setFilteredTrainers(allTrainers);
    }
    // Reset trainer selection when location changes
    setSelectedTrainer('');
  }, [selectedLocationB, allTrainers]);

  useEffect(() => {
    fetchSessionsData();
  }, [selectedLocationA, selectedMonthA]);

  useEffect(() => {
    if (selectedTrainer) {
      fetchTrainerData();
    }
  }, [selectedLocationB, selectedTrainer, selectedMonthB]);

  const fetchLocations = async () => {
    const { data } = await supabase.from('locations').select('*').order('name');
    setLocations(data || []);
  };

  const fetchTrainers = async () => {
    const { data } = await supabase.from('staff_users').select('id, name, surname, branch_id').eq('role', 'trainer').order('name');
    setAllTrainers(data || []);
    setFilteredTrainers(data || []);
  };

  const fetchSessionsData = async () => {
    setLoading(true);
    try {
      const [year, month] = selectedMonthA.split('-').map(Number);
      const { data, error } = await supabase.functions.invoke('dashboard-sessions-analytics', {
        body: {
          location_id: selectedLocationA || null,
          month,
          year,
        },
      });

      if (error) {
        console.error('Error fetching sessions data:', error);
        return;
      }

      setSessionsByType(data.byType || []);
    } catch (error) {
      console.error('Error fetching sessions data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTrainerData = async () => {
    if (!selectedTrainer) return;
    
    setLoading(true);
    try {
      const [year, month] = selectedMonthB.split('-').map(Number);
      const { data, error } = await supabase.functions.invoke('dashboard-sessions-analytics', {
        body: {
          location_id: selectedLocationB || null,
          month,
          year,
          trainer_id: selectedTrainer,
        },
      });

      if (error) {
        console.error('Error fetching trainer data:', error);
        return;
      }

      setSessionsByTrainer(data.byTrainer);
    } catch (error) {
      console.error('Error fetching trainer data:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F1419] p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Sessions Dashboard</h1>
          <p className="text-gray-400">Track session bookings and attendance across all types</p>
        </div>

        {/* PART A: SESSIONS BY TYPE */}
        <div className="mb-12">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-white mb-4">Sessions by Type</h2>
            
            {/* Filters */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              {/* Location Filter */}
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-400 mb-2">Location</label>
                <select
                  value={selectedLocationA}
                  onChange={(e) => setSelectedLocationA(e.target.value)}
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
                <label className="block text-sm font-medium text-gray-400 mb-2">Month</label>
                <input
                  type="month"
                  value={selectedMonthA}
                  onChange={(e) => setSelectedMonthA(e.target.value)}
                  className="w-72 h-12 px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>
            </div>
          </div>

          {/* Session Type Stats Grid */}
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {sessionsByType.map((session, index) => (
                <div
                  key={index}
                  className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 border border-gray-700"
                >
                  <h3 className="text-lg font-bold text-white mb-4">{session.sessionType}</h3>
                  
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs text-gray-400 uppercase mb-1">Total Bookings</p>
                      <p className="text-5xl font-extrabold text-white">{session.totalBookings}</p>
                    </div>
                    
                    <div>
                      <p className="text-xs text-gray-400 uppercase mb-1">Total Attended</p>
                      <p className="text-5xl font-extrabold text-green-500">{session.totalAttended}</p>
                    </div>
                    
                    <div className="pt-3 border-t border-gray-700">
                      <p className="text-xs text-gray-400 uppercase mb-1">Attendance Rate</p>
                      <p className="text-3xl font-bold text-red-600">{session.attendanceRate}%</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* PART B: SESSIONS BY TRAINER */}
        <div className="mt-12">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-white mb-4">Sessions by Trainer</h2>
            
            {/* Filters */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              {/* Location Filter */}
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-400 mb-2">Location</label>
                <select
                  value={selectedLocationB}
                  onChange={(e) => setSelectedLocationB(e.target.value)}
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

              {/* Trainer Filter */}
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-400 mb-2">Trainer</label>
                <select
                  value={selectedTrainer}
                  onChange={(e) => setSelectedTrainer(e.target.value)}
                  className="w-72 h-12 px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
                >
                  <option value="">Select Trainer</option>
                  {filteredTrainers.map((trainer) => (
                    <option key={trainer.id} value={trainer.id}>
                      {trainer.name} {trainer.surname}
                    </option>
                  ))}
                </select>
              </div>

              {/* Month Filter */}
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-400 mb-2">Month</label>
                <input
                  type="month"
                  value={selectedMonthB}
                  onChange={(e) => setSelectedMonthB(e.target.value)}
                  className="w-72 h-12 px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>
            </div>
          </div>

          {/* Trainer Result Block */}
          {selectedTrainer && sessionsByTrainer && (
            <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-8 shadow-xl border border-gray-700 max-w-2xl">
              <h3 className="text-2xl font-bold text-white mb-6">{sessionsByTrainer.trainerName}</h3>
              
              <div className="grid grid-cols-3 gap-8">
                <div>
                  <p className="text-sm text-gray-400 uppercase mb-2">Sessions Booked</p>
                  <p className="text-6xl font-extrabold text-white">{sessionsByTrainer.totalBookings}</p>
                </div>
                
                <div>
                  <p className="text-sm text-gray-400 uppercase mb-2">Sessions Attended</p>
                  <p className="text-6xl font-extrabold text-green-500">{sessionsByTrainer.totalAttended}</p>
                </div>
                
                <div>
                  <p className="text-sm text-gray-400 uppercase mb-2">Attendance Rate</p>
                  <p className="text-6xl font-extrabold text-red-600">{sessionsByTrainer.attendanceRate}%</p>
                </div>
              </div>
            </div>
          )}

          {selectedTrainer && !sessionsByTrainer && !loading && (
            <div className="text-center py-12">
              <p className="text-gray-400">No data available for the selected trainer</p>
            </div>
          )}

          {!selectedTrainer && (
            <div className="text-center py-12">
              <p className="text-gray-400">Please select a trainer to view their session statistics</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SessionsDashboard;