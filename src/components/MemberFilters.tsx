import React from 'react'
import { MembershipPackage } from '../lib/memberService'
import GroupedPackageSelect from './GroupedPackageSelect'

interface FilterState {
  branch: string
  package: string
  status: string
  search: string
}

interface MemberFiltersProps {
  filters: FilterState
  branches: string[]
  packages: MembershipPackage[]
  onFilterChange: (filters: Partial<FilterState>) => void
  onClearFilters: () => void
}

const MemberFilters: React.FC<MemberFiltersProps> = ({
  filters,
  branches,
  packages,
  onFilterChange,
  onClearFilters
}) => {
  const memberStatuses = ['active', 'frozen', 'cancelled']
  
  const hasActiveFilters = Object.values(filters).some(value => value !== '')

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex flex-wrap gap-4 items-end">
        {/* Search */}
        <div className="flex-1 min-w-64">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Search
          </label>
          <input
            type="text"
            placeholder="Search by name, email, or member ID..."
            value={filters.search}
            onChange={(e) => onFilterChange({ search: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
          />
        </div>

        {/* Branch Filter */}
        <div className="min-w-48">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Branch
          </label>
          <select
            value={filters.branch}
            onChange={(e) => onFilterChange({ branch: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
          >
            <option value="">All Branches</option>
            <option value="no_branch">No Branch Assigned</option>
            {branches.map(branch => (
              <option key={branch} value={branch}>{branch}</option>
            ))}
          </select>
        </div>

        {/* Package Filter */}
        <div className="min-w-48">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Package
          </label>
          <GroupedPackageSelect
            packages={packages}
            value={filters.package}
            onChange={(value) => onFilterChange({ package: value })}
            placeholder="All Packages"
            showPrice={true}
          />
        </div>

        {/* Status Filter */}
        <div className="min-w-40">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Status
          </label>
          <select
            value={filters.status}
            onChange={(e) => onFilterChange({ status: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
          >
            <option value="">All Statuses</option>
            {memberStatuses.map(status => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>
        </div>

        {/* Clear Filters Button */}
        {hasActiveFilters && (
          <div>
            <button
              onClick={onClearFilters}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-md transition-colors"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>
      
      {/* Active Filters Display */}
      {hasActiveFilters && (
        <div className="mt-4 flex flex-wrap gap-2">
          {filters.search && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
              Search: {filters.search}
              <button
                onClick={() => onFilterChange({ search: '' })}
                className="ml-2 text-blue-600 hover:text-blue-800"
              >
                ×
              </button>
            </span>
          )}
          {filters.branch && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
              Branch: {filters.branch}
              <button
                onClick={() => onFilterChange({ branch: '' })}
                className="ml-2 text-green-600 hover:text-green-800"
              >
                ×
              </button>
            </span>
          )}
          {filters.package && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
              Package: {packages.find(p => p.id === filters.package)?.name || filters.package}
              <button
                onClick={() => onFilterChange({ package: '' })}
                className="ml-2 text-purple-600 hover:text-purple-800"
              >
                ×
              </button>
            </span>
          )}
          {filters.status && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
              Status: {filters.status.charAt(0).toUpperCase() + filters.status.slice(1)}
              <button
                onClick={() => onFilterChange({ status: '' })}
                className="ml-2 text-orange-600 hover:text-orange-800"
              >
                ×
              </button>
            </span>
          )}
        </div>
      )}
    </div>
  )
}

export default MemberFilters