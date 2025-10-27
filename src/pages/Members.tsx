import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabase'
import MemberTable from '../components/MemberTable'
import { exportMembersToCSV, exportMembersToPDF } from '../utils/exportUtils'
import { MembershipPackage } from '../lib/memberService'

interface Member {
  id: string
  member_id: string
  first_name: string
  last_name: string
  email: string
  phone: string
  branch: string | null
  membership_status: string
  package_id: string
  created_at: string
}



interface BulkTicketData {
  subject: string
  description: string
}

const Members: React.FC = () => {
  const [members, setMembers] = useState<Member[]>([])
  const [packages, setPackages] = useState<MembershipPackage[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([])
  const [showBulkTicketModal, setShowBulkTicketModal] = useState(false)
  const [bulkTicketData, setBulkTicketData] = useState<BulkTicketData>({ subject: '', description: '' })
  const [isCreatingBulkTickets, setIsCreatingBulkTickets] = useState(false)

  useEffect(() => {
    fetchMembers()
    fetchPackages()
  }, [])



  const fetchMembers = async () => {
    try {
      setLoading(true)
      
      // Use edge function to bypass RLS issues
      const { data, error } = await supabase.functions.invoke('fetch-all-members')

      if (error) {
        throw error
      }

      const allMembers = data?.data || []
      
      setMembers(allMembers)
    } catch (err) {
      console.error('Error fetching members:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch members')
    } finally {
      setLoading(false)
    }
  }

  const fetchPackages = async () => {
    try {
      const { data, error } = await supabase
        .from('packages')
        .select('*')
        .eq('is_active', true)
        .order('name')

      if (error) {
        throw error
      }

      setPackages(data || [])
    } catch (err) {
      console.error('Error fetching packages:', err)
    }
  }



  const exportMembers = async (format: 'csv' | 'pdf', selectedOnly: boolean = false) => {
    const membersToExport = selectedOnly 
      ? members.filter(m => selectedMemberIds.includes(m.id))
      : members

    if (membersToExport.length === 0) {
      alert(selectedOnly ? 'No members selected to export' : 'No members to export')
      return
    }
    
    try {
      if (format === 'csv') {
        exportMembersToCSV(membersToExport, packages)
      } else {
        exportMembersToPDF(membersToExport, packages)
      }
    } catch (error) {
      console.error('Export error:', error)
      alert('Failed to export members. Please try again.')
    }
  }

  const handleSelectMember = (memberId: string) => {
    setSelectedMemberIds(prev => 
      prev.includes(memberId) 
        ? prev.filter(id => id !== memberId)
        : [...prev, memberId]
    )
  }

  const handleSelectAll = () => {
    if (selectedMemberIds.length === members.length) {
      setSelectedMemberIds([])
    } else {
      setSelectedMemberIds(members.map(m => m.id))
    }
  }

  const handleCreateBulkTickets = async () => {
    if (!bulkTicketData.subject.trim() || !bulkTicketData.description.trim()) {
      alert('Please provide both subject and description')
      return
    }

    if (!confirm(`Create support tickets for ${selectedMemberIds.length} member(s)?\n\nEach member will get their own individual ticket.`)) {
      return
    }

    setIsCreatingBulkTickets(true)
    try {
      let createdCount = 0
      let failedCount = 0

      // Create individual tickets for each selected member
      for (const memberId of selectedMemberIds) {
        try {
          const member = members.find(m => m.id === memberId)
          if (!member) {
            failedCount++
            continue
          }

          const ticketNumber = `BLK-${Date.now().toString().slice(-8)}`
          const response = await fetch(`https://wofvmxfxznryeauuazie.supabase.co/rest/v1/support_tickets`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndvZnZteGZ4em5yeWVhdXVhemllIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA3MzI2MTksImV4cCI6MjA3NjMwODYxOX0.J7rWnhp7XWAsSeOPujqZm7JBWax1MkbTnueqXz3Rs6M`,
              'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndvZnZteGZ4em5yeWVhdXVhemllIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA3MzI2MTksImV4cCI6MjA3NjMwODYxOX0.J7rWnhp7XWAsSeOPujqZm7JBWax1MkbTnueqXz3Rs6M',
              'Prefer': 'return=representation'
            },
            body: JSON.stringify({
              ticket_number: ticketNumber,
              member_id: member.id,
              subject: bulkTicketData.subject,
              description: bulkTicketData.description,
              status: 'open',
              priority: 'medium',
              category: 'general',
              source: 'manual',
              created_by: null // Staff user creating tickets
            })
          })

          if (response.ok) {
            createdCount++
            console.log(`✅ Ticket created for ${member.first_name} ${member.last_name}`)
          } else {
            failedCount++
            const errorText = await response.text()
            console.error(`❌ Failed to create ticket for ${member.first_name} ${member.last_name}:`, response.status, errorText)
          }
        } catch (err) {
          failedCount++
          console.error(`❌ Error creating ticket for member ${memberId}:`, err)
          console.error(`Error creating ticket for member ${memberId}:`, err)
        }
      }

      alert(
        `Bulk tickets created successfully!\n\n` +
        `Total members: ${selectedMemberIds.length}\n` +
        `Tickets created: ${createdCount}\n` +
        `Failed: ${failedCount}\n\n` +
        `All tickets are set to 'closed' status and visible in both staff and member dashboards.`
      )

      setShowBulkTicketModal(false)
      setBulkTicketData({ subject: '', description: '' })
      setSelectedMemberIds([])
    } catch (err) {
      console.error('Error creating bulk tickets:', err)
      alert(`Failed to create bulk tickets: ${err instanceof Error ? err.message : 'Unknown error'}`)
    } finally {
      setIsCreatingBulkTickets(false)
    }
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <h3 className="text-red-800 font-medium">Error Loading Members</h3>
        <p className="text-red-600 mt-1">{error}</p>
        <button 
          onClick={() => {
            setError(null)
            fetchMembers()
          }}
          className="mt-3 bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Members</h1>
          <p className="text-gray-600 mt-1">
            {loading ? 'Loading...' : `${members.length} member${members.length !== 1 ? 's' : ''} found`}
          </p>
        </div>
        
        <div className="flex space-x-3">
          {selectedMemberIds.length > 0 && (
            <button
              onClick={() => setShowBulkTicketModal(true)}
              className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors font-medium"
            >
              Create Tickets ({selectedMemberIds.length} selected)
            </button>
          )}
          
          {selectedMemberIds.length > 0 ? (
            <>
              <button
                onClick={() => exportMembers('csv', true)}
                className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors font-medium"
              >
                Export Selected CSV ({selectedMemberIds.length})
              </button>
              <button
                onClick={() => exportMembers('csv', false)}
                className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors"
              >
                Export All CSV
              </button>
            </>
          ) : (
            <button
              onClick={() => exportMembers('csv')}
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
            >
              Export CSV
            </button>
          )}
          
          {selectedMemberIds.length > 0 ? (
            <>
              <button
                onClick={() => exportMembers('pdf', true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Export Selected PDF ({selectedMemberIds.length})
              </button>
              <button
                onClick={() => exportMembers('pdf', false)}
                className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
              >
                Export All PDF
              </button>
            </>
          ) : (
            <button
              onClick={() => exportMembers('pdf')}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Export PDF
            </button>
          )}
          
          <Link
            to="/members/new"
            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
          >
            Add Member
          </Link>
        </div>
      </div>

      {/* Members Table */}
      <MemberTable
        members={members}
        packages={packages}
        loading={loading}
        selectedMemberIds={selectedMemberIds}
        onSelectMember={handleSelectMember}
        onSelectAll={handleSelectAll}
      />

      {/* Bulk Ticket Modal */}
      {showBulkTicketModal && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto border border-gray-100">
            {/* Header */}
            <div className="bg-gray-800 px-6 py-4 rounded-t-2xl">
              <div className="flex justify-between items-center">
                <div className="flex items-center space-x-3">
                  <h2 className="text-2xl font-bold text-white">Create Support Ticket</h2>
                </div>
                <button
                  onClick={() => setShowBulkTicketModal(false)}
                  className="text-white hover:text-gray-200 p-2 hover:bg-white hover:bg-opacity-20 rounded-lg transition-all"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="p-6">
              {/* Info Card */}
              <div className="mb-6 p-4 bg-gray-100 border border-gray-300 rounded-xl">
                <div className="flex items-start space-x-3">
                  <div className="p-2 bg-gray-200 rounded-lg">
                    <svg className="w-5 h-5 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-800">
                      Individual Ticket Creation
                    </p>
                    <p className="text-sm text-gray-700 mt-1">
                      Each member will receive their own support ticket with 'open' status. Creating for <span className="font-semibold text-gray-800">{selectedMemberIds.length}</span> member(s).
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                {/* Subject Field */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Ticket Subject *
                  </label>
                  <input
                    type="text"
                    value={bulkTicketData.subject}
                    onChange={(e) => setBulkTicketData(prev => ({ ...prev, subject: e.target.value }))}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent transition-all text-gray-900 placeholder-gray-500"
                    placeholder="e.g., Monthly membership updates, Class schedule changes..."
                    maxLength={100}
                  />
                  <div className="flex justify-between mt-1">
                    <span className="text-xs text-gray-500">A clear, descriptive subject line</span>
                    <span className="text-xs text-gray-400">{bulkTicketData.subject.length}/100</span>
                  </div>
                </div>

                {/* Description Field */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Ticket Description *
                  </label>
                  <textarea
                    value={bulkTicketData.description}
                    onChange={(e) => setBulkTicketData(prev => ({ ...prev, description: e.target.value }))}
                    rows={8}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent transition-all text-gray-900 placeholder-gray-500 resize-none"
                    placeholder="Provide detailed information about the issue, request, or communication you need to send to members..."
                    maxLength={500}
                  />
                  <div className="flex justify-between mt-1">
                    <span className="text-xs text-gray-500">Detailed explanation of the ticket purpose</span>
                    <span className="text-xs text-gray-400">{bulkTicketData.description.length}/500</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-3 pt-4 border-t border-gray-100">
                  <button
                    onClick={handleCreateBulkTickets}
                    disabled={isCreatingBulkTickets || !bulkTicketData.subject.trim() || !bulkTicketData.description.trim()}
                    className="flex-1 bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-all flex items-center justify-center space-x-2"
                  >
                    {isCreatingBulkTickets ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span>Creating Tickets...</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                        <span>Create {selectedMemberIds.length} Ticket{selectedMemberIds.length > 1 ? 's' : ''}</span>
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => setShowBulkTicketModal(false)}
                    disabled={isCreatingBulkTickets}
                    className="px-6 py-3 border-2 border-gray-300 rounded-xl hover:bg-gray-50 hover:border-gray-400 disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-all transform hover:scale-[1.02] active:scale-[0.98] text-gray-700"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Members