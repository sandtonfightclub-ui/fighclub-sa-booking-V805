import React, { useState, useEffect } from 'react'
import { supabase } from '../supabase'
import { Mail, Edit, Plus, Save, X, Eye, EyeOff, AlertCircle, CheckCircle } from 'lucide-react'

interface EmailTemplate {
  id: string
  template_name: string
  description?: string
  subject: string
  html_content: string
  text_content: string
  variables: string[]
  is_active: boolean
  created_at: string
  updated_at: string
}

interface EmailLog {
  id: string
  recipient_email: string
  recipient_name?: string
  email_type: string
  subject: string
  status: string
  sent_at: string
  bypass_mode: boolean
  template_used?: string
}

const Admin: React.FC = () => {
  const [templates, setTemplates] = useState<EmailTemplate[]>([])
  const [emailLogs, setEmailLogs] = useState<EmailLog[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'templates' | 'logs'>('templates')
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [previewMode, setPreviewMode] = useState<'html' | 'text'>('html')

  // Load data on component mount
  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)

      // Load email templates
      const { data: templatesData, error: templatesError } = await supabase
        .from('email_templates')
        .select('*')
        .order('template_name')

      if (templatesError) throw templatesError
      setTemplates(templatesData || [])

      // Load recent email logs
      const { data: logsData, error: logsError } = await supabase
        .from('email_logs')
        .select('*')
        .order('sent_at', { ascending: false })
        .limit(50)

      if (logsError) throw logsError
      setEmailLogs(logsData || [])

    } catch (err) {
      console.error('Error loading admin data:', err)
      setError('Failed to load admin data. Please check your permissions.')
    } finally {
      setLoading(false)
    }
  }

  const handleSaveTemplate = async (template: Partial<EmailTemplate>) => {
    try {
      setError(null)
      setSuccess(null)

      if (isCreating) {
        // Create new template
        const { error } = await supabase
          .from('email_templates')
          .insert({
            template_name: template.template_name,
            description: template.description,
            subject: template.subject,
            html_content: template.html_content,
            text_content: template.text_content,
            variables: template.variables,
            is_active: template.is_active ?? true
          })

        if (error) throw error
        setSuccess('Template created successfully!')
      } else {
        // Update existing template
        const { error } = await supabase
          .from('email_templates')
          .update({
            description: template.description,
            subject: template.subject,
            html_content: template.html_content,
            text_content: template.text_content,
            variables: template.variables,
            is_active: template.is_active,
            updated_at: new Date().toISOString()
          })
          .eq('id', template.id)

        if (error) throw error
        setSuccess('Template updated successfully!')
      }

      // Reload data and close editor
      await loadData()
      setEditingTemplate(null)
      setIsCreating(false)

    } catch (err) {
      console.error('Error saving template:', err)
      setError('Failed to save template. Please try again.')
    }
  }

  const handleDeleteTemplate = async (templateId: string) => {
    if (!confirm('Are you sure you want to delete this template?')) return

    try {
      setError(null)
      const { error } = await supabase
        .from('email_templates')
        .delete()
        .eq('id', templateId)

      if (error) throw error
      setSuccess('Template deleted successfully!')
      await loadData()
    } catch (err) {
      console.error('Error deleting template:', err)
      setError('Failed to delete template. Please try again.')
    }
  }

  const handleToggleActive = async (template: EmailTemplate) => {
    try {
      setError(null)
      const { error } = await supabase
        .from('email_templates')
        .update({ 
          is_active: !template.is_active,
          updated_at: new Date().toISOString()
        })
        .eq('id', template.id)

      if (error) throw error
      await loadData()
    } catch (err) {
      console.error('Error toggling template status:', err)
      setError('Failed to update template status.')
    }
  }

  const renderTemplateEditor = () => {
    if (!editingTemplate && !isCreating) return null

    const template = editingTemplate || {
      id: '',
      template_name: '',
      description: '',
      subject: '',
      html_content: '',
      text_content: '',
      variables: [],
      is_active: true,
      created_at: '',
      updated_at: ''
    }

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold text-gray-900">
                {isCreating ? 'Create New Template' : `Edit Template: ${template.template_name}`}
              </h3>
              <button
                onClick={() => {
                  setEditingTemplate(null)
                  setIsCreating(false)
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
          </div>

          <div className="p-6 overflow-y-auto max-h-[70vh]">
            <div className="space-y-4">
              {/* Template Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Template Name {isCreating && '*'}
                </label>
                <input
                  type="text"
                  value={template.template_name}
                  onChange={(e) => setEditingTemplate({ ...template, template_name: e.target.value })}
                  disabled={!isCreating}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent disabled:bg-gray-100"
                  placeholder="e.g., member_welcome"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <input
                  type="text"
                  value={template.description || ''}
                  onChange={(e) => setEditingTemplate({ ...template, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  placeholder="Brief description of this template"
                />
              </div>

              {/* Subject */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Subject *
                </label>
                <input
                  type="text"
                  value={template.subject}
                  onChange={(e) => setEditingTemplate({ ...template, subject: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  placeholder="Welcome to FightClub SA, {{member_first_name}}!"
                />
              </div>

              {/* Variables */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Available Variables
                </label>
                <input
                  type="text"
                  value={template.variables.join(', ')}
                  onChange={(e) => setEditingTemplate({ 
                    ...template, 
                    variables: e.target.value.split(',').map(v => v.trim()).filter(v => v) 
                  })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  placeholder="member_first_name, member_last_name, package_name"
                />
                <p className="text-sm text-gray-500 mt-1">
                  Comma-separated list of variables that can be used in templates (e.g., {'{'}{'{'} member_first_name {'}'}{'}'})
                </p>
              </div>

              {/* Content Editor Tabs */}
              <div>
                <div className="flex space-x-4 mb-4">
                  <button
                    onClick={() => setPreviewMode('html')}
                    className={`px-4 py-2 rounded-lg font-medium ${
                      previewMode === 'html'
                        ? 'bg-red-600 text-white'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    HTML Content
                  </button>
                  <button
                    onClick={() => setPreviewMode('text')}
                    className={`px-4 py-2 rounded-lg font-medium ${
                      previewMode === 'text'
                        ? 'bg-red-600 text-white'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    Text Content
                  </button>
                </div>

                {previewMode === 'html' ? (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      HTML Content *
                    </label>
                    <textarea
                      value={template.html_content}
                      onChange={(e) => setEditingTemplate({ ...template, html_content: e.target.value })}
                      rows={12}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent font-mono text-sm"
                      placeholder="<html><body>Welcome {{member_first_name}}!</body></html>"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Text Content *
                    </label>
                    <textarea
                      value={template.text_content}
                      onChange={(e) => setEditingTemplate({ ...template, text_content: e.target.value })}
                      rows={12}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent font-mono text-sm"
                      placeholder="Welcome {{member_first_name}}!\n\nYour membership details...\n"
                    />
                  </div>
                )}
              </div>

              {/* Active Status */}
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={template.is_active}
                  onChange={(e) => setEditingTemplate({ ...template, is_active: e.target.checked })}
                  className="w-4 h-4 text-red-600 rounded focus:ring-red-500"
                />
                <label htmlFor="is_active" className="text-sm font-medium text-gray-700">
                  Template is active
                </label>
              </div>
            </div>
          </div>

          <div className="p-6 border-t border-gray-200 flex justify-end space-x-3">
            <button
              onClick={() => {
                setEditingTemplate(null)
                setIsCreating(false)
              }}
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={() => handleSaveTemplate(template)}
              disabled={!template.template_name || !template.subject || !template.html_content || !template.text_content}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center space-x-2"
            >
              <Save className="w-4 h-4" />
              <span>{isCreating ? 'Create Template' : 'Save Changes'}</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Loading Admin Panel...</h2>
          <p className="text-gray-600">Setting up email management interface</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="container mx-auto px-4 py-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <img 
                src="/media/logo.png" 
                alt="Fight Club SA Logo" 
                className="h-12 w-auto"
              />
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Admin Portal</h1>
                <p className="text-gray-600 mt-1">Manage email templates and view email logs</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Mail className="w-6 h-6 text-red-600" />
              <span className="text-sm text-gray-500">FightClub SA Email Management</span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border-b border-gray-200">
        <div className="container mx-auto px-4">
          <nav className="flex space-x-8">
            <button
              onClick={() => setActiveTab('templates')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'templates'
                  ? 'border-red-500 text-red-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Email Templates ({templates.length})
            </button>
            <button
              onClick={() => setActiveTab('logs')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'logs'
                  ? 'border-red-500 text-red-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Email Logs ({emailLogs.length})
            </button>
          </nav>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto px-4 py-8">
        {/* Error/Success Messages */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-center space-x-2">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
            <span className="text-red-700">{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4 flex items-center space-x-2">
            <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
            <span className="text-green-700">{success}</span>
          </div>
        )}

        {/* Templates Tab */}
        {activeTab === 'templates' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Email Templates</h2>
              <button
                onClick={() => setIsCreating(true)}
                className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 flex items-center space-x-2"
              >
                <Plus className="w-4 h-4" />
                <span>New Template</span>
              </button>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Template Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Subject
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Variables
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {templates.map((template) => (
                      <tr key={template.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">{template.template_name}</div>
                            {template.description && (
                              <div className="text-sm text-gray-500">{template.description}</div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-gray-900 max-w-xs truncate">{template.subject}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap gap-1">
                            {template.variables.slice(0, 3).map((variable) => (
                              <span
                                key={variable}
                                className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                              >
                                {variable}
                              </span>
                            ))}
                            {template.variables.length > 3 && (
                              <span className="text-xs text-gray-500">+{template.variables.length - 3} more</span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <button
                            onClick={() => handleToggleActive(template)}
                            className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                              template.is_active
                                ? 'bg-green-100 text-green-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}
                          >
                            {template.is_active ? 'Active' : 'Inactive'}
                          </button>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => setEditingTemplate(template)}
                              className="text-red-600 hover:text-red-900"
                              title="Edit template"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteTemplate(template.id)}
                              className="text-red-600 hover:text-red-900"
                              title="Delete template"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {templates.length === 0 && (
                <div className="text-center py-12">
                  <Mail className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No email templates</h3>
                  <p className="mt-1 text-sm text-gray-500">Get started by creating your first email template.</p>
                  <div className="mt-6">
                    <button
                      onClick={() => setIsCreating(true)}
                      className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 flex items-center space-x-2 mx-auto"
                    >
                      <Plus className="w-4 h-4" />
                      <span>New Template</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Email Logs Tab */}
        {activeTab === 'logs' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Email Logs</h2>
              <button
                onClick={loadData}
                className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700"
              >
                Refresh
              </button>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Recipient
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Subject
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Type
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Sent Date
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {emailLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">{log.recipient_email}</div>
                            {log.recipient_name && (
                              <div className="text-sm text-gray-500">{log.recipient_name}</div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-gray-900 max-w-xs truncate">{log.subject}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            {log.email_type}
                          </span>
                          {log.bypass_mode && (
                            <span className="ml-1 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                              Bypass
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                              log.status === 'simulated_sent'
                                ? 'bg-green-100 text-green-800'
                                : log.status === 'sent'
                                ? 'bg-green-100 text-green-800'
                                : log.status === 'failed'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-yellow-100 text-yellow-800'
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(log.sent_at).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {emailLogs.length === 0 && (
                <div className="text-center py-12">
                  <Mail className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No email logs</h3>
                  <p className="mt-1 text-sm text-gray-500">Email sending activity will appear here.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Template Editor Modal */}
      {renderTemplateEditor()}
    </div>
  )
}

export default Admin
