import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useStaffAuth } from '../contexts/StaffAuthContext';

interface GroupClass {
  id: string;
  name: string;
  description: string;
  max_participants: number;
  duration_minutes: number;
  trainer_id: string;
  location_id: string;
  is_active: boolean;
  created_at: string;
  trainers?: { name: string; surname: string };
  locations?: { name: string };
}

const GroupSessions: React.FC = () => {
  const { hasPermission } = useStaffAuth();
  const [groupClasses, setGroupClasses] = useState<GroupClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingClass, setEditingClass] = useState<GroupClass | null>(null);
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    max_participants: 10,
    duration_minutes: 60,
    trainer_id: '',
    location_id: ''
  });

  useEffect(() => {
    fetchGroupClasses();
  }, []);

  const fetchGroupClasses = async () => {
    try {
      const { data, error } = await supabase
        .from('group_classes')
        .select('*, trainers(name, surname), locations(name)')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setGroupClasses(data || []);
    } catch (error: any) {
      console.error('Error fetching group classes:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (editingClass) {
        // Update existing class
        const { error } = await supabase
          .from('group_classes')
          .update({
            name: formData.name,
            description: formData.description,
            max_participants: formData.max_participants,
            duration_minutes: formData.duration_minutes,
            trainer_id: formData.trainer_id,
            location_id: formData.location_id
          })
          .eq('id', editingClass.id);

        if (error) throw error;
        alert('Group class updated successfully!');
      } else {
        // Create new class
        const { error } = await supabase
          .from('group_classes')
          .insert([{
            name: formData.name,
            description: formData.description,
            max_participants: formData.max_participants,
            duration_minutes: formData.duration_minutes,
            trainer_id: formData.trainer_id,
            location_id: formData.location_id,
            is_active: true
          }]);

        if (error) throw error;
        alert('Group class created successfully!');
      }

      closeModal();
      fetchGroupClasses();
    } catch (error: any) {
      alert('Error: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingClass(null);
    setFormData({
      name: '',
      description: '',
      max_participants: 10,
      duration_minutes: 60,
      trainer_id: '',
      location_id: ''
    });
  };

  const handleEdit = (groupClass: GroupClass) => {
    setEditingClass(groupClass);
    setFormData({
      name: groupClass.name,
      description: groupClass.description,
      max_participants: groupClass.max_participants,
      duration_minutes: groupClass.duration_minutes,
      trainer_id: groupClass.trainer_id,
      location_id: groupClass.location_id
    });
    setShowModal(true);
  };

  const toggleActiveStatus = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('group_classes')
        .update({ is_active: !currentStatus })
        .eq('id', id);

      if (error) throw error;
      fetchGroupClasses();
    } catch (error: any) {
      alert('Error: ' + error.message);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"? This action cannot be undone.`)) {
      return;
    }

    try {
      setLoading(true);
      const { error } = await supabase
        .from('group_classes')
        .delete()
        .eq('id', id);

      if (error) throw error;
      alert('Group class deleted successfully!');
      fetchGroupClasses();
    } catch (error: any) {
      alert('Error: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  if (!hasPermission('manage_sessions')) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">You don't have permission to manage group sessions.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Group Sessions</h1>
            <p className="text-gray-600 mt-1">Manage group fitness classes and sessions</p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
          >
            Add Group Class
          </button>
        </div>
      </div>

      {/* Group Classes List */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Class Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Trainer</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Location</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Max Participants</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Duration</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {groupClasses.map((groupClass) => (
                <tr key={groupClass.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{groupClass.name}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-500">{groupClass.description}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-500">
                      {groupClass.trainers ? `${groupClass.trainers.name} ${groupClass.trainers.surname}` : '-'}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-500">{groupClass.locations?.name || '-'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-500">{groupClass.max_participants}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-500">{groupClass.duration_minutes} min</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      groupClass.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {groupClass.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center space-x-3">
                      <button
                        onClick={() => handleEdit(groupClass)}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => toggleActiveStatus(groupClass.id, groupClass.is_active)}
                        className="text-yellow-600 hover:text-yellow-900"
                      >
                        {groupClass.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        onClick={() => handleDelete(groupClass.id, groupClass.name)}
                        className="text-red-600 hover:text-red-900"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Group Class Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full text-gray-900 max-h-[90vh] flex flex-col">
            <h3 className="text-xl font-bold text-gray-900 mb-4">
              {editingClass ? 'Edit Group Class' : 'Add Group Class'}
            </h3>
            <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
              <div className="overflow-y-auto flex-1 pr-2 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">Class Name</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">Description</label>
                  <textarea
                    required
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
                    rows={3}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-1">Max Participants</label>
                    <input
                      type="number"
                      required
                      min="1"
                      max="50"
                      value={formData.max_participants}
                      onChange={(e) => setFormData({ ...formData, max_participants: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-1">Duration (minutes)</label>
                    <input
                      type="number"
                      required
                      min="15"
                      max="180"
                      value={formData.duration_minutes}
                      onChange={(e) => setFormData({ ...formData, duration_minutes: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
                    />
                  </div>
                </div>
                {/* Add trainer and location selection when those tables/data are available */}
              </div>

              <div className="flex gap-3 pt-4 border-t mt-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors"
                >
                  {loading ? (editingClass ? 'Updating...' : 'Creating...') : (editingClass ? 'Update Class' : 'Create Class')}
                </button>
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 bg-gray-200 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default GroupSessions;