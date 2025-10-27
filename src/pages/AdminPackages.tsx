/**
 * Fight Club SA - Simple Package Management Interface
 * 
 * Clean, simple admin interface using the package manager utility
 * Replaces the complex 1213-line AdminPackages.tsx with a clean ~200-line interface
 */

import React, { useState, useEffect } from 'react'
import { 
  Package, 
  RefreshCw, 
  Edit, 
  Save, 
  X, 
  AlertCircle, 
  CheckCircle, 
  DollarSign,
  Calendar,
  Users,
  Zap,
  Settings
} from 'lucide-react'

// Import our clean utility functions
import {
  getPackagesByCategory,
  getPackagesForInvoicing,
  getPackagesForBooking,
  updatePackagePrice,
  updatePackageBenefits,
  getBillingPeriodDisplay,
  getSessionFrequencyDisplay,
  formatPrice,
  getBenefitDisplay,
  initializeAllPackages
} from '../utils/package-manager'

// Supabase import
import { supabase } from '../supabase'

interface PackageData {
  id: string
  name: string
  price: number
  package_category: string
  billing_frequency: string
  duration_months: number
  sessions_per_week: number | null
  position: number
  
  // Benefits
  benefit_group_classes: number
  benefit_yoga: number
  benefit_sparring: number
  benefit_run_club: number
  benefit_open_gym: number
  benefit_one_on_one_sessions: number
  benefit_two_on_one_sessions: number
  
  // Overage charges
  overcharge_group_classes: number
  overcharge_yoga: number
  overcharge_sparring: number
  overcharge_run_club: number
  overcharge_open_gym: number
  overcharge_one_on_one: number
  overcharge_two_on_one: number
}

interface PackagesByCategory {
  'Group Classes': PackageData[]
  'Group Classes Duo': PackageData[]
  '1-on-1 Sessions': PackageData[]
  '2-on-1 Sessions': PackageData[]
}

