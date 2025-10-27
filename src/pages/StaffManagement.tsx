import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface StaffMember {
  id: string;
  name: string;
  surname: string;
  email: string;
  phone: string;
  role: 'head_office' | 'branch_admin' | 'trainer';
  branch_id: string | null;
  is_active: boolean;
  locations?: { name: string };
}

interface Location {
  id: string;
  name: string;
}

const StaffManagement: React.FC = () => {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [filterRole, setFilterRole] = useState<string>('');
  const [filterBranch, setFilterBranch] = useState<string>('');
  const [isGeneratingSessions, setIsGeneratingSessions] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    surname: '',
    email: '',
    phone: '',
    password: '',
    roles: ['trainer'] as string[],
    branch_id: '',
    sessionTypes: [] as string[],
    workHours: [] as { day_of_week: number; start_time: string; end_time: string }[]
  });

  useEffect(() => {
    fetchStaff();
    fetchLocations();
  }, []);

  const fetchStaff = async () => {
    try {
      const { data, error } = await supabase
        .from('staff_users')
        .select('*, locations(name)')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setStaff(data || []);
    } catch (error: any) {
      console.error('Error fetching staff:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchLocations = async () => {
    try {
      const { data, error } = await supabase
        .from('locations')
        .select('id, name')
        .order('name');

      if (error) throw error;
      setLocations(data || []);
    } catch (error: any) {
      console.error('Error fetching locations:', error.message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const action = editMode ? 'update_staff' : 'create_staff';
      const payload: any = {
        name: formData.name,
        surname: formData.surname,
        email: formData.email,
        phone: formData.phone,
        roles: formData.roles,
        branch_id: formData.roles.includes('head_office') ? null : formData.branch_id,
        sessionTypes: formData.roles.includes('trainer') ? formData.sessionTypes : [],
        workHours: formData.roles.includes('trainer') ? formData.workHours : []
      };

      if (editMode && editingStaffId) {
        payload.id = editingStaffId;
      }

      const { data, error } = await supabase.functions.invoke('staff-management', {
        body: {
          action,
          data: payload
        }
      });

      if (error) {
        throw new Error(error.message || `Failed to ${editMode ? 'update' : 'create'} staff member`);
      }

      // Handle password separately if provided
      if (formData.password) {
        const staffId = editMode ? editingStaffId : data?.data?.id;
        if (staffId) {
          const { error: authError } = await supabase.functions.invoke('staff-auth', {
            body: {
              action: 'set_password',
              email: formData.email,
              password: formData.password
            }
          });
          
          if (authError) {
            console.error('Password set error:', authError);
            alert('Staff member created but password failed to set. Please set it manually.');
          }
        }
      }

      alert(`Staff member ${editMode ? 'updated' : 'created'} successfully!`);
      closeModal();
      fetchStaff();
    } catch (error: any) {
      alert('Error: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setEditMode(false);
    setEditingStaffId(null);
    setFormData({
      name: '',
      surname: '',
      email: '',
      phone: '',
      password: '',
      roles: ['trainer'],
      branch_id: '',
      sessionTypes: [],
      workHours: []
    });
  };

  const handleEdit = async (member: StaffMember) => {
    // Fetch additional data for the staff member (roles, specialties, work hours)
    try {
      const [rolesRes, specialtiesRes, workHoursRes] = await Promise.all([
        supabase.from('staff_roles').select('role').eq('staff_id', member.id),
        supabase.from('trainer_specialties').select('specialty_type').eq('staff_id', member.id),
        supabase.from('trainer_work_hours').select('day_of_week, start_time, end_time').eq('staff_id', member.id)
      ]);

      const roles = rolesRes.data?.map(r => r.role) || [member.role];
      const sessionTypes = specialtiesRes.data?.map(s => s.specialty_type) || [];
      const workHours = workHoursRes.data || [];

      setFormData({
        name: member.name,
        surname: member.surname,
        email: member.email,
        phone: member.phone || '',
        password: '', // Don't populate password on edit
        roles,
        branch_id: member.branch_id || '',
        sessionTypes,
        workHours
      });
      setEditingStaffId(member.id);
      setEditMode(true);
      setShowModal(true);
    } catch (error: any) {
      alert('Error loading staff details: ' + error.message);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete ${name}? This action cannot be undone.`)) {
      return;
    }

    try {
      setLoading(true);
      const { error } = await supabase.functions.invoke('staff-management', {
        body: {
          action: 'delete_staff',
          data: { id }
        }
      });

      if (error) {
        throw new Error(error.message || 'Failed to delete staff member');
      }

      alert('Staff member deleted successfully!');
      fetchStaff();
    } catch (error: any) {
      alert('Error: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleActiveStatus = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('staff_users')
        .update({ is_active: !currentStatus })
        .eq('id', id);

      if (error) throw error;
      fetchStaff();
    } catch (error: any) {
      alert('Error: ' + error.message);
    }
  };

  const handleGenerateSessions = async () => {
    if (!confirm('Generate all sessions for the next 30 days?\n\nThis will create:\n• Group classes from schedule templates\n• Individual trainer sessions (1-on-1, 2-on-1) from trainer work hours')) {
      return;
    }

    try {
      setIsGeneratingSessions(true);
      const { data, error } = await supabase.functions.invoke('generate-sessions-from-templates', {
        body: { days_ahead: 30 }
      });

      if (error) throw error;

      const result = data?.data || data;
      alert(result.message || 'Sessions generated successfully!');
    } catch (error: any) {
      alert('Error: ' + error.message);
    } finally {
      setIsGeneratingSessions(false);
    }
  };

  const filteredStaff = staff.filter(member => {
    if (filterRole && member.role !== filterRole) return false;
    if (filterBranch && member.branch_id !== filterBranch) return false;
    return true;
  });

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'head_office': return 'bg-purple-100 text-purple-800';
      case 'branch_admin': return 'bg-blue-100 text-blue-800';
      case 'trainer': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Staff Portal</h1>
            <p className="text-gray-600 mt-1">Manage staff members with role-based access control</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleGenerateSessions}
              disabled={isGeneratingSessions}
              className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 font-medium"
            >
              {isGeneratingSessions ? '⏳ Generating Sessions...' : '⚡ Generate All Sessions Now'}
            </button>
            <button
              onClick={() => {
                setEditMode(false);
                setShowModal(true);
              }}
              className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
            >
              Add Staff Member
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Role</label>
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
            >
              <option value="">All Roles</option>
              <option value="head_office">Head Office</option>
              <option value="branch_admin">Branch Admin</option>
              <option value="trainer">Trainer</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Branch</label>
            <select
              value={filterBranch}
              onChange={(e) => setFilterBranch(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
            >
              <option value="">All Branches</option>
              {locations.map(location => (
                <option key={location.id} value={location.id}>{location.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Staff List */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Branch</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredStaff.map((member) => (
              <tr key={member.id}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <button
                    onClick={() => handleEdit(member)}
                    className="text-sm font-medium text-blue-600 hover:text-blue-800 hover:underline text-left"
                  >
                    {member.name} {member.surname}
                  </button>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-500">{member.email}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-500">{member.phone || '-'}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getRoleBadgeColor(member.role)}`}>
                    {member.role.replace('_', ' ').toUpperCase()}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {member.locations?.name || '-'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                    member.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                  }`}>
                    {member.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  <div className="flex items-center space-x-3">
                    <button
                      onClick={() => handleEdit(member)}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => toggleActiveStatus(member.id, member.is_active)}
                      className="text-yellow-600 hover:text-yellow-900"
                    >
                      {member.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      onClick={() => handleDelete(member.id, `${member.name} ${member.surname}`)}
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

      {/* Add Staff Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full text-gray-900 max-h-[90vh] flex flex-col">
            <h3 className="text-xl font-bold text-gray-900 mb-4">{editMode ? 'Edit Staff Member' : 'Add Staff Member'}</h3>
            <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
              <div className="overflow-y-auto flex-1 pr-2 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">First Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">Surname</label>
                <input
                  type="text"
                  required
                  value={formData.surname}
                  onChange={(e) => setFormData({ ...formData, surname: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">Phone</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">Password {editMode && <span className="text-xs text-gray-500">(leave blank to keep current)</span>}</label>
                <input
                  type="password"
                  required={!editMode}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
                  placeholder={editMode ? "Leave blank to keep current password" : "Enter password"}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">Roles (select one or more)</label>
                <div className="space-y-2">
                  {[
                    { value: 'head_office', label: 'Head Office' },
                    { value: 'branch_admin', label: 'Branch Admin' },
                    { value: 'trainer', label: 'Trainer' }
                  ].map((role) => (
                    <label key={role.value} className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.roles.includes(role.value)}
                        onChange={(e) => {
                          const newRoles = e.target.checked
                            ? [...formData.roles, role.value]
                            : formData.roles.filter(r => r !== role.value);
                          setFormData({ ...formData, roles: newRoles });
                        }}
                        className="w-4 h-4 text-red-600 rounded focus:ring-red-500"
                      />
                      <span className="text-sm text-gray-900">{role.label}</span>
                    </label>
                  ))}
                </div>
              </div>
              {!formData.roles.includes('head_office') && formData.roles.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">Branch</label>
                  <select
                    required
                    value={formData.branch_id}
                    onChange={(e) => setFormData({ ...formData, branch_id: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
                  >
                    <option value="">Select Branch</option>
                    {locations.map(location => (
                      <option key={location.id} value={location.id}>{location.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Trainer-specific: Session Types */}
              {formData.roles.includes('trainer') && (
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">Session Types</label>
                  <div className="space-y-2">
                    {[
                      { value: 'one_on_one', label: '1-on-1 Sessions' },
                      { value: 'two_on_one', label: '2-on-1 Sessions' },
                      { value: 'group_classes', label: 'Group Classes' },
                      { value: 'sparring', label: 'Sparring' },
                      { value: 'run_club', label: 'Run Club' }
                    ].map((type) => (
                      <label key={type.value} className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.sessionTypes.includes(type.value)}
                          onChange={(e) => {
                            const newTypes = e.target.checked
                              ? [...formData.sessionTypes, type.value]
                              : formData.sessionTypes.filter(t => t !== type.value);
                            setFormData({ ...formData, sessionTypes: newTypes });
                          }}
                          className="w-4 h-4 text-red-600 rounded focus:ring-red-500"
                        />
                        <span className="text-sm text-gray-900">{type.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Trainer-specific: Work Hours */}
              {formData.roles.includes('trainer') && (
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">Work Hours</label>
                  <div className="space-y-2">
                    {formData.workHours.map((wh, index) => (
                      <div key={index} className="flex gap-2 items-center">
                        <select
                          value={wh.day_of_week}
                          onChange={(e) => {
                            const newHours = [...formData.workHours];
                            newHours[index].day_of_week = parseInt(e.target.value);
                            setFormData({ ...formData, workHours: newHours });
                          }}
                          className="px-2 py-1 border border-gray-300 rounded text-gray-900 text-sm"
                        >
                          <option value="1">Monday</option>
                          <option value="2">Tuesday</option>
                          <option value="3">Wednesday</option>
                          <option value="4">Thursday</option>
                          <option value="5">Friday</option>
                          <option value="6">Saturday</option>
                          <option value="0">Sunday</option>
                        </select>
                        <input
                          type="time"
                          value={wh.start_time}
                          onChange={(e) => {
                            const newHours = [...formData.workHours];
                            newHours[index].start_time = e.target.value;
                            setFormData({ ...formData, workHours: newHours });
                          }}
                          className="px-2 py-1 border border-gray-300 rounded text-gray-900 text-sm"
                        />
                        <span className="text-gray-600">to</span>
                        <input
                          type="time"
                          value={wh.end_time}
                          onChange={(e) => {
                            const newHours = [...formData.workHours];
                            newHours[index].end_time = e.target.value;
                            setFormData({ ...formData, workHours: newHours });
                          }}
                          className="px-2 py-1 border border-gray-300 rounded text-gray-900 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const newHours = formData.workHours.filter((_, i) => i !== index);
                            setFormData({ ...formData, workHours: newHours });
                          }}
                          className="text-red-600 hover:text-red-800 text-sm"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setFormData({
                          ...formData,
                          workHours: [
                            ...formData.workHours,
                            { day_of_week: 1, start_time: '09:00', end_time: '17:00' }
                          ]
                        });
                      }}
                      className="text-sm text-red-600 hover:text-red-800"
                    >
                      + Add Work Hours
                    </button>
                  </div>
                </div>
              )}
              </div>

              <div className="flex gap-3 pt-4 border-t mt-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors"
                >
                  {loading ? (editMode ? 'Updating...' : 'Creating...') : (editMode ? 'Update Staff' : 'Create Staff')}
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

export default StaffManagement;
