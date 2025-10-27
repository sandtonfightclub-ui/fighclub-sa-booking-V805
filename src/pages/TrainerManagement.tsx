import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface StaffMember {
  id: string;
  name: string;
  surname: string;
  email: string;
  branch_id: string;
  locations?: { name: string } | { name: string }[] | null;
}

interface TrainerProfile {
  id?: string;
  staff_id: string;
  can_do_one_on_one: boolean;
  can_do_two_on_one: boolean;
  can_do_group_classes: boolean;
  can_do_sparring: boolean;
  can_do_run_club: boolean;
  can_do_open_gym: boolean;
  can_do_yoga: boolean;
}

interface TrainerSchedule {
  id?: string;
  trainer_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_available: boolean;
  branch_id: string;
}

const DAYS_OF_WEEK = [
  { value: 0, label: 'Sunday' },
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' }
];

const TrainerManagement: React.FC = () => {
  const [trainers, setTrainers] = useState<StaffMember[]>([]);
  const [selectedTrainer, setSelectedTrainer] = useState<string | null>(null);
  const [trainerProfile, setTrainerProfile] = useState<TrainerProfile | null>(null);
  const [schedules, setSchedules] = useState<TrainerSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<TrainerSchedule | null>(null);

  useEffect(() => {
    fetchTrainers();
  }, []);

  useEffect(() => {
    if (selectedTrainer) {
      fetchTrainerProfile(selectedTrainer);
      fetchTrainerSchedules(selectedTrainer);
    }
  }, [selectedTrainer]);

  const fetchTrainers = async () => {
    try {
      const { data, error } = await supabase
        .from('staff_users')
        .select('id, name, surname, email, branch_id, locations(name)')
        .eq('role', 'trainer')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      setTrainers(data || []);
      if (data && data.length > 0) {
        setSelectedTrainer(data[0].id);
      }
    } catch (error: any) {
      console.error('Error fetching trainers:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchTrainerProfile = async (trainerId: string) => {
    try {
      const { data, error } = await supabase
        .from('trainer_profiles')
        .select('*')
        .eq('staff_id', trainerId)
        .maybeSingle();

      if (error) throw error;
      
      setTrainerProfile(data || {
        staff_id: trainerId,
        can_do_one_on_one: true,
        can_do_two_on_one: true,
        can_do_group_classes: true,
        can_do_sparring: true,
        can_do_run_club: true,
        can_do_open_gym: false,
        can_do_yoga: false
      });
    } catch (error: any) {
      console.error('Error fetching trainer profile:', error.message);
    }
  };

  const fetchTrainerSchedules = async (trainerId: string) => {
    try {
      const { data, error } = await supabase
        .from('trainer_schedules')
        .select('*')
        .eq('trainer_id', trainerId)
        .order('day_of_week')
        .order('start_time');

      if (error) throw error;
      setSchedules(data || []);
    } catch (error: any) {
      console.error('Error fetching schedules:', error.message);
    }
  };

  const saveTrainerProfile = async () => {
    if (!trainerProfile || !selectedTrainer) return;

    try {
      const { data, error } = await supabase.functions.invoke('staff-management', {
        body: {
          action: trainerProfile.id ? 'update_trainer_profile' : 'create_trainer_profile',
          data: trainerProfile
        }
      });

      if (error) throw error;

      alert('Trainer profile saved successfully!');
      fetchTrainerProfile(selectedTrainer);
    } catch (error: any) {
      alert('Error: ' + error.message);
    }
  };

  const saveSchedule = async (schedule: TrainerSchedule) => {
    if (!selectedTrainer) return;

    try {
      const trainer = trainers.find(t => t.id === selectedTrainer);
      if (!trainer) throw new Error('Trainer not found');

      // Ensure branch_id matches trainer's branch
      const scheduleData = {
        ...schedule,
        trainer_id: selectedTrainer,
        branch_id: trainer.branch_id
      };

      const { data, error } = await supabase.functions.invoke('staff-management', {
        body: {
          action: schedule.id ? 'update_schedule' : 'create_schedule',
          data: scheduleData
        }
      });

      if (error) throw error;

      alert('Schedule saved successfully!');
      setShowScheduleModal(false);
      setEditingSchedule(null);
      fetchTrainerSchedules(selectedTrainer);
    } catch (error: any) {
      alert('Error: ' + error.message);
    }
  };

  const deleteSchedule = async (scheduleId: string) => {
    if (!confirm('Are you sure you want to delete this schedule?')) return;

    try {
      const { data, error } = await supabase.functions.invoke('staff-management', {
        body: {
          action: 'delete_schedule',
          data: { id: scheduleId }
        }
      });

      if (error) throw error;

      alert('Schedule deleted successfully!');
      if (selectedTrainer) fetchTrainerSchedules(selectedTrainer);
    } catch (error: any) {
      alert('Error: ' + error.message);
    }
  };

  const selectedTrainerData = trainers.find(t => t.id === selectedTrainer);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-lg text-gray-600">Loading...</div>
      </div>
    );
  }

  if (trainers.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Trainer Management</h1>
        <p className="text-gray-600">No trainers found. Please add staff members with the "Trainer" role first.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900">Trainer Management</h1>
        <p className="text-gray-600 mt-1">Manage trainer capabilities and schedules</p>
      </div>

      {/* Trainer Selector */}
      <div className="bg-white rounded-lg shadow p-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Select Trainer</label>
        <select
          value={selectedTrainer || ''}
          onChange={(e) => setSelectedTrainer(e.target.value)}
          className="w-full max-w-md px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
        >
          {trainers.map(trainer => (
            <option key={trainer.id} value={trainer.id}>
              {trainer.name} {trainer.surname} - {Array.isArray(trainer.locations) ? trainer.locations[0]?.name : trainer.locations?.name}
            </option>
          ))}
        </select>
      </div>

      {/* Trainer Capabilities */}
      {trainerProfile && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900">Trainer Capabilities</h2>
            <button
              onClick={saveTrainerProfile}
              className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
            >
              Save Capabilities
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="flex items-center cursor-pointer p-3 border border-gray-300 rounded-lg hover:bg-gray-50">
              <input
                type="checkbox"
                checked={trainerProfile.can_do_one_on_one}
                onChange={(e) => setTrainerProfile({ ...trainerProfile, can_do_one_on_one: e.target.checked })}
                className="mr-3 h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded"
              />
              <span className="text-sm font-medium text-gray-900">1-on-1 Sessions</span>
            </label>

            <label className="flex items-center cursor-pointer p-3 border border-gray-300 rounded-lg hover:bg-gray-50">
              <input
                type="checkbox"
                checked={trainerProfile.can_do_two_on_one}
                onChange={(e) => setTrainerProfile({ ...trainerProfile, can_do_two_on_one: e.target.checked })}
                className="mr-3 h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded"
              />
              <span className="text-sm font-medium text-gray-900">2-on-1 Sessions</span>
            </label>

            <label className="flex items-center cursor-pointer p-3 border border-gray-300 rounded-lg hover:bg-gray-50">
              <input
                type="checkbox"
                checked={trainerProfile.can_do_group_classes}
                onChange={(e) => setTrainerProfile({ ...trainerProfile, can_do_group_classes: e.target.checked })}
                className="mr-3 h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded"
              />
              <span className="text-sm font-medium text-gray-900">Group Classes</span>
            </label>

            <label className="flex items-center cursor-pointer p-3 border border-gray-300 rounded-lg hover:bg-gray-50">
              <input
                type="checkbox"
                checked={trainerProfile.can_do_sparring}
                onChange={(e) => setTrainerProfile({ ...trainerProfile, can_do_sparring: e.target.checked })}
                className="mr-3 h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded"
              />
              <span className="text-sm font-medium text-gray-900">Sparring</span>
            </label>

            <label className="flex items-center cursor-pointer p-3 border border-gray-300 rounded-lg hover:bg-gray-50">
              <input
                type="checkbox"
                checked={trainerProfile.can_do_run_club}
                onChange={(e) => setTrainerProfile({ ...trainerProfile, can_do_run_club: e.target.checked })}
                className="mr-3 h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded"
              />
              <span className="text-sm font-medium text-gray-900">Run Club</span>
            </label>

            <label className="flex items-center cursor-pointer p-3 border border-gray-300 rounded-lg hover:bg-gray-50">
              <input
                type="checkbox"
                checked={trainerProfile.can_do_open_gym}
                onChange={(e) => setTrainerProfile({ ...trainerProfile, can_do_open_gym: e.target.checked })}
                className="mr-3 h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded"
              />
              <span className="text-sm font-medium text-gray-900">Open Gym</span>
            </label>

            <label className="flex items-center cursor-pointer p-3 border border-gray-300 rounded-lg hover:bg-gray-50">
              <input
                type="checkbox"
                checked={trainerProfile.can_do_yoga}
                onChange={(e) => setTrainerProfile({ ...trainerProfile, can_do_yoga: e.target.checked })}
                className="mr-3 h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded"
              />
              <span className="text-sm font-medium text-gray-900">Yoga</span>
            </label>
          </div>
        </div>
      )}

      {/* Schedules */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Weekly Schedule</h2>
          <button
            onClick={() => {
              setEditingSchedule({
                trainer_id: selectedTrainer!,
                day_of_week: 1,
                start_time: '09:00',
                end_time: '17:00',
                is_available: true,
                branch_id: selectedTrainerData?.branch_id || ''
              });
              setShowScheduleModal(true);
            }}
            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
          >
            Add Time Block
          </button>
        </div>

        {schedules.length === 0 ? (
          <p className="text-gray-600">No schedule set. Add time blocks to define when this trainer is available.</p>
        ) : (
          <div className="space-y-3">
            {schedules.map((schedule) => (
              <div key={schedule.id} className="flex items-center justify-between p-4 border border-gray-300 rounded-lg">
                <div className="flex items-center space-x-4">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    schedule.is_available ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                  }`}>
                    {schedule.is_available ? 'Available' : 'Unavailable'}
                  </span>
                  <span className="font-medium text-gray-900">
                    {DAYS_OF_WEEK[schedule.day_of_week].label}
                  </span>
                  <span className="text-gray-600">
                    {schedule.start_time} - {schedule.end_time}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setEditingSchedule(schedule);
                      setShowScheduleModal(true);
                    }}
                    className="text-blue-600 hover:text-blue-800 font-medium"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => schedule.id && deleteSchedule(schedule.id)}
                    className="text-red-600 hover:text-red-800 font-medium"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Schedule Modal */}
      {showScheduleModal && editingSchedule && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full text-gray-900">
            <h3 className="text-xl font-bold text-gray-900 mb-4">
              {editingSchedule.id ? 'Edit' : 'Add'} Time Block
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">Day of Week</label>
                <select
                  value={editingSchedule.day_of_week}
                  onChange={(e) => setEditingSchedule({ ...editingSchedule, day_of_week: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
                >
                  {DAYS_OF_WEEK.map(day => (
                    <option key={day.value} value={day.value}>{day.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">Start Time</label>
                <input
                  type="time"
                  value={editingSchedule.start_time}
                  onChange={(e) => setEditingSchedule({ ...editingSchedule, start_time: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">End Time</label>
                <input
                  type="time"
                  value={editingSchedule.end_time}
                  onChange={(e) => setEditingSchedule({ ...editingSchedule, end_time: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
                />
              </div>

              <div>
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingSchedule.is_available}
                    onChange={(e) => setEditingSchedule({ ...editingSchedule, is_available: e.target.checked })}
                    className="mr-2 h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded"
                  />
                  <span className="text-sm font-medium text-gray-700">Available</span>
                </label>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => saveSchedule(editingSchedule)}
                  className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
                >
                  Save
                </button>
                <button
                  onClick={() => {
                    setShowScheduleModal(false);
                    setEditingSchedule(null);
                  }}
                  className="flex-1 bg-gray-200 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TrainerManagement;
