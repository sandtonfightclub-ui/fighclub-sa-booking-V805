import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useStaffAuth } from '../contexts/StaffAuthContext';

type SessionType = 'group_classes' | 'yoga' | 'sparring' | 'open_gym' | 'run_club';
type TimeInterval = '30min' | '1hour';
type DayOfWeek = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

interface GymLocation {
  id: string;
  name: string;
  address?: string;
  city?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface ScheduleTemplate {
  id: string;
  session_type: SessionType;
  name: string;
  days_of_week: DayOfWeek[];
  start_time: string;
  end_time: string;
  time_interval: TimeInterval;
  location_id?: string;
  capacity: number;
  color_hex: string;
  auto_generate: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  location?: GymLocation;
}

const SESSION_TYPE_OPTIONS: { value: SessionType; label: string }[] = [
  { value: 'group_classes', label: 'Group Classes' },
  { value: 'yoga', label: 'Yoga' },
  { value: 'sparring', label: 'Sparring' },
  { value: 'open_gym', label: 'Open Gym' },
  { value: 'run_club', label: 'Run Club' }
];

const DAY_OPTIONS: { value: DayOfWeek; label: string }[] = [
  { value: 'monday', label: 'Mon' },
  { value: 'tuesday', label: 'Tue' },
  { value: 'wednesday', label: 'Wed' },
  { value: 'thursday', label: 'Thu' },
  { value: 'friday', label: 'Fri' },
  { value: 'saturday', label: 'Sat' },
  { value: 'sunday', label: 'Sun' }
];

const COLOR_PRESETS = [
  { hex: '#3B82F6', label: 'Blue' },
  { hex: '#EF4444', label: 'Red' },
  { hex: '#F59E0B', label: 'Orange' },
  { hex: '#10B981', label: 'Green' },
  { hex: '#8B5CF6', label: 'Purple' },
  { hex: '#EC4899', label: 'Pink' },
  { hex: '#14B8A6', label: 'Teal' },
  { hex: '#F97316', label: 'Deep Orange' }
];

const ScheduleTemplates: React.FC = () => {
  const { hasPermission } = useStaffAuth();
  
  // Templates state
  const [templates, setTemplates] = useState<ScheduleTemplate[]>([]);
  const [locations, setLocations] = useState<GymLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<ScheduleTemplate | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSessionType, setFilterSessionType] = useState<SessionType | 'all'>('all');
  const [showAutoGenerateConfirm, setShowAutoGenerateConfirm] = useState(false);
  const [isGeneratingSessions, setIsGeneratingSessions] = useState(false);
  
  // Template form state
  const [templateForm, setTemplateForm] = useState({
    session_type: 'group_classes' as SessionType,
    name: '',
    days_of_week: [] as DayOfWeek[],
    start_time: '06:00',
    end_time: '07:00',
    time_interval: '1hour' as TimeInterval,
    location_id: '',
    capacity: 20,
    color_hex: '#3B82F6',
    auto_generate: false
  });

  useEffect(() => {
    fetchTemplates();
    fetchLocations();
  }, []);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('schedule_templates')
        .select('*, location:locations(*)')
        .order('session_type', { ascending: true })
        .order('start_time', { ascending: true });

