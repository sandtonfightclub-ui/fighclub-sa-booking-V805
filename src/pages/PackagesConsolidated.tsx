import React, { useState, useEffect } from 'react'
import { supabase } from '../supabase'
import { Plus, Edit, Save, X, Trash2, Settings, Activity } from 'lucide-react'

interface Package {
  id: string
  name: string
  description: string
  type: string
  price: number
  duration_months: number
  billing_frequency: string
  created_at: string
  package_category: string | null
  display_order: number
  sessions_per_week: number | null
  overcharge_2_on_1: number
  overcharge_1_on_1: number
  overcharge_group_classes: number
  overcharge_yoga: number
  overcharge_sparring: number
  overcharge_run_club: number
  overcharge_open_gym: number
}

interface PackageBenefit {
  id: string
  package_id: string
  session_type: string
  allocation_count: number
  description: string
}

const AdminPackages: React.FC = () => {
  const [packages, setPackages] = useState<Package[]>([])
  const [benefits, setBenefits] = useState<PackageBenefit[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editingPackage, setEditingPackage] = useState<string | null>(null)
  const [editingBenefits, setEditingBenefits] = useState<string | null>(null)
  const [selectedPackage, setSelectedPackage] = useState<string | null>(null)
  const [categoryFilter, setCategoryFilter] = useState<string>('')
  const [newPackage, setNewPackage] = useState<Partial<Package>>({
    name: '',
    description: '',
    type: 'normal',
    price: 0,
    duration_months: 1,
    billing_frequency: 'monthly',
    package_category: null,
    display_order: 0,
    sessions_per_week: null,
    overcharge_2_on_1: 250,
    overcharge_1_on_1: 225,
    overcharge_group_classes: 50,
    overcharge_yoga: 80,
    overcharge_sparring: 100,
    overcharge_run_club: 75,
    overcharge_open_gym: 75
  })
  const [showNewPackageForm, setShowNewPackageForm] = useState(false)
  
  useEffect(() => {
    fetchPackages()
    fetchBenefits()
  }, [])
  
  const groupedPackages = React.useMemo(() => {
    const filtered = categoryFilter
      ? packages.filter(pkg => pkg.package_category === categoryFilter)
      : packages
    
    const groups: Record<string, Package[]> = {}
    filtered.forEach(pkg => {
      const category = pkg.package_category || 'Uncategorized'
      if (!groups[category]) {
        groups[category] = []
      }
      groups[category].push(pkg)
    })
    
    // Sort packages within each group
    Object.keys(groups).forEach(category => {
      if (category === '1 on 1 Sessions' || category === '2 on 1 Sessions') {
        // For 1 on 1 and 2 on 1, sort by sessions_per_week first, then by price
        groups[category].sort((a, b) => {
          const aSessionsPerWeek = a.sessions_per_week || 0
          const bSessionsPerWeek = b.sessions_per_week || 0
          if (aSessionsPerWeek !== bSessionsPerWeek) {
            return aSessionsPerWeek - bSessionsPerWeek
          }
          return a.price - b.price
        })
      } else {
        // For other categories, sort by price
        groups[category].sort((a, b) => a.price - b.price)
      }
    })
    
    return groups
  }, [packages, categoryFilter])
  
  const availableCategories = React.useMemo(() => {
    const categories = new Set<string>()
    packages.forEach(pkg => {
      if (pkg.package_category) {
        categories.add(pkg.package_category)
      }
    })
    return Array.from(categories).sort()
  }, [packages])
  
  const fetchPackages = async () => {
    try {
      const { data, error } = await supabase
        .from('packages')
        .select('*')
        .order('price')
      
      if (error) throw error
      setPackages(data || [])
    } catch (err) {
      console.error('Error fetching packages:', err)
      setError('Failed to load packages')
    }
  }
  
  const fetchBenefits = async () => {
    try {
      const { data, error } = await supabase
        .from('package_benefits')
        .select('*')
      
      if (error) throw error
      setBenefits(data || [])
    } catch (err) {
      console.error('Error fetching benefits:', err)
    } finally {
      setLoading(false)
    }
  }
  
  const handleSavePackage = async (packageId: string, updatedData: Partial<Package>) => {
    try {
      const { error } = await supabase
        .from('packages')
        .update(updatedData)
        .eq('id', packageId)
      
      if (error) throw error
      
      await fetchPackages()
      setEditingPackage(null)
    } catch (err) {
      console.error('Error updating package:', err)
      setError('Failed to update package')
    }
  }
  
  const handleCreatePackage = async () => {
    try {
      const { error } = await supabase
        .from('packages')
        .insert(newPackage)
      
      if (error) throw error
      
      await fetchPackages()
      setNewPackage({
        name: '',
        description: '',
        type: 'normal',
        price: 0,
        duration_months: 1,
        billing_frequency: 'monthly',
        package_category: null,
        display_order: 0,
        sessions_per_week: null,
        overcharge_2_on_1: 250,
        overcharge_1_on_1: 225,
        overcharge_group_classes: 50,
        overcharge_yoga: 80,
        overcharge_sparring: 100,
        overcharge_run_club: 75,
        overcharge_open_gym: 75
      })
      setShowNewPackageForm(false)
    } catch (err) {
      console.error('Error creating package:', err)
      setError('Failed to create package')
    }
  }
  
  const handleDeletePackage = async (packageId: string) => {
    if (!confirm('Are you sure you want to delete this package? This action cannot be undone.')) {
      return
    }
    
    try {
      // First delete all benefits for this package
      await supabase
        .from('package_benefits')
        .delete()
        .eq('package_id', packageId)
      
      // Then delete the package
      const { error } = await supabase
        .from('packages')
        .delete()
        .eq('id', packageId)
      
      if (error) throw error
      
      await fetchPackages()
      await fetchBenefits()
    } catch (err) {
      console.error('Error deleting package:', err)
      setError('Failed to delete package')
    }
  }
  
  const handleUpdateBenefits = async (packageId: string, newBenefits: Record<string, number>) => {
    try {
      // Get existing benefits for this package
      const existingBenefits = benefits.filter(b => b.package_id === packageId)
      
      // Update or create benefits for each session type
      for (const [sessionType, count] of Object.entries(newBenefits)) {
        const existingBenefit = existingBenefits.find(b => b.session_type === sessionType)
        
        if (existingBenefit) {
          // Update existing benefit
          await supabase
            .from('package_benefits')
            .update({ allocation_count: count })
            .eq('id', existingBenefit.id)
        } else {
          // Create new benefit
          await supabase
            .from('package_benefits')
            .insert({
              package_id: packageId,
              session_type: sessionType,
              allocation_count: count,
              description: `${count} ${sessionType} sessions per month`
            })
        }
      }
      
      await fetchBenefits()
      setEditingBenefits(null)
    } catch (err) {
      console.error('Error updating benefits:', err)
      setError('Failed to update package benefits')
    }
  }
  
  const addNewBenefit = async (packageId: string, sessionType: string, count: number) => {
    try {
      const { error } = await supabase
        .from('package_benefits')
        .insert({
          package_id: packageId,
          session_type: sessionType,
          allocation_count: count,
          description: `${count} ${sessionType} sessions per month`
        })
      
      if (error) throw error
      await fetchBenefits()
    } catch (err) {
      console.error('Error adding benefit:', err)
      setError('Failed to add benefit')
    }
  }
  
  const getPackageBenefits = (packageId: string) => {
    return benefits.filter(b => b.package_id === packageId)
  }
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Package Management</h1>
          <p className="text-gray-600 mt-1">Manage membership packages and their benefits</p>
        </div>
        <button
          onClick={() => setShowNewPackageForm(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
        >
          <Plus className="w-4 h-4" />
          <span>New Package</span>
        </button>
      </div>
      
      {/* Category Filter */}
      <div className="bg-white p-4 rounded-lg border border-gray-200">
        <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Category</label>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="w-full md:w-64 border border-gray-300 rounded-md px-3 py-2"
        >
          <option value="">All Categories</option>
          {availableCategories.map(category => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>
      </div>
      
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}
      
      {/* New Package Form */}
      {showNewPackageForm && (
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h2 className="text-xl font-semibold mb-4">Create New Package</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Package Name</label>
              <input
                type="text"
                value={newPackage.name || ''}
                onChange={(e) => setNewPackage({ ...newPackage, name: e.target.value })}
                className="w-full border border-gray-300 rounded-md px-3 py-2"
                placeholder="e.g., 12-month Normal"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Package Type</label>
              <select
                value={newPackage.type || 'normal'}
                onChange={(e) => setNewPackage({ ...newPackage, type: e.target.value })}
                className="w-full border border-gray-300 rounded-md px-3 py-2"
              >
                <option value="normal">Normal</option>
                <option value="duo">Duo</option>
                <option value="premium">Premium</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Package Category</label>
              <select
                value={newPackage.package_category || ''}
                onChange={(e) => setNewPackage({ ...newPackage, package_category: e.target.value || null, sessions_per_week: null })}
                className="w-full border border-gray-300 rounded-md px-3 py-2"
              >
                <option value="">Select Category</option>
                <option value="Group Classes">Group Classes</option>
                <option value="Group Classes Duo">Group Classes Duo</option>
                <option value="1 on 1 Sessions">1 on 1 Sessions</option>
                <option value="2 on 1 Sessions">2 on 1 Sessions</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Price (R)</label>
              <input
                type="number"
                value={newPackage.price || 0}
                onChange={(e) => setNewPackage({ ...newPackage, price: parseFloat(e.target.value) })}
                className="w-full border border-gray-300 rounded-md px-3 py-2"
                min="0"
                step="0.01"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Duration (Months)</label>
              <input
                type="number"
                value={newPackage.duration_months || 1}
                onChange={(e) => setNewPackage({ ...newPackage, duration_months: parseInt(e.target.value) })}
                className="w-full border border-gray-300 rounded-md px-3 py-2"
                min="1"
              />
            </div>
            {(newPackage.package_category === '1 on 1 Sessions' || newPackage.package_category === '2 on 1 Sessions') && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Sessions Per Week</label>
                <select
                  value={newPackage.sessions_per_week || ''}
                  onChange={(e) => setNewPackage({ ...newPackage, sessions_per_week: e.target.value ? parseInt(e.target.value) : null })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                >
                  <option value="">Select Sessions Per Week</option>
                  <option value="1">1 session per week</option>
                  <option value="2">2 sessions per week</option>
                  <option value="3">3 sessions per week</option>
                </select>
              </div>
            )}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                value={newPackage.description || ''}
                onChange={(e) => setNewPackage({ ...newPackage, description: e.target.value })}
                className="w-full border border-gray-300 rounded-md px-3 py-2"
                rows={3}
                placeholder="Package description..."
              />
            </div>
          </div>
          <div className="flex space-x-3 mt-4">
            <button
              onClick={handleCreatePackage}
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
            >
              <Save className="w-4 h-4" />
              <span>Create Package</span>
            </button>
            <button
              onClick={() => {
                setShowNewPackageForm(false)
                setNewPackage({
                  name: '',
                  description: '',
                  type: 'normal',
                  price: 0,
                  duration_months: 1,
                  billing_frequency: 'monthly',
                  package_category: null
                })
              }}
              className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
            >
              <X className="w-4 h-4" />
              <span>Cancel</span>
            </button>
          </div>
        </div>
      )}
      
      {/* Main Content Area */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Packages List */}
        <div className="lg:col-span-1 space-y-4">
          <h2 className="text-xl font-semibold text-gray-900">Packages</h2>
          <div className="space-y-4">
            {Object.entries(groupedPackages).map(([category, categoryPackages]) => (
              <div key={category}>
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2 px-2">
                  {category}
                </h3>
                <div className="space-y-3">
                  {categoryPackages.map((pkg) => (
                    <div
                      key={pkg.id}
                      className={`bg-white rounded-lg border-2 p-4 cursor-pointer transition-all ${
                        selectedPackage === pkg.id 
                          ? 'border-blue-500 bg-blue-50' 
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => setSelectedPackage(pkg.id)}
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">{pkg.name}</h3>
                          <p className="text-sm text-gray-600 mt-1">{pkg.description}</p>
                          <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                            <span>R{pkg.price}/month</span>
                            <span>{pkg.duration_months === 1 ? 'Month-to-month' : `${pkg.duration_months} months`}</span>
                            <span className="capitalize">{pkg.type}</span>
                            {(pkg.package_category === '1 on 1 Sessions' || pkg.package_category === '2 on 1 Sessions') && pkg.sessions_per_week && (
                              <span className="font-medium text-blue-600">{pkg.sessions_per_week}x/week</span>
                            )}
                          </div>
                        </div>
                        <div className="flex space-x-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setEditingPackage(pkg.id)
                            }}
                            className="p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDeletePackage(pkg.id)
                            }}
                            className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      {getPackageBenefits(pkg.id).length > 0 && (
                        <div className="mt-3 pt-3 border-t border-gray-100">
                          <div className="flex items-center text-xs text-gray-500">
                            <Activity className="w-3 h-3 mr-1" />
                            {getPackageBenefits(pkg.id).length} session type(s) configured
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
        
        {/* Package Details & Benefits Editor */}
        <div className="lg:col-span-2">
          {selectedPackage ? (
            <PackageDetailsPanel
              package={packages.find(p => p.id === selectedPackage)!}
              benefits={getPackageBenefits(selectedPackage)}
              isEditingPackage={editingPackage === selectedPackage}
              isEditingBenefits={editingBenefits === selectedPackage}
              onEditPackage={() => setEditingPackage(selectedPackage)}
              onEditBenefits={() => setEditingBenefits(selectedPackage)}
              onSavePackage={(data) => handleSavePackage(selectedPackage, data)}
              onUpdateBenefits={(benefits) => handleUpdateBenefits(selectedPackage, benefits)}
              onAddBenefit={(sessionType, count) => addNewBenefit(selectedPackage, sessionType, count)}
              onCancelPackageEdit={() => setEditingPackage(null)}
              onCancelBenefitsEdit={() => setEditingBenefits(null)}
            />
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
              <Settings className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Select a Package</h3>
              <p className="text-gray-600">Choose a package from the list to view and edit its details and session benefits.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

interface PackageDetailsPanelProps {
  package: Package
  benefits: PackageBenefit[]
  isEditingPackage: boolean
  isEditingBenefits: boolean
  onEditPackage: () => void
  onEditBenefits: () => void
  onSavePackage: (data: Partial<Package>) => void
  onUpdateBenefits: (benefits: Record<string, number>) => void
  onAddBenefit: (sessionType: string, count: number) => void
  onCancelPackageEdit: () => void
  onCancelBenefitsEdit: () => void
}

const PackageDetailsPanel: React.FC<PackageDetailsPanelProps> = ({
  package: pkg,
  benefits,
  isEditingPackage,
  isEditingBenefits,
  onEditPackage,
  onEditBenefits,
  onSavePackage,
  onUpdateBenefits,
  onAddBenefit,
  onCancelPackageEdit,
  onCancelBenefitsEdit
}) => {
  const [editData, setEditData] = useState<Package>(pkg)
  const [benefitData, setBenefitData] = useState<Record<string, number>>({})
  const [newSessionType, setNewSessionType] = useState('')
  const [newSessionCount, setNewSessionCount] = useState(0)
  
  const availableSessionTypes = [
    'group classes',
    '1-on-1',
    '2-on-1', 
    'sparring',
    'yoga',
    'run club',
    'open gym'
  ]
  
  useEffect(() => {
    setEditData(pkg)
  }, [pkg])
  
  useEffect(() => {
    const benefitMap: Record<string, number> = {}
    benefits.forEach(benefit => {
      benefitMap[benefit.session_type] = benefit.allocation_count
    })
    setBenefitData(benefitMap)
  }, [benefits])
  
  const handleSavePackage = () => {
    onSavePackage(editData)
  }
  
  const handleSaveBenefits = () => {
    onUpdateBenefits(benefitData)
  }
  
  const handleAddNewBenefit = () => {
    if (newSessionType && newSessionCount >= 0) {
      onAddBenefit(newSessionType, newSessionCount)
      setNewSessionType('')
      setNewSessionCount(0)
    }
  }
  
  const handleDeleteBenefit = async (benefitId: string) => {
    try {
      await supabase
        .from('package_benefits')
        .delete()
        .eq('id', benefitId)
      
      // Refresh benefits by removing from local state
      const updatedBenefits = { ...benefitData }
      const benefit = benefits.find(b => b.id === benefitId)
      if (benefit) {
        delete updatedBenefits[benefit.session_type]
        setBenefitData(updatedBenefits)
      }
    } catch (err) {
      console.error('Error deleting benefit:', err)
    }
  }
  
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      {/* Package Details */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-gray-900">{pkg.name}</h2>
          <button
            onClick={isEditingPackage ? onCancelPackageEdit : onEditPackage}
            className={`px-4 py-2 rounded-lg flex items-center space-x-2 ${
              isEditingPackage 
                ? 'bg-gray-600 hover:bg-gray-700 text-white' 
                : 'bg-blue-600 hover:bg-blue-700 text-white'
            }`}
          >
            {isEditingPackage ? (
              <><X className="w-4 h-4" /><span>Cancel</span></>
            ) : (
              <><Edit className="w-4 h-4" /><span>Edit Package</span></>
            )}
          </button>
        </div>
        
        {isEditingPackage ? (
          <div className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Package Name</label>
                <input
                  type="text"
                  value={editData.name}
                  onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                <select
                  value={editData.type}
                  onChange={(e) => setEditData({ ...editData, type: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="normal">Normal</option>
                  <option value="duo">Duo</option>
                  <option value="premium">Premium</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select
                  value={editData.package_category || ''}
                  onChange={(e) => setEditData({ ...editData, package_category: e.target.value || null, sessions_per_week: null })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Category</option>
                  <option value="Group Classes">Group Classes</option>
                  <option value="Group Classes Duo">Group Classes Duo</option>
                  <option value="1 on 1 Sessions">1 on 1 Sessions</option>
                  <option value="2 on 1 Sessions">2 on 1 Sessions</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Price (R)</label>
                <input
                  type="number"
                  value={editData.price}
                  onChange={(e) => setEditData({ ...editData, price: parseFloat(e.target.value) || 0 })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  step="0.01"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Duration (Months)</label>
                <input
                  type="number"
                  value={editData.duration_months}
                  onChange={(e) => setEditData({ ...editData, duration_months: parseInt(e.target.value) || 1 })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="1"
                />
              </div>
              {(editData.package_category === '1 on 1 Sessions' || editData.package_category === '2 on 1 Sessions') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Sessions Per Week</label>
                  <select
                    value={editData.sessions_per_week || ''}
                    onChange={(e) => setEditData({ ...editData, sessions_per_week: e.target.value ? parseInt(e.target.value) : null })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Sessions Per Week</option>
                    <option value="1">1 session per week</option>
                    <option value="2">2 sessions per week</option>
                    <option value="3">3 sessions per week</option>
                  </select>
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                value={editData.description}
                onChange={(e) => setEditData({ ...editData, description: e.target.value })}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={3}
              />
            </div>
            <div className="flex space-x-3">
              <button
                onClick={handleSavePackage}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
              >
                <Save className="w-4 h-4" />
                <span>Save Package</span>
              </button>
              <button
                onClick={onCancelPackageEdit}
                className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
              >
                <X className="w-4 h-4" />
                <span>Cancel</span>
              </button>
            </div>
          </div>
        ) : (
          <div>
            <p className="text-gray-600 mb-4">{pkg.description}</p>
            <div className="grid md:grid-cols-4 gap-4 text-sm">
              <div>
                <span className="text-gray-500">Price:</span>
                <span className="ml-2 font-semibold text-green-600">R{pkg.price}/month</span>
              </div>
              <div>
                <span className="text-gray-500">Duration:</span>
                <span className="ml-2 font-medium">
                  {pkg.duration_months === 1 ? 'Month-to-month' : `${pkg.duration_months} months`}
                </span>
              </div>
              <div>
                <span className="text-gray-500">Type:</span>
                <span className="ml-2 font-medium capitalize">{pkg.type}</span>
              </div>
              <div>
                <span className="text-gray-500">Billing:</span>
                <span className="ml-2 font-medium capitalize">{pkg.billing_frequency}</span>
              </div>
              {(pkg.package_category === '1 on 1 Sessions' || pkg.package_category === '2 on 1 Sessions') && pkg.sessions_per_week && (
                <div>
                  <span className="text-gray-500">Sessions/Week:</span>
                  <span className="ml-2 font-medium text-blue-600">{pkg.sessions_per_week}x per week</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      
      {/* Session Benefits */}
      <div className="border-t border-gray-200 pt-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-semibold text-gray-900">Session Benefits</h3>
          <button
            onClick={isEditingBenefits ? onCancelBenefitsEdit : onEditBenefits}
            className={`px-4 py-2 rounded-lg flex items-center space-x-2 ${
              isEditingBenefits 
                ? 'bg-gray-600 hover:bg-gray-700 text-white' 
                : 'bg-green-600 hover:bg-green-700 text-white'
            }`}
          >
            {isEditingBenefits ? (
              <><X className="w-4 h-4" /><span>Cancel</span></>
            ) : (
              <><Settings className="w-4 h-4" /><span>Edit Benefits</span></>
            )}
          </button>
        </div>
        
        {isEditingBenefits ? (
          <div className="space-y-4">
            {/* Existing Benefits Editor */}
            <div className="space-y-3">
              <h4 className="font-medium text-gray-900">Current Benefits</h4>
              {benefits.length > 0 ? (
                benefits.map((benefit) => (
                  <div key={benefit.id} className="flex items-center space-x-4 p-3 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <span className="font-medium text-gray-900 capitalize">{benefit.session_type}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input
                        type="number"
                        value={benefitData[benefit.session_type] || 0}
                        onChange={(e) => setBenefitData({
                          ...benefitData,
                          [benefit.session_type]: parseInt(e.target.value) || 0
                        })}
                        className="w-20 border border-gray-300 rounded px-2 py-1 text-center"
                        min="0"
                      />
                      <span className="text-sm text-gray-500">sessions/month</span>
                      <button
                        onClick={() => handleDeleteBenefit(benefit.id)}
                        className="p-1 text-red-600 hover:bg-red-50 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 italic">No benefits configured for this package</p>
              )}
            </div>
            
            {/* Add New Benefit */}
            <div className="border-t border-gray-200 pt-4">
              <h4 className="font-medium text-gray-900 mb-3">Add New Benefit</h4>
              <div className="flex items-center space-x-4">
                <select
                  value={newSessionType}
                  onChange={(e) => setNewSessionType(e.target.value)}
                  className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select session type...</option>
                  {availableSessionTypes
                    .filter(type => !benefits.some(b => b.session_type === type))
                    .map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))
                  }
                </select>
                <input
                  type="number"
                  value={newSessionCount}
                  onChange={(e) => setNewSessionCount(parseInt(e.target.value) || 0)}
                  className="w-24 border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="0"
                  placeholder="Count"
                />
                <button
                  onClick={handleAddNewBenefit}
                  disabled={!newSessionType}
                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg"
                >
                  Add Benefit
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">Set count to 0 for pay-per-use sessions</p>
            </div>
            
            {/* Save Benefits */}
            <div className="flex space-x-3 pt-4">
              <button
                onClick={handleSaveBenefits}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
              >
                <Save className="w-4 h-4" />
                <span>Save Benefits</span>
              </button>
              <button
                onClick={onCancelBenefitsEdit}
                className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
              >
                <X className="w-4 h-4" />
                <span>Cancel</span>
              </button>
            </div>
          </div>
        ) : (
          <div>
            {benefits.length > 0 ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {benefits.map((benefit) => (
                  <div key={benefit.id} className="bg-gray-50 rounded-lg p-4">
                    <div className="flex justify-between items-center">
                      <h4 className="font-medium text-gray-900 capitalize">{benefit.session_type}</h4>
                      <span className="text-lg font-bold text-blue-600">
                        {benefit.allocation_count === 0 ? 'Pay-per-use' : benefit.allocation_count}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mt-1">{benefit.description}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Activity className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h4 className="text-lg font-medium text-gray-900 mb-2">No Benefits Configured</h4>
                <p className="text-gray-600 mb-4">This package doesn't have any session benefits configured yet.</p>
                <button
                  onClick={onEditBenefits}
                  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
                >
                  Add Benefits
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      
      <div className="mt-6 pt-4 border-t border-gray-100 text-xs text-gray-400">
        Created: {new Date(pkg.created_at).toLocaleDateString()}
      </div>
    </div>
  )
}

export default AdminPackages