const SimpleAdminPackages: React.FC = () => {
  const [packages, setPackages] = useState<PackagesByCategory>({
    'Group Classes': [],
    'Group Classes Duo': [],
    '1-on-1 Sessions': [],
    '2-on-1 Sessions': []
  })
  
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [editingPackage, setEditingPackage] = useState<string | null>(null)
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set([
    'Group Classes', 'Group Classes Duo', '1-on-1 Sessions', '2-on-1 Sessions'
  ]))

  useEffect(() => {
    fetchPackages()
  }, [])

  const fetchPackages = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const packagesData = await getPackagesByCategory()
      setPackages(packagesData)
      
      console.log('✅ Packages loaded successfully')
    } catch (err) {
      console.error('❌ Error fetching packages:', err)
      setError('Failed to load packages')
    } finally {
      setLoading(false)
    }
  }

  const handlePriceUpdate = async (packageId: string, newPrice: number) => {
    try {
      setError(null)
      setSuccess(null)
      
      await updatePackagePrice(packageId, newPrice)
      await fetchPackages() // Refresh data
      
      setSuccess('Price updated successfully!')
      setEditingPackage(null)
      
      // Clear success message
      setTimeout(() => setSuccess(null), 3000)
    } catch (err) {
      console.error('❌ Error updating price:', err)
      setError('Failed to update price')
    }
  }

  const handleInitializePackages = async () => {
    if (!confirm('This will initialize all 46 packages. Continue?')) {
      return
    }

    try {
      setLoading(true)
      setError(null)
      
      await initializeAllPackages()
      await fetchPackages()
      
      setSuccess('All 46 packages initialized successfully!')
      
      // Clear success message
      setTimeout(() => setSuccess(null), 5000)
    } catch (err) {
      console.error('❌ Error initializing packages:', err)
      setError('Failed to initialize packages')
    } finally {
      setLoading(false)
    }
  }

  const toggleCategory = (category: string) => {
    const newExpanded = new Set(expandedCategories)
    if (newExpanded.has(category)) {
      newExpanded.delete(category)
    } else {
      newExpanded.add(category)
    }
    setExpandedCategories(newExpanded)
  }

  const renderPackageCard = (pkg: PackageData) => {
    const isEditing = editingPackage === pkg.id
    
    return (
      <div key={pkg.id} className="bg-white rounded-lg border border-gray-200 p-4 mb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            {/* Package Header */}
            <div className="flex items-center gap-3 mb-2">
              <Package className="w-5 h-5 text-blue-600" />
              <h3 className="font-semibold text-gray-900">{pkg.name}</h3>
              <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                {getBillingPeriodDisplay(pkg.duration_months, pkg.billing_frequency)}
              </span>
            </div>
            
            {/* Pricing */}
            <div className="flex items-center gap-4 mb-3">
              <div className="flex items-center gap-1">
                <DollarSign className="w-4 h-4 text-green-600" />
                {isEditing ? (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600">R</span>
                    <input
                      type="number"
                      defaultValue={pkg.price}
                      className="w-20 px-2 py-1 border rounded text-sm"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          const newPrice = parseInt((e.target as HTMLInputElement).value)
                          if (newPrice > 0) {
                            handlePriceUpdate(pkg.id, newPrice)
                          }
                        }
                      }}
                      autoFocus
                    />
                    <button
                      onClick={() => setEditingPackage(null)}
                      className="p-1 text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold text-green-700">
                      {formatPrice(pkg.price)}
                    </span>
                    <button
                      onClick={() => setEditingPackage(pkg.id)}
                      className="p-1 text-gray-400 hover:text-blue-600"
                    >
                      <Edit className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
              
              <div className="flex items-center gap-1 text-sm text-gray-600">
                <Calendar className="w-4 h-4" />
                {getSessionFrequencyDisplay(pkg.sessions_per_week)}
              </div>
            </div>
            
            {/* Benefits Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {/* Group Benefits */}
              {(pkg.benefit_group_classes !== 0 || pkg.benefit_yoga !== 0 || pkg.benefit_sparring !== 0 || pkg.benefit_run_club !== 0 || pkg.benefit_open_gym !== 0) && (
                <div className="space-y-1">
                  <h4 className="text-xs font-medium text-gray-700 uppercase tracking-wide">Group Classes</h4>
                  {pkg.benefit_group_classes !== 0 && (
                    <div className="text-sm">
                      <span className="text-gray-600">Group Classes:</span>
                      <span className="ml-1 font-medium">{getBenefitDisplay(pkg.benefit_group_classes)}</span>
                    </div>
                  )}
                  {pkg.benefit_yoga !== 0 && (
                    <div className="text-sm">
                      <span className="text-gray-600">Yoga:</span>
                      <span className="ml-1 font-medium">{getBenefitDisplay(pkg.benefit_yoga)}</span>
                    </div>
                  )}
                  {pkg.benefit_sparring !== 0 && (
                    <div className="text-sm">
                      <span className="text-gray-600">Sparring:</span>
                      <span className="ml-1 font-medium">{getBenefitDisplay(pkg.benefit_sparring)}</span>
                    </div>
                  )}
                  {pkg.benefit_run_club !== 0 && (
                    <div className="text-sm">
                      <span className="text-gray-600">Run Club:</span>
                      <span className="ml-1 font-medium">{getBenefitDisplay(pkg.benefit_run_club)}</span>
                    </div>
                  )}
                  {pkg.benefit_open_gym !== 0 && (
                    <div className="text-sm">
                      <span className="text-gray-600">Open Gym:</span>
                      <span className="ml-1 font-medium">{getBenefitDisplay(pkg.benefit_open_gym)}</span>
                    </div>
                  )}
                </div>
              )}
              
              {/* Private Session Benefits */}
              {(pkg.benefit_one_on_one_sessions !== 0 || pkg.benefit_two_on_one_sessions !== 0) && (
                <div className="space-y-1">
                  <h4 className="text-xs font-medium text-gray-700 uppercase tracking-wide">Private Sessions</h4>
                  {pkg.benefit_one_on_one_sessions !== 0 && (
                    <div className="text-sm">
                      <span className="text-gray-600">1-on-1:</span>
                      <span className="ml-1 font-medium">{getBenefitDisplay(pkg.benefit_one_on_one_sessions)}</span>
                    </div>
                  )}
                  {pkg.benefit_two_on_one_sessions !== 0 && (
                    <div className="text-sm">
                      <span className="text-gray-600">2-on-1:</span>
                      <span className="ml-1 font-medium">{getBenefitDisplay(pkg.benefit_two_on_one_sessions)}</span>
                    </div>
                  )}
                </div>
              )}
              
              {/* Overage Charges */}
              <div className="space-y-1">
                <h4 className="text-xs font-medium text-gray-700 uppercase tracking-wide">Overage Charges</h4>
                {pkg.overcharge_group_classes > 0 && (
                  <div className="text-sm">
                    <span className="text-gray-600">Group:</span>
                    <span className="ml-1 font-medium text-orange-600">{formatPrice(pkg.overcharge_group_classes)}</span>
                  </div>
                )}
                {pkg.overcharge_one_on_one > 0 && (
                  <div className="text-sm">
                    <span className="text-gray-600">1-on-1:</span>
                    <span className="ml-1 font-medium text-orange-600">{formatPrice(pkg.overcharge_one_on_one)}</span>
                  </div>
                )}
                {pkg.overcharge_two_on_one > 0 && (
                  <div className="text-sm">
                    <span className="text-gray-600">2-on-1:</span>
                    <span className="ml-1 font-medium text-orange-600">{formatPrice(pkg.overcharge_two_on_one)}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const renderCategory = (categoryName: keyof PackagesByCategory, packages: PackageData[]) => {
    const isExpanded = expandedCategories.has(categoryName)
    const iconMap = {
      'Group Classes': <Users className="w-5 h-5" />,
      'Group Classes Duo': <Users className="w-5 h-5 text-purple-600" />,
      '1-on-1 Sessions': <Zap className="w-5 h-5 text-blue-600" />,
      '2-on-1 Sessions': <Zap className="w-5 h-5 text-green-600" />
    }

    return (
      <div key={categoryName} className="mb-6">
        <button
          onClick={() => toggleCategory(categoryName)}
          className="w-full flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors"
        >
          <div className="flex items-center gap-3">
            {iconMap[categoryName]}
            <div className="text-left">
              <h2 className="text-lg font-semibold text-gray-900">{categoryName}</h2>
              <p className="text-sm text-gray-600">{packages.length} packages</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">
              {packages.reduce((sum, pkg) => sum + pkg.price, 0) > 0 
                ? `From ${formatPrice(Math.min(...packages.map(p => p.price)))}`
                : 'No pricing set'
              }
            </span>
            {isExpanded ? (
              <X className="w-5 h-5 text-gray-400" />
            ) : (
              <Settings className="w-5 h-5 text-gray-400" />
            )}
          </div>
        </button>
        
        {isExpanded && (
          <div className="mt-4">
            {packages.length > 0 ? (
              packages.map(renderPackageCard)
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Package className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>No packages found in this category</p>
                <button
                  onClick={handleInitializePackages}
                  className="mt-3 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Initialize All Packages
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="flex items-center gap-3">
          <RefreshCw className="w-6 h-6 animate-spin text-blue-600" />
          <span className="text-lg text-gray-600">Loading packages...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Package Management</h1>
            <p className="text-gray-600 mt-1">
              Manage Fight Club SA's 46 packages across 4 categories
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchPackages}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
            <button
              onClick={handleInitializePackages}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Package className="w-4 h-4" />
              Initialize All Packages
            </button>
          </div>
        </div>
      </div>

      {/* Status Messages */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <span className="text-red-700">{error}</span>
        </div>
      )}

      {success && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-green-600" />
          <span className="text-green-700">{success}</span>
        </div>
      )}

      {/* Package Categories */}
      <div className="space-y-6">
        {Object.entries(packages).map(([categoryName, categoryPackages]) =>
          renderCategory(categoryName as keyof PackagesByCategory, categoryPackages)
        )}
      </div>

      {/* Summary Stats */}
      <div className="mt-8 p-6 bg-gray-50 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Package Summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(packages).map(([category, pkgs]) => (
            <div key={category} className="text-center">
              <div className="text-2xl font-bold text-blue-600">{pkgs.length}</div>
              <div className="text-sm text-gray-600">{category}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 pt-4 border-t border-gray-200 text-center">
          <div className="text-lg font-semibold text-gray-900">
            Total: {Object.values(packages).flat().length} packages
          </div>
        </div>
      </div>

      {/* System Integration Info */}
      <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <h4 className="font-medium text-blue-900 mb-2">System Integration</h4>
        <div className="text-sm text-blue-800 space-y-1">
          <p>• <strong>Invoicing:</strong> Uses package prices for billing calculations</p>
          <p>• <strong>Bookings:</strong> Uses session allocations and overage tracking</p>
          <p>• <strong>Benefits:</strong> Two groups - Group Classes (unlimited + overage) and Private Sessions (frequency + unlimited group)</p>
          <p>• <strong>Future:</strong> Ready for 1-2 session/week group classes expansion</p>
        </div>
      </div>
    </div>
  )
}

export default SimpleAdminPackages