      if (error) throw error;
      setTemplates(data || []);
    } catch (error: any) {
      console.error('Error fetching templates:', error.message);
      alert('Error loading templates: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchLocations = async () => {
    try {
      const { data, error } = await supabase
        .from('locations')
        .select('*')
        .eq('is_active', true)
        .order('name', { ascending: true });

      if (error) throw error;
      setLocations(data || []);
    } catch (error: any) {
      console.error('Error fetching locations:', error.message);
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

  const handleAutoGenerateToggle = (checked: boolean) => {
    if (checked && !editingTemplate) {
      // Show confirmation when enabling for new templates
      setShowAutoGenerateConfirm(true);
    } else {
      setTemplateForm({ ...templateForm, auto_generate: checked });
    }
  };

  const confirmAutoGenerate = () => {
    setTemplateForm({ ...templateForm, auto_generate: true });
    setShowAutoGenerateConfirm(false);
  };

  const handleTemplateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (templateForm.days_of_week.length === 0) {
      alert('Please select at least one day');
      return;
    }

    setLoading(true);
    try {
      const templateData = {
        session_type: templateForm.session_type,
        name: templateForm.name,
        days_of_week: templateForm.days_of_week,
        start_time: templateForm.start_time,
        end_time: templateForm.end_time,
        time_interval: templateForm.time_interval,
        location_id: templateForm.location_id || null,
        capacity: templateForm.capacity,
        color_hex: templateForm.color_hex,
        auto_generate: templateForm.auto_generate,
        is_active: true
      };

      if (editingTemplate) {
        const { error } = await supabase
          .from('schedule_templates')
          .update(templateData)
          .eq('id', editingTemplate.id);

        if (error) throw error;
        alert('Template updated successfully!');
      } else {
        const { error } = await supabase
          .from('schedule_templates')
          .insert([templateData]);

        if (error) throw error;
        alert('Template created successfully!');
      }

      closeTemplateModal();
      fetchTemplates();
    } catch (error: any) {
      alert('Error: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const closeTemplateModal = () => {
    setShowTemplateModal(false);
    setEditingTemplate(null);
    setTemplateForm({
      session_type: 'group_classes',
      name: '',
      days_of_week: [],
      start_time: '06:00',
      end_time: '07:00',
      time_interval: '1hour',
      location_id: '',
      capacity: 20,
      color_hex: '#3B82F6',
      auto_generate: false
    });
  };

  const handleEditTemplate = (template: ScheduleTemplate) => {
    setEditingTemplate(template);
    setTemplateForm({
      session_type: template.session_type,
      name: template.name,
      days_of_week: template.days_of_week,
      start_time: template.start_time.substring(0, 5),
      end_time: template.end_time.substring(0, 5),
      time_interval: template.time_interval,
      location_id: template.location_id || '',
      capacity: template.capacity,
      color_hex: template.color_hex,
      auto_generate: template.auto_generate
    });
    setShowTemplateModal(true);
  };

  const toggleTemplateActive = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('schedule_templates')
        .update({ is_active: !currentStatus })
        .eq('id', id);

      if (error) throw error;
      fetchTemplates();
    } catch (error: any) {
      alert('Error: ' + error.message);
    }
  };

  const handleDeleteTemplate = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"? This action cannot be undone.`)) {
      return;
    }

    try {
      setLoading(true);
      const { error } = await supabase
        .from('schedule_templates')
        .delete()
        .eq('id', id);

      if (error) throw error;
      alert('Template deleted successfully!');
      fetchTemplates();
    } catch (error: any) {
      alert('Error: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleDay = (day: DayOfWeek) => {
    setTemplateForm(prev => ({
      ...prev,
      days_of_week: prev.days_of_week.includes(day)
        ? prev.days_of_week.filter(d => d !== day)
        : [...prev.days_of_week, day]
    }));
  };

  const filteredTemplates = templates.filter(template => {
    const matchesSearch = template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         template.session_type.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterSessionType === 'all' || template.session_type === filterSessionType;
    return matchesSearch && matchesType;
  });

  if (!hasPermission('manage_sessions')) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">You don't have permission to manage schedules.</p>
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
            <h1 className="text-2xl font-bold text-gray-900">Schedule Templates</h1>
            <p className="text-gray-600 mt-1">Manage schedule templates for all session types across gym locations</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleGenerateSessions}
              disabled={isGeneratingSessions}
              className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 font-medium"
            >
              {isGeneratingSessions ? '⏳ Generating Sessions...' : '⚡ Generate All Sessions Now'}
            </button>
          </div>
        </div>
      </div>

      {/* Templates Management */}
      <div className="bg-white rounded-lg shadow p-6 space-y-6">
        {/* Filters and Actions */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-[200px]">
            <input
              type="text"
              placeholder="Search templates..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
            />
          </div>
          <select
            value={filterSessionType}
            onChange={(e) => setFilterSessionType(e.target.value as SessionType | 'all')}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
          >
            <option value="all">All Types</option>
            {SESSION_TYPE_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <button
            onClick={() => setShowTemplateModal(true)}
            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors whitespace-nowrap"
          >
            Add Template
          </button>
        </div>

        {/* Templates List */}
        <div className="grid gap-4">
          {loading && templates.length === 0 ? (
            <div className="text-center py-8 text-gray-500">Loading templates...</div>
          ) : filteredTemplates.length === 0 ? (
            <div className="text-center py-8 text-gray-500">No templates found</div>
          ) : (
            filteredTemplates.map((template) => (
              <div key={template.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <div
                        className="w-4 h-4 rounded-full"
                        style={{ backgroundColor: template.color_hex }}
                      />
                      <h3 className="text-lg font-semibold text-gray-900">{template.name}</h3>
                      <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-700 rounded">
                        {SESSION_TYPE_OPTIONS.find(o => o.value === template.session_type)?.label}
                      </span>
                      {template.auto_generate && (
                        <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-700 rounded">
                          Auto-Generate
                        </span>
                      )}
                      <span className={`px-2 py-1 text-xs font-medium rounded ${
                        template.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {template.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600 mt-3">
                      <div>
                        <span className="font-medium">Days:</span> {template.days_of_week.map(d => d.substring(0, 3).charAt(0).toUpperCase() + d.substring(1, 3)).join(', ')}
                      </div>
                      <div>
                        <span className="font-medium">Time:</span> {template.start_time.substring(0, 5)} - {template.end_time.substring(0, 5)}
                      </div>
                      <div>
                        <span className="font-medium">Location:</span> {template.location?.name || 'No location'}
                      </div>
                      <div>
                        <span className="font-medium">Capacity:</span> {template.capacity}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <button
                      onClick={() => handleEditTemplate(template)}
                      className="text-blue-600 hover:text-blue-900 px-3 py-1 text-sm"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => toggleTemplateActive(template.id, template.is_active)}
                      className="text-yellow-600 hover:text-yellow-900 px-3 py-1 text-sm"
                    >
                      {template.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      onClick={() => handleDeleteTemplate(template.id, template.name)}
                      className="text-red-600 hover:text-red-900 px-3 py-1 text-sm"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Template Modal */}
      {showTemplateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-gray-900 mb-4">
              {editingTemplate ? 'Edit Template' : 'Add Template'}
            </h3>
            <form onSubmit={handleTemplateSubmit} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">Session Type</label>
                  <select
                    value={templateForm.session_type}
                    onChange={(e) => setTemplateForm({ ...templateForm, session_type: e.target.value as SessionType })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                    required
                  >
                    {SESSION_TYPE_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">Template Name</label>
                  <input
                    type="text"
                    value={templateForm.name}
                    onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">Days of Week</label>
                <div className="flex flex-wrap gap-2">
                  {DAY_OPTIONS.map(day => (
                    <button
                      key={day.value}
                      type="button"
                      onClick={() => toggleDay(day.value)}
                      className={`px-4 py-2 rounded-lg border transition-colors ${
                        templateForm.days_of_week.includes(day.value)
                          ? 'bg-red-600 text-white border-red-600'
                          : 'bg-white text-gray-700 border-gray-300 hover:border-red-600'
                      }`}
                    >
                      {day.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">Start Time</label>
                  <input
                    type="time"
                    value={templateForm.start_time}
                    onChange={(e) => setTemplateForm({ ...templateForm, start_time: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">End Time</label>
                  <input
                    type="time"
                    value={templateForm.end_time}
                    onChange={(e) => setTemplateForm({ ...templateForm, end_time: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">Interval</label>
                  <select
                    value={templateForm.time_interval}
                    onChange={(e) => setTemplateForm({ ...templateForm, time_interval: e.target.value as TimeInterval })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                  >
                    <option value="30min">30 minutes</option>
                    <option value="1hour">1 hour</option>
                  </select>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">Gym Location</label>
                  <select
                    value={templateForm.location_id}
                    onChange={(e) => setTemplateForm({ ...templateForm, location_id: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                  >
                    <option value="">No location</option>
                    {locations.map(loc => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">Capacity</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={templateForm.capacity}
                    onChange={(e) => setTemplateForm({ ...templateForm, capacity: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">Color</label>
                <div className="flex flex-wrap gap-2">
                  {COLOR_PRESETS.map(color => (
                    <button
                      key={color.hex}
                      type="button"
                      onClick={() => setTemplateForm({ ...templateForm, color_hex: color.hex })}
                      className={`w-10 h-10 rounded-lg border-2 transition-all ${
                        templateForm.color_hex === color.hex ? 'border-gray-900 scale-110' : 'border-gray-300'
                      }`}
                      style={{ backgroundColor: color.hex }}
                      title={color.label}
                    />
                  ))}
                  <input
                    type="color"
                    value={templateForm.color_hex}
                    onChange={(e) => setTemplateForm({ ...templateForm, color_hex: e.target.value.toUpperCase() })}
                    className="w-10 h-10 rounded-lg border-2 border-gray-300 cursor-pointer"
                    title="Custom color"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="auto_generate"
                  checked={templateForm.auto_generate}
                  onChange={(e) => handleAutoGenerateToggle(e.target.checked)}
                  className="w-4 h-4 text-red-600 border-gray-300 rounded focus:ring-red-500"
                />
                <label htmlFor="auto_generate" className="text-sm font-medium text-gray-900">
                  Auto-generate sessions 30 days in advance
                </label>
              </div>

              <div className="flex gap-3 pt-4 border-t">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors"
                >
                  {loading ? 'Saving...' : (editingTemplate ? 'Update Template' : 'Create Template')}
                </button>
                <button
                  type="button"
                  onClick={closeTemplateModal}
                  className="flex-1 bg-gray-200 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Auto-Generate Confirmation Modal */}
      {showAutoGenerateConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Confirm Auto-Generation</h3>
            <p className="text-gray-700 mb-6">
              Sessions will auto-generate 30 days in advance and keep rolling to stay 30 days in advance. This means the system will automatically create sessions based on this template, ensuring you always have sessions scheduled for the next 30 days.
            </p>
            <div className="flex gap-3">
              <button
                onClick={confirmAutoGenerate}
                className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
              >
                Confirm
              </button>
              <button
                onClick={() => setShowAutoGenerateConfirm(false)}
                className="flex-1 bg-gray-200 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ScheduleTemplates;
