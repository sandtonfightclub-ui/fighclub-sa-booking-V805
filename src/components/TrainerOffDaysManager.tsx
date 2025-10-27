import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

interface Trainer {
  id: string;
  name: string;
  surname: string;
}

interface TrainerOffDay {
  id: string;
  trainer_id: string;
  from_date: string;
  to_date: string;
  reason: string | null;
  is_recurring: boolean;
  recurrence_type: string;
  created_at: string;
  staff_users?: {
    name: string;
    surname: string;
  };
}

const TrainerOffDaysManager: React.FC = () => {
  const { user } = useAuth();
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [offDays, setOffDays] = useState<TrainerOffDay[]>([]);
  const [selectedTrainer, setSelectedTrainer] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    trainer_id: '',
    from_date: '',
    to_date: '',
    reason: ''
  });

  useEffect(() => {
    fetchTrainers();
  }, []);

  useEffect(() => {
    if (selectedTrainer) {
      fetchOffDays();
    }
  }, [selectedTrainer]);

  const fetchTrainers = async () => {
    try {
      const { data, error } = await supabase
        .from('staff_users')
        .select('id, name, surname')
        .order('name');

      if (error) throw error;
      setTrainers(data || []);
      
      // Auto-select first trainer
      if (data && data.length > 0) {
        setSelectedTrainer(data[0].id);
        setFormData(prev => ({ ...prev, trainer_id: data[0].id }));
      }
    } catch (error: any) {
      console.error('Error fetching trainers:', error.message);
      toast.error('Failed to load trainers');
    }
  };

  const fetchOffDays = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from('trainer_off_days')
        .select(`
          *,
          staff_users!trainer_off_days_trainer_id_fkey(name, surname)
        `)
        .order('from_date', { ascending: true });

      if (selectedTrainer) {
        query = query.eq('trainer_id', selectedTrainer);
      }

      const { data, error } = await query;

      if (error) throw error;
      setOffDays(data || []);
    } catch (error: any) {
      console.error('Error fetching off days:', error.message);
      toast.error('Failed to load off days');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.trainer_id || !formData.from_date || !formData.to_date) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (new Date(formData.to_date) < new Date(formData.from_date)) {
      toast.error('End date cannot be before start date');
      return;
    }

    try {
      const { error } = await supabase
        .from('trainer_off_days')
        .insert([{
          trainer_id: formData.trainer_id,
          from_date: formData.from_date,
          to_date: formData.to_date,
          reason: formData.reason || null,
          is_recurring: false,
          recurrence_type: 'none'
        }]);

      if (error) throw error;
      toast.success('Off day added successfully');
      resetForm();
      fetchOffDays();
    } catch (error: any) {
      console.error('Error saving off day:', error.message);
      toast.error('Failed to save availability period');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this off day?')) return;

    try {
      const { error } = await supabase
        .from('trainer_off_days')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast.success('Off day deleted successfully');
      fetchOffDays();
    } catch (error: any) {
      console.error('Error deleting off day:', error.message);
      toast.error('Failed to delete off day');
    }
  };

  const resetForm = () => {
    setFormData({ 
      trainer_id: selectedTrainer,
      from_date: '',
      to_date: '',
      reason: ''
    });
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">Trainer Availability</h2>
          <p className="text-gray-400 text-sm mt-1">Manage trainer off days and unavailable dates</p>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors"
        >
          {showAddForm ? 'Cancel' : '+ Set Availability'}
        </button>
      </div>

      {/* Trainer Filter */}
      <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
        <label className="block text-sm font-medium text-gray-300 mb-2">
          Select Trainer
        </label>
        <select
          value={selectedTrainer}
          onChange={(e) => setSelectedTrainer(e.target.value)}
          className="w-full md:w-96 px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
        >
          <option value="">All Trainers</option>
          {trainers.map(trainer => (
            <option key={trainer.id} value={trainer.id}>
              {trainer.name} {trainer.surname}
            </option>
          ))}
        </select>
      </div>

      {/* Add Form */}
      {showAddForm && (
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h3 className="text-lg font-semibold text-white mb-4">Set Unavailability Period</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Trainer <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.trainer_id}
                  onChange={(e) => setFormData({ ...formData, trainer_id: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  required
                >
                  <option value="">Select Trainer</option>
                  {trainers.map(trainer => (
                    <option key={trainer.id} value={trainer.id}>
                      {trainer.name} {trainer.surname}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  From Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={formData.from_date}
                  onChange={(e) => setFormData({ ...formData, from_date: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  To Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={formData.to_date}
                  onChange={(e) => setFormData({ ...formData, to_date: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Reason (Optional)
              </label>
              <input
                type="text"
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                placeholder="e.g., Vacation, Personal Leave, Training"
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-red-500 focus:border-transparent"
              />
            </div>
            <div className="flex gap-3">
              <button
                type="submit"
                className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors"
              >
                Save Availability
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white font-semibold rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Off Days List */}
      <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
          </div>
        ) : offDays.length === 0 ? (
          <div className="text-center py-12">
            <svg className="w-16 h-16 mx-auto mb-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <h3 className="text-xl font-semibold text-gray-400 mb-2">No Off Days Recorded</h3>
            <p className="text-gray-500">Click "Set Availability" to mark unavailable date ranges</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                    Trainer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                    From Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                    To Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                    Reason
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {offDays.map((offDay) => (
                  <tr key={offDay.id} className="hover:bg-gray-750">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-white">
                        {offDay.staff_users?.name} {offDay.staff_users?.surname}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-white font-semibold">
                        {format(new Date(offDay.from_date), 'MMM d, yyyy')}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-white font-semibold">
                        {format(new Date(offDay.to_date), 'MMM d, yyyy')}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-300">
                        {offDay.reason || '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                      <button
                        onClick={() => handleDelete(offDay.id)}
                        className="text-red-400 hover:text-red-300 font-medium"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default TrainerOffDaysManager;
