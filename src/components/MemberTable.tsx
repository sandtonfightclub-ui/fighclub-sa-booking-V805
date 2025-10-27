import React from 'react'
import { Link } from 'react-router-dom'
import GroupedPackageSelect from './GroupedPackageSelect'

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

interface MembershipPackage {
  id: string
  name: string
  price: number
  billing_frequency: string
}

interface MemberTableProps {
  members: Member[]
  packages: MembershipPackage[]
  loading: boolean
  selectedMemberIds?: string[]
  onSelectMember?: (memberId: string) => void
  onSelectAll?: () => void
}

const MemberTable: React.FC<MemberTableProps> = ({ 
  members, 
  packages, 
  loading,
  selectedMemberIds = [],
  onSelectMember,
  onSelectAll
}) => {
  const [sortColumn, setSortColumn] = React.useState<string>('')
  const [sortDirection, setSortDirection] = React.useState<'asc' | 'desc'>('asc')
  const [columnFilters, setColumnFilters] = React.useState({
    member: '',
    contact: '',
    branch: '',
    package: '',
    status: '',
    joinedMonth: ''
  })
  const getPackageName = (packageId: string) => {
    const pkg = packages.find(p => p.id === packageId)
    return pkg ? `${pkg.name} (R${pkg.price}/${pkg.billing_frequency})` : 'Unknown Package'
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800'
      case 'frozen':
        return 'bg-blue-100 text-blue-800'
      case 'cancelled':
        return 'bg-red-100 text-red-800'
      case 'suspended':
        return 'bg-orange-100 text-orange-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const handleSort = (column: string) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortColumn(column)
      setSortDirection('asc')
    }
  }

  const handleFilterChange = (column: string, value: string) => {
    setColumnFilters(prev => ({ ...prev, [column]: value }))
  }

  const filteredAndSortedMembers = React.useMemo(() => {
    let filtered = [...members]

    // Apply filters
    if (columnFilters.member) {
      const searchLower = columnFilters.member.toLowerCase()
      filtered = filtered.filter(m => 
        m.first_name?.toLowerCase().includes(searchLower) ||
        m.last_name?.toLowerCase().includes(searchLower) ||
        m.member_id?.toLowerCase().includes(searchLower)
      )
    }

    if (columnFilters.contact) {
      const searchLower = columnFilters.contact.toLowerCase()
      filtered = filtered.filter(m => 
        m.email?.toLowerCase().includes(searchLower) ||
        m.phone?.toLowerCase().includes(searchLower)
      )
    }

    if (columnFilters.branch) {
      filtered = filtered.filter(m => m.branch === columnFilters.branch)
    }

    if (columnFilters.package) {
      filtered = filtered.filter(m => m.package_id === columnFilters.package)
    }

    if (columnFilters.status) {
      filtered = filtered.filter(m => m.membership_status === columnFilters.status)
    }

    if (columnFilters.joinedMonth) {
      filtered = filtered.filter(m => {
        const memberDate = new Date(m.created_at)
        const memberMonth = `${memberDate.getFullYear()}-${String(memberDate.getMonth() + 1).padStart(2, '0')}`
        return memberMonth === columnFilters.joinedMonth
      })
    }

    // Apply sorting
    if (sortColumn) {
      filtered.sort((a, b) => {
        let aVal: any, bVal: any

        switch (sortColumn) {
          case 'member':
            aVal = `${a.first_name} ${a.last_name}`.toLowerCase()
            bVal = `${b.first_name} ${b.last_name}`.toLowerCase()
            break
          case 'contact':
            aVal = a.email?.toLowerCase() || ''
            bVal = b.email?.toLowerCase() || ''
            break
          case 'branch':
            aVal = a.branch?.toLowerCase() || ''
            bVal = b.branch?.toLowerCase() || ''
            break
          case 'status':
            aVal = a.membership_status?.toLowerCase() || ''
            bVal = b.membership_status?.toLowerCase() || ''
            break
          case 'joined':
            aVal = new Date(a.created_at).getTime()
            bVal = new Date(b.created_at).getTime()
            break
          default:
            return 0
        }

        if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1
        if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1
        return 0
      })
    }

    return filtered
  }, [members, columnFilters, sortColumn, sortDirection])

  const hasActiveFilters = Object.values(columnFilters).some(v => v !== '')

  const clearFilters = () => {
    setColumnFilters({
      member: '',
      contact: '',
      branch: '',
      package: '',
      status: '',
      joinedMonth: ''
    })
  }

  const uniqueBranches = React.useMemo(() => {
    return Array.from(new Set(members.map(m => m.branch).filter(Boolean))).sort()
  }, [members])

  // Define all possible statuses (not just from current members)
  const allStatuses = ['active', 'frozen', 'cancelled', 'suspended']
  
  const uniqueStatuses = React.useMemo(() => {
    const memberStatuses = members.map(m => m.membership_status).filter(Boolean)
    const combinedStatuses = Array.from(new Set([...allStatuses, ...memberStatuses]))
    return combinedStatuses.sort()
  }, [members])

  const uniqueMonths = React.useMemo(() => {
    const months = members.map(m => {
      const date = new Date(m.created_at)
      return {
        value: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
        label: date.toLocaleDateString('en-ZA', { year: 'numeric', month: 'long' })
      }
    })
    const uniqueMonthsMap = new Map(months.map(m => [m.value, m.label]))
    return Array.from(uniqueMonthsMap.entries())
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => b.value.localeCompare(a.value)) // Sort descending (newest first)
  }, [members])

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-ZA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow">
        <div className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-1/4"></div>
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-4 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (filteredAndSortedMembers.length === 0 && !hasActiveFilters) {
    return (
      <div className="bg-white rounded-lg shadow p-6 text-center">
        <div className="text-gray-500">
          <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
            <span className="text-2xl text-gray-400">+</span>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No members found</h3>
          <p className="text-gray-600 mb-4">Try adjusting your filters or add a new member.</p>
          <div className="flex justify-center space-x-3">
            <button 
              onClick={() => window.location.href = '/members/new'}
              className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
            >
              Add First Member
            </button>
          </div>
        </div>
      </div>
    )
  }

  const SortIcon = ({ column }: { column: string }) => {
    if (sortColumn !== column) return null
    return (
      <span className="ml-1">
        {sortDirection === 'asc' ? '↑' : '↓'}
      </span>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      {hasActiveFilters && (
        <div className="px-6 py-3 bg-blue-50 border-b border-blue-200 flex items-center justify-between">
          <span className="text-sm text-blue-800">
            Filters active - showing {filteredAndSortedMembers.length} of {members.length} members
          </span>
          <button
            onClick={clearFilters}
            className="text-sm text-blue-600 hover:text-blue-800 font-medium"
          >
            Clear All Filters
          </button>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {onSelectAll && (
                <th className="px-6 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={selectedMemberIds.length === members.length && members.length > 0}
                    onChange={onSelectAll}
                    className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                  />
                </th>
              )}
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                <button onClick={() => handleSort('member')} className="flex items-center hover:text-gray-700">
                  Member <SortIcon column="member" />
                </button>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                <button onClick={() => handleSort('contact')} className="flex items-center hover:text-gray-700">
                  Contact <SortIcon column="contact" />
                </button>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                <button onClick={() => handleSort('branch')} className="flex items-center hover:text-gray-700">
                  Branch <SortIcon column="branch" />
                </button>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Package
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                <button onClick={() => handleSort('status')} className="flex items-center hover:text-gray-700">
                  Status <SortIcon column="status" />
                </button>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                <button onClick={() => handleSort('joined')} className="flex items-center hover:text-gray-700">
                  Date Joined <SortIcon column="joined" />
                </button>
              </th>
            </tr>
            <tr className="bg-gray-100">
              {onSelectAll && <th className="px-6 py-2"></th>}
              <th className="px-6 py-2">
                <input
                  type="text"
                  value={columnFilters.member}
                  onChange={(e) => handleFilterChange('member', e.target.value)}
                  placeholder="Filter by name..."
                  className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-purple-500"
                />
              </th>
              <th className="px-6 py-2">
                <input
                  type="text"
                  value={columnFilters.contact}
                  onChange={(e) => handleFilterChange('contact', e.target.value)}
                  placeholder="Filter contact..."
                  className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-purple-500"
                />
              </th>
              <th className="px-6 py-2">
                <select
                  value={columnFilters.branch}
                  onChange={(e) => handleFilterChange('branch', e.target.value)}
                  className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-purple-500"
                >
                  <option value="">All Branches</option>
                  {uniqueBranches.map(branch => (
                    <option key={branch} value={branch}>{branch}</option>
                  ))}
                </select>
              </th>
              <th className="px-6 py-2">
                <GroupedPackageSelect
                  packages={packages}
                  value={columnFilters.package}
                  onChange={(value) => handleFilterChange('package', value)}
                  placeholder="All Packages"
                  className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-purple-500"
                  showPrice={false}
                />
              </th>
              <th className="px-6 py-2">
                <select
                  value={columnFilters.status}
                  onChange={(e) => handleFilterChange('status', e.target.value)}
                  className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-purple-500"
                >
                  <option value="">All Statuses</option>
                  {uniqueStatuses.map(status => (
                    <option key={status} value={status}>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </option>
                  ))}
                </select>
              </th>
              <th className="px-6 py-2">
                <select
                  value={columnFilters.joinedMonth}
                  onChange={(e) => handleFilterChange('joinedMonth', e.target.value)}
                  className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-purple-500"
                >
                  <option value="">All Months</option>
                  {uniqueMonths.map(month => (
                    <option key={month.value} value={month.value}>{month.label}</option>
                  ))}
                </select>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredAndSortedMembers.length === 0 ? (
              <tr>
                <td colSpan={onSelectAll ? 7 : 6} className="px-6 py-8 text-center text-gray-500">
                  No members match the current filters
                </td>
              </tr>
            ) : (
              filteredAndSortedMembers.map((member) => (
              <tr key={member.id} className="hover:bg-gray-50">
                {onSelectMember && (
                  <td className="px-6 py-4 whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={selectedMemberIds.includes(member.id)}
                      onChange={() => onSelectMember(member.id)}
                      className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                    />
                  </td>
                )}
                <td className="px-6 py-4 whitespace-nowrap">
                  <div>
                    <Link
                      to={`/members/${member.id}`}
                      className="text-sm font-medium text-red-600 hover:text-red-900 cursor-pointer"
                    >
                      {member.first_name} {member.last_name}
                    </Link>
                    <div className="text-sm text-gray-500">
                      ID: {member.member_id}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900">{member.email}</div>
                  <div className="text-sm text-gray-500">{member.phone}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900">{member.branch || 'No Branch'}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900">
                    {getPackageName(member.package_id)}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                    getStatusColor(member.membership_status)
                  }`}>
                    {member.membership_status ? member.membership_status.charAt(0).toUpperCase() + member.membership_status.slice(1) : 'N/A'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {formatDate(member.created_at)}
                </td>
              </tr>
            )))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default MemberTable