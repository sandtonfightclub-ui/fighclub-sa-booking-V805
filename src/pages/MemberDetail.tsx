import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../supabase'
import MemberProfile from '../components/MemberProfile'
import MemberInvoices from '../components/MemberInvoices'
import MemberActions from '../components/MemberActions'
import MemberHistory from '../components/MemberHistory'
import LoadingSpinner from '../components/LoadingSpinner'
import { MembershipPackage } from '../lib/memberService'

interface Ticket {
  id: string;
  ticket_number: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  created_at: string;
  updated_at: string;
}

interface TicketResponse {
  id: string;
  ticket_id: string;
  staff_id?: string;
  content: string;
  is_internal: boolean;
  author_name?: string;
  author_email?: string;
  is_customer_response: boolean;
  sent_via_email: boolean;
  created_at: string;
  updated_at: string;
}

interface Member {
  id: string
  member_id: string
  first_name: string
  last_name: string
  email: string
  phone: string
  branch: string
  id_passport_number: string
  date_of_birth: string
  first_billing_date: string
  last_billing_date: string
  package_id: string
  membership_status: string
  status: string
  freeze_start_date?: string
  freeze_end_date?: string
  cancellation_date?: string
  wordpress_user_id?: number
  wordpress_roles?: string[]
  created_at: string
  updated_at: string
}

interface Invoice {
  id: string
  member_id: string
  invoice_number: string
  amount: number
  due_date: string
  status: string
  notes: string
  package_id: string
  created_at: string
  updated_at: string
}

const MemberDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [member, setMember] = useState<Member | null>(null)
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [packages, setPackages] = useState<MembershipPackage[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'profile' | 'invoices' | 'history' | 'support'>('profile')
  
  // Support ticket states
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [showCreateTicketModal, setShowCreateTicketModal] = useState(false)
  const [newTicket, setNewTicket] = useState({ 
    subject: '', 
    description: '', 
    priority: 'medium' as 'low' | 'medium' | 'high'
  })
  const [ticketsLoading, setTicketsLoading] = useState(false)
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null)
  const [showTicketDetailModal, setShowTicketDetailModal] = useState(false)
  const [ticketResponses, setTicketResponses] = useState<TicketResponse[]>([])
  const [newReply, setNewReply] = useState('')
  const [responsesLoading, setResponsesLoading] = useState(false)
  const [isSubmittingReply, setIsSubmittingReply] = useState(false)

  useEffect(() => {
    console.log('MemberDetail useEffect triggered with ID:', id)
    if (id) {
      setLoading(true)
      setError(null)
      
      // Fetch data sequentially to better track errors
      const loadData = async () => {
        try {
          await fetchMemberDetails()
          await fetchMemberInvoices()
          await fetchPackages()
        } catch (err) {
          console.error('Error in loadData:', err)
        }
      }
      
      loadData()
    } else {
      console.error('No member ID provided')
      setError('No member ID provided')
      setLoading(false)
    }
  }, [id])

  // Fetch tickets when support tab is accessed
  useEffect(() => {
    if (activeTab === 'support' && member?.id) {
      fetchTickets()
    }
  }, [activeTab, member?.id])

  const fetchMemberDetails = async () => {
    try {
      console.log('Fetching member details for ID:', id)
      
      // Use edge function to fetch member details
      const { data, error } = await supabase.functions.invoke('get-member-details', {
        body: { member_id: id }
      })

      console.log('Edge function response:', { data, error })

      if (error) {
        console.error('Edge function error:', error)
        throw new Error(`Failed to fetch member: ${error.message}`)
      }

      if (!data || !data.data) {
        console.warn('No member found with ID:', id)
        throw new Error('Member not found')
      }

      console.log('Member data loaded successfully:', data.data)
      setMember(data.data)
    } catch (err) {
      console.error('Error fetching member:', err)
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch member details'
      console.error('Setting error state:', errorMessage)
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const fetchMemberInvoices = async () => {
    try {
      console.log('Fetching invoices for member ID:', id)
      
      // Use edge function to fetch invoices
      const { data, error } = await supabase.functions.invoke('get-member-invoices', {
        body: { member_id: id }
      })

      console.log('Invoice query response:', { data, error })

      if (error) {
        console.error('Error fetching invoices:', error)
        // Don't throw error for invoices, just log it
        setInvoices([])
        return
      }

      setInvoices(data?.data || [])
      console.log('Invoices loaded:', data?.data?.length || 0)
    } catch (err) {
      console.error('Error fetching invoices:', err)
      setInvoices([])
    }
  }

  const fetchPackages = async () => {
    try {
      console.log('Fetching membership packages')
      
      const { data, error } = await supabase
        .from('packages')
        .select('*')
        .order('name')

      console.log('Packages query response:', { data, error })

      if (error) {
        console.error('Error fetching packages:', error)
        // Don't throw error for packages, just log it
        setPackages([])
        return
      }

      setPackages(data || [])
      console.log('Packages loaded:', data?.length || 0)
    } catch (err) {
      console.error('Error fetching packages:', err)
      setPackages([])
    }
  }

  const handleMemberUpdate = () => {
    fetchMemberDetails()
    fetchMemberInvoices()
  }

  const handleInvoiceUpdate = () => {
    fetchMemberInvoices()
  }

  const downloadStatement = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('pdf-statement-generator', {
        body: { member_id: id }
      });

      if (error) {
        console.error('Statement generation error:', error);
        throw new Error(error.message || 'Failed to generate statement');
      }

      // The edge function returns HTML content
      const htmlContent = data?.html || data;

      // Open the HTML statement in a new window for printing
      const newWindow = window.open('', '_blank');
      if (newWindow && htmlContent) {
        newWindow.document.write(htmlContent);
        newWindow.document.close();
      }
    } catch (err) {
      console.error('Error generating statement:', err);
      alert('Failed to generate statement');
    }
  }

  // Support ticket functions
  const fetchTickets = async () => {
    if (!member?.id) return
    
    try {
      setTicketsLoading(true)
      const { data, error } = await supabase
        .from('support_tickets')
        .select('*')
        .eq('member_id', member.id)
        .order('created_at', { ascending: false })

      if (error) throw error
      setTickets(data || [])
    } catch (err: any) {
      console.error('Error fetching tickets:', err)
    } finally {
      setTicketsLoading(false)
    }
  }

  const createTicket = async () => {
    if (!member?.id || !newTicket.subject.trim() || !newTicket.description.trim()) {
      alert('Please fill in all fields')
      return
    }

    try {
      const ticketNumber = `STF-${Date.now().toString().slice(-8)}`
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
          subject: newTicket.subject,
          description: newTicket.description,
          status: 'open',
          priority: newTicket.priority,
          category: 'general',
          source: 'manual',
          created_by: null
        })
      })

      if (response.ok) {
        setShowCreateTicketModal(false)
        setNewTicket({ subject: '', description: '', priority: 'medium' })
        fetchTickets()
        alert(`✅ Support ticket #${ticketNumber} created successfully!`)
      } else {
        const errorText = await response.text()
        console.error('❌ Failed to create ticket:', response.status, errorText)
        alert('❌ Failed to create ticket. Please try again.')
      }
    } catch (err: any) {
      console.error('Error creating ticket:', err)
      alert('❌ Failed to create ticket. Please check your connection and try again.')
    }
  }

  // Fetch ticket responses for conversation view
  const fetchTicketResponses = async (ticketId: string) => {
    try {
      setResponsesLoading(true)
      const { data, error } = await supabase
        .from('support_ticket_responses')
        .select('*')
        .eq('ticket_id', ticketId)
        .order('created_at', { ascending: true })

      if (error) throw error
      setTicketResponses(data || [])
    } catch (err: any) {
      console.error('Error fetching ticket responses:', err)
      setTicketResponses([])
    } finally {
      setResponsesLoading(false)
    }
  }

  // Add reply to ticket
  const addTicketReply = async () => {
    if (!selectedTicket?.id || !newReply.trim()) {
      alert('Please enter a reply message')
      return
    }

    try {
      setIsSubmittingReply(true)
      const response = await fetch(`https://wofvmxfxznryeauuazie.supabase.co/rest/v1/support_ticket_responses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndvZnZteGZ4em5yeWVhdXVhemllIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA3MzI2MTksImV4cCI6MjA3NjMwODYxOX0.J7rWnhp7XWAsSeOPujqZm7JBWax1MkbTnueqXz3Rs6M`,
          'apikey': `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndvZnZteGZ4em5yeWVhdXVhemllIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA3MzI2MTksImV4cCI6MjA3NjMwODYxOX0.J7rWnhp7XWAsSeOPujqZm7JBWax1MkbTnueqXz3Rs6M`,
          'Prefer': 'return=representation'
        },
        body: JSON.stringify({
          ticket_id: selectedTicket.id,
          content: newReply,
          is_internal: false,
          author_name: 'Staff',
          is_customer_response: false,
          sent_via_email: false
        })
      })

      if (response.ok) {
        setNewReply('')
        fetchTicketResponses(selectedTicket.id)
        // Update ticket status to 'pending' when staff replies
        updateTicketStatus(selectedTicket.id, 'pending')
      } else {
        const errorText = await response.text()
        console.error('❌ Failed to add reply:', response.status, errorText)
        alert('❌ Failed to add reply. Please try again.')
      }
    } catch (err: any) {
      console.error('Error adding reply:', err)
      alert('❌ Failed to add reply. Please check your connection and try again.')
    } finally {
      setIsSubmittingReply(false)
    }
  }

  // Update ticket status
  const updateTicketStatus = async (ticketId: string, newStatus: string) => {
    try {
      const response = await fetch(`https://wofvmxfxznryeauuazie.supabase.co/rest/v1/support_tickets?id=eq.${ticketId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndvZnZteGZ4em5yeWVhdXVhemllIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA3MzI2MTksImV4cCI6MjA3NjMwODYxOX0.J7rWnhp7XWAsSeOPujqZm7JBWax1MkbTnueqXz3Rs6M`,
          'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndvZnZteGZ4em5yeWVhdXVhemllIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA3MzI2MTksImV4cCI6MjA3NjMwODYxOX0.J7rWnhp7XWAsSeOPujqZm7JBWax1MkbTnueqXz3Rs6M'
        },
        body: JSON.stringify({
          status: newStatus,
          updated_at: new Date().toISOString()
        })
      })

      if (response.ok) {
        fetchTickets() // Refresh tickets list
        if (selectedTicket && selectedTicket.id === ticketId) {
          setSelectedTicket(prev => prev ? { ...prev, status: newStatus } : null)
        }
      } else {
        console.error('Failed to update ticket status')
      }
    } catch (err: any) {
      console.error('Error updating ticket status:', err)
    }
  }

  // Update ticket priority
  const updateTicketPriority = async (ticketId: string, newPriority: string) => {
    try {
      const response = await fetch(`https://wofvmxfxznryeauuazie.supabase.co/rest/v1/support_tickets?id=eq.${ticketId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndvZnZteGZ4em5yeWVhdXVhemllIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA3MzI2MTksImV4cCI6MjA3NjMwODYxOX0.J7rWnhp7XWAsSeOPujqZm7JBWax1MkbTnueqXz3Rs6M`,
          'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndvZnZteGZ4em5yeWVhdXVhemllIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA3MzI2MTksImV4cCI6MjA3NjMwODYxOX0.J7rWnhp7XWAsSeOPujqZm7JBWax1MkbTnueqXz3Rs6M'
        },
        body: JSON.stringify({
          priority: newPriority,
          updated_at: new Date().toISOString()
        })
      })

      if (response.ok) {
        fetchTickets() // Refresh tickets list
        if (selectedTicket && selectedTicket.id === ticketId) {
          setSelectedTicket(prev => prev ? { ...prev, priority: newPriority } : null)
        }
      } else {
        console.error('Failed to update ticket priority')
      }
    } catch (err: any) {
      console.error('Error updating ticket priority:', err)
    }
  }

  // Open ticket detail view
  const openTicketDetail = (ticket: Ticket) => {
    setSelectedTicket(ticket)
    setShowTicketDetailModal(true)
    fetchTicketResponses(ticket.id)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-yellow-600'
      case 'pending': return 'bg-green-600'
      case 'resolved': return 'bg-green-600'
      case 'closed': return 'bg-gray-600'
      default: return 'bg-gray-600'
    }
  }

  const getStatusDisplay = (status: string) => {
    switch (status) {
      case 'open': return 'In Progress'
      case 'pending': return 'Agent Responded'
      case 'resolved': return 'Resolved'
      case 'closed': return 'Closed'
      default: return status
    }
  }



  if (loading) {
    return <LoadingSpinner />
  }

  if (error || (!loading && !member)) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <h3 className="text-red-800 font-medium">Error Loading Member</h3>
        <p className="text-red-600 mt-1">{error || 'Member not found'}</p>
        <div className="mt-2 text-sm text-red-500">
          <p>Member ID: {id}</p>
          <p>Check the browser console for more details</p>
        </div>
        <div className="mt-4 space-x-3">
          <button 
            onClick={() => navigate('/members')}
            className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700"
          >
            Back to Members
          </button>
          <button 
            onClick={() => {
              setError(null)
              setLoading(true)
              if (id) {
                fetchMemberDetails()
                fetchMemberInvoices()
                fetchPackages()
              }
            }}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  const currentPackage = packages.find(p => p.id === member.package_id)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <button 
            onClick={() => navigate('/members')}
            className="text-gray-600 hover:text-gray-900 mb-2 flex items-center"
          >
            ← Back to Members
          </button>
          <h1 className="text-2xl font-bold text-gray-900">
            {member.first_name} {member.last_name}
          </h1>
          <p className="text-gray-600">Member ID: {member.member_id}</p>
        </div>
        
        <div className="flex space-x-3">
          <button
            onClick={downloadStatement}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Download Statement
          </button>
          <MemberActions 
            member={member}
            packages={packages}
            onUpdate={handleMemberUpdate}
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { key: 'profile', label: 'Profile' },
            { key: 'invoices', label: `Invoices (${invoices.length})` },
            { key: 'history', label: 'History' },
            { key: 'support', label: 'Support Tickets' }
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.key
                  ? 'border-red-500 text-red-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'profile' && (
          <MemberProfile 
            member={member}
            currentPackage={currentPackage}
            packages={packages}
            onUpdate={handleMemberUpdate}
          />
        )}
        
        {activeTab === 'invoices' && (
          <MemberInvoices 
            invoices={invoices}
            packages={packages}
            memberId={member.id}
            memberEmail={member.email}
            packageId={member.package_id}
            onUpdate={handleInvoiceUpdate}
          />
        )}
        
        {activeTab === 'history' && (
          <MemberHistory 
            memberId={member.id}
            packages={packages}
          />
        )}
        
        {activeTab === 'support' && (
          <div className="space-y-6">
            {/* Header with Create Ticket Button */}
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-medium text-gray-900">Support Tickets</h3>
              <button
                onClick={() => setShowCreateTicketModal(true)}
                className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Create Ticket
              </button>
            </div>

            {/* Tickets List */}
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
              {ticketsLoading ? (
                <div className="p-8 text-center">
                  <div className="animate-spin h-8 w-8 border-4 border-gray-300 border-t-red-600 rounded-full mx-auto"></div>
                  <p className="mt-2 text-gray-500">Loading tickets...</p>
                </div>
              ) : tickets.length === 0 ? (
                <div className="p-8 text-center">
                  <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p className="text-gray-500">No support tickets yet</p>
                  <p className="text-sm text-gray-400 mt-1">Create a ticket to start communicating with this member</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-200">
                  {tickets.map((ticket) => (
                    <div key={ticket.id} className="p-6 hover:bg-gray-50 transition-colors">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h4 className="font-medium text-gray-900">{ticket.subject}</h4>
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium text-white ${getStatusColor(ticket.status)}`}>
                              {getStatusDisplay(ticket.status)}
                            </span>
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                              {ticket.priority}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 mb-2">{ticket.description}</p>
                          <div className="flex items-center gap-4 text-xs text-gray-500">
                            <span>#{ticket.ticket_number}</span>
                            <span>Created: {new Date(ticket.created_at).toLocaleDateString()}</span>
                            <span>Updated: {new Date(ticket.updated_at).toLocaleDateString()}</span>
                          </div>
                        </div>
                        <div className="flex gap-2 ml-4">
                          <button
                            onClick={() => openTicketDetail(ticket)}
                            className="bg-blue-600 text-white px-3 py-1.5 rounded text-xs hover:bg-blue-700 transition-colors"
                          >
                            View & Reply
                          </button>
                          <select
                            value={ticket.status}
                            onChange={(e) => updateTicketStatus(ticket.id, e.target.value)}
                            className="text-xs border border-gray-300 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-red-500"
                          >
                            <option value="open">Open</option>
                            <option value="pending">Pending</option>
                            <option value="resolved">Resolved</option>
                            <option value="closed">Closed</option>
                          </select>
                          <select
                            value={ticket.priority}
                            onChange={(e) => updateTicketPriority(ticket.id, e.target.value)}
                            className="text-xs border border-gray-300 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-red-500"
                          >
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
        
        {/* Create Ticket Modal */}
        {showCreateTicketModal && (
          <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
              {/* Header */}
              <div className="bg-gray-800 px-6 py-4 rounded-t-lg">
                <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-bold text-white">Create Support Ticket</h2>
                  <button
                    onClick={() => setShowCreateTicketModal(false)}
                    className="text-white hover:text-gray-200 p-2 hover:bg-gray-700 rounded-lg transition-all"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>

              <div className="p-6">
                {/* Member Info */}
                <div className="mb-6 p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{member.first_name} {member.last_name}</p>
                      <p className="text-sm text-gray-600">{member.email}</p>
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
                      value={newTicket.subject}
                      onChange={(e) => setNewTicket(prev => ({ ...prev, subject: e.target.value }))}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent transition-all text-gray-900 placeholder-gray-500"
                      placeholder="e.g., Membership inquiry, Payment issue, Schedule question..."
                      maxLength={100}
                    />
                    <div className="flex justify-between mt-1">
                      <span className="text-xs text-gray-500">Clear, specific subject line</span>
                      <span className="text-xs text-gray-400">{newTicket.subject.length}/100</span>
                    </div>
                  </div>

                  {/* Description Field */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Ticket Description *
                    </label>
                    <textarea
                      value={newTicket.description}
                      onChange={(e) => setNewTicket(prev => ({ ...prev, description: e.target.value }))}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent transition-all text-gray-900 placeholder-gray-500 resize-none"
                      rows={6}
                      placeholder="Provide detailed information about the member's request, issue, or any communication that needs to be documented..."
                      maxLength={500}
                    />
                    <div className="flex justify-between mt-1">
                      <span className="text-xs text-gray-500">Detailed explanation of the issue or request</span>
                      <span className="text-xs text-gray-400">{newTicket.description.length}/500</span>
                    </div>
                  </div>

                  {/* Priority Field */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Priority
                    </label>
                    <select
                      value={newTicket.priority}
                      onChange={(e) => setNewTicket(prev => ({ ...prev, priority: e.target.value as 'low' | 'medium' | 'high' }))}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent transition-all text-gray-900"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>

                  {/* Buttons */}
                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={createTicket}
                      disabled={!newTicket.subject.trim() || !newTicket.description.trim()}
                      className="flex-1 bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-all flex items-center justify-center space-x-2"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                      <span>Create Ticket</span>
                    </button>
                    <button
                      onClick={() => setShowCreateTicketModal(false)}
                      className="px-6 py-3 border-2 border-gray-300 rounded-lg hover:bg-gray-50 hover:border-gray-400 font-semibold transition-all text-gray-700"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* Ticket Detail Modal with Conversation */}
        {showTicketDetailModal && selectedTicket && (
          <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-2xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col">
              {/* Header */}
              <div className="bg-gray-800 px-6 py-4 flex-shrink-0">
                <div className="flex justify-between items-center">
                  <div>
                    <h2 className="text-xl font-bold text-white">#{selectedTicket.ticket_number}</h2>
                    <p className="text-gray-300 text-sm">{selectedTicket.subject}</p>
                  </div>
                  <button
                    onClick={() => {
                      setShowTicketDetailModal(false)
                      setSelectedTicket(null)
                      setTicketResponses([])
                    }}
                    className="text-white hover:text-gray-200 p-2 hover:bg-gray-700 rounded-lg transition-all"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                
                {/* Ticket Info Row */}
                <div className="flex items-center gap-4 mt-3 text-sm">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium text-white ${getStatusColor(selectedTicket.status)}`}>
                    {getStatusDisplay(selectedTicket.status)}
                  </span>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                    Priority: {selectedTicket.priority}
                  </span>
                  <span className="text-gray-300">
                    Created: {new Date(selectedTicket.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Conversation Area */}
              <div className="flex-1 overflow-y-auto p-6 bg-gray-50">
                {/* Original Ticket */}
                <div className="mb-6 p-4 bg-white rounded-lg border border-gray-200">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-blue-600 text-sm font-medium">{member.first_name[0]}</span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-gray-900">{member.first_name} {member.last_name}</span>
                        <span className="text-xs text-gray-500">
                          {new Date(selectedTicket.created_at).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-gray-700">{selectedTicket.description}</p>
                    </div>
                  </div>
                </div>

                {/* Conversation Thread */}
                {responsesLoading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin h-8 w-8 border-4 border-gray-300 border-t-red-600 rounded-full mx-auto"></div>
                    <p className="mt-2 text-gray-500">Loading conversation...</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {ticketResponses.map((response) => (
                      <div key={response.id} className={`p-4 rounded-lg border ${response.is_customer_response ? 'bg-blue-50 border-blue-200 ml-8' : 'bg-white border-gray-200 mr-8'}`}>
                        <div className="flex items-start gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${response.is_customer_response ? 'bg-blue-100' : 'bg-gray-100'}`}>
                            <span className={`text-sm font-medium ${response.is_customer_response ? 'text-blue-600' : 'text-gray-600'}`}>
                              {response.is_customer_response ? member.first_name[0] : 'S'}
                            </span>
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-medium text-gray-900">
                                {response.is_customer_response ? `${member.first_name} ${member.last_name}` : response.author_name || 'Staff'}
                              </span>
                              <span className="text-xs text-gray-500">
                                {new Date(response.created_at).toLocaleString()}
                              </span>
                              {response.is_internal && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800">
                                  Internal Note
                                </span>
                              )}
                            </div>
                            <p className="text-gray-700 whitespace-pre-wrap">{response.content}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Reply Section */}
              <div className="border-t border-gray-200 p-6 bg-white flex-shrink-0">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Add Reply
                    </label>
                    <textarea
                      value={newReply}
                      onChange={(e) => setNewReply(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none"
                      rows={3}
                      placeholder="Type your reply to the member..."
                    />
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <div className="flex gap-4">
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">Status</label>
                        <select
                          value={selectedTicket.status}
                          onChange={(e) => updateTicketStatus(selectedTicket.id, e.target.value)}
                          className="text-sm border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-1 focus:ring-red-500"
                        >
                          <option value="open">Open</option>
                          <option value="pending">Pending</option>
                          <option value="resolved">Resolved</option>
                          <option value="closed">Closed</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">Priority</label>
                        <select
                          value={selectedTicket.priority}
                          onChange={(e) => updateTicketPriority(selectedTicket.id, e.target.value)}
                          className="text-sm border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-1 focus:ring-red-500"
                        >
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                        </select>
                      </div>
                    </div>
                    
                    <div className="flex gap-3">
                      <button
                        onClick={() => {
                          setShowTicketDetailModal(false)
                          setSelectedTicket(null)
                          setTicketResponses([])
                        }}
                        className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        Close
                      </button>
                      <button
                        onClick={addTicketReply}
                        disabled={!newReply.trim() || isSubmittingReply}
                        className="bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                      >
                        {isSubmittingReply ? (
                          <>
                            <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                            Sending...
                          </>
                        ) : (
                          <>
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                            </svg>
                            Send Reply
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default MemberDetail