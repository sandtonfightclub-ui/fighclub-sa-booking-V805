import React, { useState, useEffect } from 'react'
import { supabase } from '../supabase'
import LoadingSpinner from './LoadingSpinner'
import { MembershipPackage } from '../lib/memberService'

interface PackageChangeHistory {
  id: string
  member_id: string
  old_package_id: string
  new_package_id: string
  change_date: string
  reason: string
  created_at: string
}

interface MemberHistoryProps {
  memberId: string
  packages: MembershipPackage[]
}

type HistoryEntry = {
  id: string
  type: 'package_change' | 'profile_update' | 'freeze' | 'cancel' | 'reactivate' | 'payment_method_change'
  date: string
  title: string
  description: string
  details?: any
  staff_member_name?: string
}

const MemberHistory: React.FC<MemberHistoryProps> = ({ memberId, packages }) => {
  const [historyEntries, setHistoryEntries] = useState<HistoryEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'package_change' | 'profile_update' | 'freeze' | 'cancel' | 'reactivate' | 'payment_method_change'>('all')

  useEffect(() => {
    fetchHistory()
  }, [memberId])

  const fetchHistory = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const entries: HistoryEntry[] = []
      
      // Fetch history using edge function
      const { data: historyData, error: historyError } = await supabase.functions.invoke('get-member-history', {
        body: { member_id: memberId }
      })
      
      if (historyError) {
        console.error('Error fetching member history:', historyError)
        throw historyError
      }
      
      // Process new history entries
      const history = historyData?.data?.history || []
      history.forEach(entry => {
        entries.push({
          id: entry.id,
          type: entry.action_type,
          date: entry.created_at,
          title: getActionTitle(entry.action_type),
          description: entry.action_description,
          staff_member_name: entry.staff_member_name,
          details: {
            oldValues: entry.old_values,
            newValues: entry.new_values,
            staffMember: entry.staff_member_name
          }
        })
      })
      
      // Process legacy package changes
      const packageChanges = historyData?.data?.package_changes || []
      packageChanges.forEach(change => {
        const oldPackage = packages.find(p => p.id === change.old_package_id)
        const newPackage = packages.find(p => p.id === change.new_package_id)
        
        entries.push({
          id: change.id,
          type: 'package_change',
          date: change.change_date,
          title: 'Package Change',
          description: `Changed from ${oldPackage?.name || 'Unknown'} to ${newPackage?.name || 'Unknown'}`,
          details: {
            oldPackage: oldPackage?.name || 'Unknown',
            newPackage: newPackage?.name || 'Unknown',
            reason: change.reason
          }
        })
      })
      
      // Sort all entries by date (most recent first)
      entries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      
      setHistoryEntries(entries)
      
    } catch (err) {
      console.error('Error fetching history:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch member history')
    } finally {
      setLoading(false)
    }
  }

  const getActionTitle = (actionType: string) => {
    switch (actionType) {
      case 'profile_update': return 'Profile Update'
      case 'package_change': return 'Package Change'
      case 'freeze': return 'Membership Freeze'
      case 'cancel': return 'Membership Cancellation'
      case 'reactivate': return 'Membership Reactivation'
      case 'payment_method_change': return 'Payment Method Change'
      default: return 'Member Action'
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-ZA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getFilteredEntries = () => {
    if (selectedFilter === 'all') return historyEntries
    return historyEntries.filter(entry => entry.type === selectedFilter)
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'package_change':
        return (
          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
            <span className="text-blue-600 text-sm font-medium">P</span>
          </div>
        )
      case 'profile_update':
        return (
          <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
            <span className="text-green-600 text-sm font-medium">U</span>
          </div>
        )
      case 'freeze':
        return (
          <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
            <span className="text-orange-600 text-sm font-medium">F</span>
          </div>
        )
      case 'cancel':
        return (
          <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
            <span className="text-red-600 text-sm font-medium">C</span>
          </div>
        )
      case 'reactivate':
        return (
          <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center">
            <span className="text-emerald-600 text-sm font-medium">R</span>
          </div>
        )
      case 'payment_method_change':
        return (
          <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
            <span className="text-purple-600 text-sm font-medium">$</span>
          </div>
        )
      default:
        return (
          <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
            <span className="text-gray-600 text-sm font-medium">?</span>
          </div>
        )
    }
  }

  if (loading) {
    return <LoadingSpinner />
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <h3 className="text-red-800 font-medium">Error Loading History</h3>
        <p className="text-red-600 mt-1">{error}</p>
        <button 
          onClick={fetchHistory}
          className="mt-3 bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    )
  }

  const filteredEntries = getFilteredEntries()

  return (
    <div className="space-y-6">
      {/* Filter Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { key: 'all', label: `All Activities (${historyEntries.length})` },
            { key: 'profile_update', label: `Profile Updates (${historyEntries.filter(e => e.type === 'profile_update').length})` },
            { key: 'package_change', label: `Package Changes (${historyEntries.filter(e => e.type === 'package_change').length})` },
            { key: 'freeze', label: `Freezes (${historyEntries.filter(e => e.type === 'freeze').length})` },
            { key: 'cancel', label: `Cancellations (${historyEntries.filter(e => e.type === 'cancel').length})` },
            { key: 'payment_method_change', label: `Payment Changes (${historyEntries.filter(e => e.type === 'payment_method_change').length})` }
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setSelectedFilter(tab.key as any)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                selectedFilter === tab.key
                  ? 'border-red-500 text-red-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* History Timeline */}
      <div className="bg-white rounded-lg shadow">
        {filteredEntries.length === 0 ? (
          <div className="p-6 text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
              <span className="text-2xl text-gray-400">H</span>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {selectedFilter === 'all' ? 'No Activity Yet' : `No Package Changes`}
            </h3>
            <p className="text-gray-600">
              {selectedFilter === 'all' 
                ? 'This member has no recorded package change activities yet.'
                : `No package change activities have been recorded for this member.`
              }
            </p>
          </div>
        ) : (
          <div className="p-6">
            <div className="flow-root">
              <ul className="-mb-8">
                {filteredEntries.map((entry, index) => (
                  <li key={entry.id}>
                    <div className="relative pb-8">
                      {index !== filteredEntries.length - 1 && (
                        <span 
                          className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200" 
                          aria-hidden="true" 
                        />
                      )}
                      <div className="relative flex space-x-3">
                        <div>
                          {getTypeIcon(entry.type)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div>
                            <div className="text-sm">
                              <span className="font-medium text-gray-900">{entry.title}</span>
                            </div>
                            <p className="mt-0.5 text-sm text-gray-500">
                              {formatDate(entry.date)}
                            </p>
                          </div>
                          <div className="mt-2 text-sm text-gray-700">
                            <p>{entry.description}</p>
                            {entry.staff_member_name && (
                              <p className="mt-1 text-xs text-gray-500">
                                <strong>Staff Member:</strong> {entry.staff_member_name}
                              </p>
                            )}
                            {entry.details && entry.type === 'package_change' && (
                              <div className="mt-2 p-3 bg-gray-50 rounded">
                                <p className="text-xs text-gray-600">
                                  <strong>From:</strong> {entry.details.oldPackage}<br/>
                                  <strong>To:</strong> {entry.details.newPackage}<br/>
                                  {entry.details.reason && (
                                    <><strong>Reason:</strong> {entry.details.reason}</>
                                  )}
                                </p>
                              </div>
                            )}
                            {entry.details && (entry.details.oldValues || entry.details.newValues) && (
                              <div className="mt-2 p-3 bg-gray-50 rounded">
                                <p className="text-xs text-gray-600">
                                  {entry.details.oldValues && (
                                    <><strong>Previous:</strong> {JSON.stringify(entry.details.oldValues)}<br/></>
                                  )}
                                  {entry.details.newValues && (
                                    <><strong>Updated:</strong> {JSON.stringify(entry.details.newValues)}</>
                                  )}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default MemberHistory