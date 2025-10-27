import React, { useState, useEffect } from 'react'
import { supabase } from '../supabase'
import { Plus, Edit, Save, X, Trash2, Settings } from 'lucide-react'

interface Package {
  id: string
  name: string
  description: string
  type: string
  price: number
  duration_months: number
  billing_frequency: string
  created_at: string
  package_type: string
  display_order: number
  overcharge_rate: number
}

interface PackageBenefit {
  id: string
  package_id: string
  one_on_one_sessions: number
  two_on_one_sessions: number
  group_classes: number
  yoga_class: number
  sparring: number
  run_club: number
  open_gym: number
  benefits_reset_monthly: boolean
}

interface SessionPricing {
  id: string
  session_type: string
  price_per_session: number
  description: string
}

const EnhancedPackageManager: React.FC = () => {
  const [packages, setPackages] = useState<Package[]>([])
  const [benefits, setBenefits] = useState<PackageBenefit[]>([])
  const [sessionPricing, setSessionPricing] = useState<SessionPricing[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editingPackage, setEditingPackage] = useState<string | null>(null)
  const [editingBenefits, setEditingBenefits] = useState<string | null>(null)
  const [showNewPackageForm, setShowNewPackageForm] = useState(false)
  
  const [newPackage, setNewPackage] = useState<Partial<Package>>({
    name: '',
    description: '',
    type: 'individual',
    price: 0,
    duration_months: 1,
    billing_frequency: 'monthly',
    package_type: 'Group Classes',
    display_order: 1,
    overcharge_rate: 100.00
  })
  
  const [newBenefits, setNewBenefits] = useState<Partial<PackageBenefit>>({
    one_on_one_sessions: 0,
    two_on_one_sessions: 0,
    group_classes: 0,
    yoga_class: 0,
    sparring: 0,
    run_club: 0,
    open_gym: 0,
    benefits_reset_monthly: true
  })
  
  useEffect(() => {
    fetchData()
  }, [])
  
  const fetchData = async () => {
    try {
      setLoading(true)
      
      // Fetch packages
      const { data: packagesData, error: packagesError } = await supabase
        .from('packages')
        .select('*')
        .order('price')
      
      if (packagesError) throw packagesError
      setPackages(packagesData || [])
      
      // Fetch package benefits
      const { data: benefitsData, error: benefitsError } = await supabase
        .from('package_benefits')
        .select('*')
      
      if (benefitsError) throw benefitsError
      setBenefits(benefitsData || [])
      
      // Fetch session pricing
      const { data: pricingData, error: pricingError } = await supabase
        .from('session_pricing')
        .select('*')
      
      if (pricingError) {
        console.warn('Session pricing table not found - this is optional')
      } else {
        setSessionPricing(pricingData || [])
      }
      
    } catch (err) {
      console.error('Error fetching data:', err)
      setError('Failed to load package data')
    } finally {
      setLoading(false)
    }
  }
  
  const handleCreatePackage = async () => {
    try {
      // Create package
      const { data: packageData, error: packageError } = await supabase
        .from('packages')
        .insert(newPackage)
        .select()
        .maybeSingle()
      
      if (packageError) throw packageError
      if (!packageData) throw new Error('Failed to create package - no data returned')
      
      // Create default benefits for the package
      const defaultBenefits = {
        ...newBenefits,
        package_id: packageData.id
      }
      
      const { error: benefitsError } = await supabase
        .from('package_benefits')
        .insert(defaultBenefits)
      
      if (benefitsError) throw benefitsError
      
      await fetchData()
      setNewPackage({
        name: '',
        description: '',
        type: 'individual',
        price: 0,
        duration_months: 1,
        billing_frequency: 'monthly',
        package_type: 'Group Classes',
        display_order: 1,
        overcharge_rate: 100.00
      })
      setNewBenefits({
        one_on_one_sessions: 0,
        two_on_one_sessions: 0,
        group_classes: 0,
        yoga_class: 0,
        sparring: 0,
        run_club: 0,
        open_gym: 0,
        benefits_reset_monthly: true
      })
      setShowNewPackageForm(false)
    } catch (err) {
      console.error('Error creating package:', err)
      setError('Failed to create package')
    }
  }
  
  const handleUpdatePackage = async (packageId: string, updatedData: Partial<Package>) => {
    try {
      const { error } = await supabase
        .from('packages')
        .update(updatedData)
        .eq('id', packageId)
      
      if (error) throw error
      
      await fetchData()
      setEditingPackage(null)
    } catch (err) {
      console.error('Error updating package:', err)
      setError('Failed to update package')
    }
  }
  
  const handleUpdateBenefits = async (packageId: string, updatedBenefits: Partial<PackageBenefit>) => {
    try {
      const existingBenefits = benefits.find(b => b.package_id === packageId)
      
      if (existingBenefits) {
        // Update existing benefits
        const { error } = await supabase
          .from('package_benefits')
          .update(updatedBenefits)
          .eq('package_id', packageId)
        
        if (error) throw error
      } else {
        // Create new benefits
        const { error } = await supabase
          .from('package_benefits')
          .insert({ ...updatedBenefits, package_id: packageId })
        
        if (error) throw error
      }
      
      await fetchData()
      setEditingBenefits(null)
    } catch (err) {
      console.error('Error updating benefits:', err)
      setError('Failed to update package benefits')
    }
  }
  
  const handleDeletePackage = async (packageId: string) => {
    if (!confirm('Are you sure you want to delete this package? This will also delete its benefits and cannot be undone.')) {
      return
    }
    
    try {
      // Delete benefits first
      await supabase
        .from('package_benefits')
        .delete()
        .eq('package_id', packageId)
      
      // Delete package
      const { error } = await supabase
        .from('packages')
        .delete()
        .eq('id', packageId)
      
      if (error) throw error
      
      await fetchData()
    } catch (err) {
      console.error('Error deleting package:', err)
      setError('Failed to delete package')
    }
  }
  
  const getPackageBenefits = (packageId: string) => {
    return benefits.find(b => b.package_id === packageId)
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
          <h1 className="text-3xl font-bold text-gray-900">Enhanced Package Management</h1>
          <p className="text-gray-600 mt-1">Manage membership packages and their session benefits</p>
        </div>
        <button
          onClick={() => setShowNewPackageForm(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
        >
          <Plus className="w-4 h-4" />
          <span>New Package</span>
        </button>
      </div>
      
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}
      
      {/* New Package Form */}
      {showNewPackageForm && (
        <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-lg">
          <h2 className="text-xl font-semibold mb-4">Create New Package</h2>
          
          {/* Package Details */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-gray-900">Package Details</h3>
            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Package Name</label>
                <input
                  type="text"
                  value={newPackage.name || ''}
                  onChange={(e) => setNewPackage({ ...newPackage, name: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                  placeholder="e.g., 12-month Unlimited"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Member Type</label>
                <select
                  value={newPackage.type || 'individual'}
                  onChange={(e) => setNewPackage({ ...newPackage, type: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                >
                  <option value="individual">Individual</option>
                  <option value="duo">Duo</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Package Category</label>
                <select
                  value={newPackage.package_type || 'Group Classes'}
                  onChange={(e) => setNewPackage({ ...newPackage, package_type: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                >
                  <option value="1 on 1">1 on 1</option>
                  <option value="2 on 1">2 on 1</option>
                  <option value="Group Classes">Group Classes</option>
                  <option value="Group Classes Duo">Group Classes Duo</option>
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
                <select
                  value={newPackage.duration_months || 1}
                  onChange={(e) => setNewPackage({ ...newPackage, duration_months: parseInt(e.target.value) })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                >
                  <option value={1}>1 Month (Month-to-month)</option>
                  <option value={6}>6 Months</option>
                  <option value={12}>12 Months</option>
                  <option value={24}>24 Months</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Display Order</label>
                <input
                  type="number"
                  value={newPackage.display_order || 1}
                  onChange={(e) => setNewPackage({ ...newPackage, display_order: parseInt(e.target.value) })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                  min="1"
                  placeholder="1 = first"
                />
                <p className="text-xs text-gray-500 mt-1">Lower numbers appear first in Join function</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Overcharge Rate (R)</label>
                <input
                  type="number"
                  value={newPackage.overcharge_rate || 100.00}
                  onChange={(e) => setNewPackage({ ...newPackage, overcharge_rate: parseFloat(e.target.value) })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                  min="0"
                  step="0.01"
                />
                <p className="text-xs text-gray-500 mt-1">Price per session beyond allocation</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Billing Type</label>
                <select
                  value={newPackage.billing_frequency || 'monthly'}
                  onChange={(e) => setNewPackage({ ...newPackage, billing_frequency: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                >
                  <option value="monthly">Monthly</option>
                  <option value="upfront">Upfront</option>
                </select>
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                value={newPackage.description || ''}
                onChange={(e) => setNewPackage({ ...newPackage, description: e.target.value })}
                className="w-full border border-gray-300 rounded-md px-3 py-2"
                rows={3}
                placeholder="Package description and features..."
              />
            </div>
          </div>
          
          {/* Session Benefits */}
          <div className="mt-6 space-y-4">
            <h3 className="text-lg font-medium text-gray-900">Monthly Session Inclusions</h3>
            <p className="text-sm text-gray-600">Set to 0 for pay-per-use sessions</p>
            
            <div className="grid md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">1-on-1 Sessions</label>
                <input
                  type="number"
                  value={newBenefits.one_on_one_sessions || 0}
                  onChange={(e) => setNewBenefits({ ...newBenefits, one_on_one_sessions: parseInt(e.target.value) })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                  min="0"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">2-on-1 Sessions</label>
                <input
                  type="number"
                  value={newBenefits.two_on_one_sessions || 0}
                  onChange={(e) => setNewBenefits({ ...newBenefits, two_on_one_sessions: parseInt(e.target.value) })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                  min="0"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Group Classes</label>
                <input
                  type="number"
                  value={newBenefits.group_classes || 0}
                  onChange={(e) => setNewBenefits({ ...newBenefits, group_classes: parseInt(e.target.value) })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                  min="0"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Yoga Classes</label>
                <input
                  type="number"
                  value={newBenefits.yoga_class || 0}
                  onChange={(e) => setNewBenefits({ ...newBenefits, yoga_class: parseInt(e.target.value) })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                  min="0"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Sparring Sessions</label>
                <input
                  type="number"
                  value={newBenefits.sparring || 0}
                  onChange={(e) => setNewBenefits({ ...newBenefits, sparring: parseInt(e.target.value) })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                  min="0"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Run Club</label>
                <input
                  type="number"
                  value={newBenefits.run_club || 0}
                  onChange={(e) => setNewBenefits({ ...newBenefits, run_club: parseInt(e.target.value) })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                  min="0"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Open Gym Access</label>
                <input
                  type="number"
                  value={newBenefits.open_gym || 0}
                  onChange={(e) => setNewBenefits({ ...newBenefits, open_gym: parseInt(e.target.value) })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                  min="0"
                  placeholder="0 = unlimited"
                />
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="benefitsResetMonthly"
                checked={newBenefits.benefits_reset_monthly || false}
                onChange={(e) => setNewBenefits({ ...newBenefits, benefits_reset_monthly: e.target.checked })}
                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
              />
              <label htmlFor="benefitsResetMonthly" className="text-sm text-gray-700">
                Reset session allowances monthly
              </label>
            </div>
          </div>
          
          <div className="flex space-x-3 mt-6">
            <button
              onClick={handleCreatePackage}
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
            >
              <Save className="w-4 h-4" />
              <span>Create Package</span>
            </button>
            <button
              onClick={() => setShowNewPackageForm(false)}
              className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
            >
              <X className="w-4 h-4" />
              <span>Cancel</span>
            </button>
          </div>
        </div>
      )}
      
      {/* Packages List */}
      <div className="grid gap-6">
        {packages.map((pkg) => {
          const packageBenefits = getPackageBenefits(pkg.id)
          
          return (
            <div key={pkg.id} className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
              <div className="flex justify-between items-start mb-4">
                <div className="flex-1">
                  {editingPackage === pkg.id ? (
                    <PackageEditForm
                      package={pkg}
                      onSave={(data) => handleUpdatePackage(pkg.id, data)}
                      onCancel={() => setEditingPackage(null)}
                    />
                  ) : (
                    <div>
                      <div className="flex items-center space-x-4 mb-2">
                        <h3 className="text-xl font-semibold text-gray-900">{pkg.name}</h3>
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          pkg.type === 'duo' ? 'bg-purple-100 text-purple-800' :
                          pkg.type === 'premium' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {pkg.type}
                        </span>
                        <span className="text-2xl font-bold text-green-600">R{pkg.price.toFixed(0)}/month</span>
                      </div>
                      <p className="text-gray-600 mb-2">{pkg.description}</p>
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <span>{pkg.duration_months === 1 ? 'Month-to-month' : `${pkg.duration_months} month contract`}</span>
                        <span>•</span>
                        <span>{pkg.billing_frequency} billing</span>
                        <span>•</span>
                        <span className="font-medium text-gray-700">{pkg.package_type}</span>
                        <span>•</span>
                        <span>Display: #{pkg.display_order}</span>
                        <span>•</span>
                        <span className="font-medium text-red-600">R{(pkg.overcharge_rate || 100).toFixed(0)} overcharge</span>
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="flex space-x-2">
                  <button
                    onClick={() => setEditingPackage(pkg.id)}
                    className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setEditingBenefits(editingBenefits === pkg.id ? null : pkg.id)}
                    className="p-2 text-gray-600 hover:text-green-600 hover:bg-green-50 rounded"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeletePackage(pkg.id)}
                    className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              
              {/* Benefits Display/Edit */}
              {packageBenefits && (
                <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-3">Monthly Session Inclusions</h4>
                  
                  {editingBenefits === pkg.id ? (
                    <BenefitsEditForm
                      benefits={packageBenefits}
                      onSave={(data) => handleUpdateBenefits(pkg.id, data)}
                      onCancel={() => setEditingBenefits(null)}
                    />
                  ) : (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      {packageBenefits.one_on_one_sessions > 0 && (
                        <div className="text-center">
                          <div className="font-semibold text-lg text-blue-600">{packageBenefits.one_on_one_sessions}</div>
                          <div className="text-gray-600">1-on-1 Sessions</div>
                        </div>
                      )}
                      {packageBenefits.two_on_one_sessions > 0 && (
                        <div className="text-center">
                          <div className="font-semibold text-lg text-blue-600">{packageBenefits.two_on_one_sessions}</div>
                          <div className="text-gray-600">2-on-1 Sessions</div>
                        </div>
                      )}
                      {packageBenefits.group_classes > 0 && (
                        <div className="text-center">
                          <div className="font-semibold text-lg text-blue-600">{packageBenefits.group_classes}</div>
                          <div className="text-gray-600">Group Classes</div>
                        </div>
                      )}
                      {packageBenefits.yoga_class > 0 && (
                        <div className="text-center">
                          <div className="font-semibold text-lg text-blue-600">{packageBenefits.yoga_class}</div>
                          <div className="text-gray-600">Yoga Classes</div>
                        </div>
                      )}
                      {packageBenefits.sparring > 0 && (
                        <div className="text-center">
                          <div className="font-semibold text-lg text-blue-600">{packageBenefits.sparring}</div>
                          <div className="text-gray-600">Sparring</div>
                        </div>
                      )}
                      {packageBenefits.run_club > 0 && (
                        <div className="text-center">
                          <div className="font-semibold text-lg text-blue-600">{packageBenefits.run_club}</div>
                          <div className="text-gray-600">Run Club</div>
                        </div>
                      )}
                      {packageBenefits.open_gym > 0 && (
                        <div className="text-center">
                          <div className="font-semibold text-lg text-blue-600">{packageBenefits.open_gym === 999 ? 'Unlimited' : packageBenefits.open_gym}</div>
                          <div className="text-gray-600">Open Gym</div>
                        </div>
                      )}
                      
                      {/* Show pay-per-use message if no benefits */}
                      {!packageBenefits.one_on_one_sessions && !packageBenefits.two_on_one_sessions && 
                       !packageBenefits.group_classes && !packageBenefits.yoga_class && 
                       !packageBenefits.sparring && !packageBenefits.run_club && !packageBenefits.open_gym && (
                        <div className="col-span-full text-center text-gray-500 italic">
                          All sessions are pay-per-use
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// Package Edit Form Component
interface PackageEditFormProps {
  package: Package
  onSave: (data: Partial<Package>) => void
  onCancel: () => void
}

const PackageEditForm: React.FC<PackageEditFormProps> = ({ package: pkg, onSave, onCancel }) => {
  const [editData, setEditData] = useState<Package>(pkg)
  
  const handleSave = () => {
    onSave(editData)
  }
  
  return (
    <div className="space-y-4">
      <div className="grid md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Package Name</label>
          <input
            type="text"
            value={editData.name}
            onChange={(e) => setEditData({ ...editData, name: e.target.value })}
            className="w-full border border-gray-300 rounded px-3 py-2"
            placeholder="Package name"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Member Type</label>
          <select
            value={editData.type}
            onChange={(e) => setEditData({ ...editData, type: e.target.value })}
            className="w-full border border-gray-300 rounded px-3 py-2"
          >
            <option value="individual">Individual</option>
            <option value="duo">Duo</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Monthly Price (R)</label>
          <input
            type="number"
            value={editData.price}
            onChange={(e) => setEditData({ ...editData, price: parseFloat(e.target.value) })}
            className="w-full border border-gray-300 rounded px-3 py-2"
            min="0"
            step="0.01"
          />
        </div>
      </div>
      
      <div className="grid md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Package Category</label>
          <select
            value={editData.package_type}
            onChange={(e) => setEditData({ ...editData, package_type: e.target.value })}
            className="w-full border border-gray-300 rounded px-3 py-2"
          >
            <option value="1 on 1">1 on 1</option>
            <option value="2 on 1">2 on 1</option>
            <option value="Group Classes">Group Classes</option>
            <option value="Group Classes Duo">Group Classes Duo</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Display Order</label>
          <input
            type="number"
            value={editData.display_order}
            onChange={(e) => setEditData({ ...editData, display_order: parseInt(e.target.value) })}
            className="w-full border border-gray-300 rounded px-3 py-2"
            min="1"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Overcharge Rate (R)</label>
          <input
            type="number"
            value={editData.overcharge_rate}
            onChange={(e) => setEditData({ ...editData, overcharge_rate: parseFloat(e.target.value) })}
            className="w-full border border-gray-300 rounded px-3 py-2"
            min="0"
            step="0.01"
          />
        </div>
      </div>
      
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
        <textarea
          value={editData.description}
          onChange={(e) => setEditData({ ...editData, description: e.target.value })}
          className="w-full border border-gray-300 rounded px-3 py-2"
          rows={2}
        />
      </div>
      
      <div className="flex space-x-2">
        <button
          onClick={handleSave}
          className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-sm flex items-center space-x-1"
        >
          <Save className="w-3 h-3" />
          <span>Save</span>
        </button>
        <button
          onClick={onCancel}
          className="bg-gray-600 hover:bg-gray-700 text-white px-3 py-1 rounded text-sm flex items-center space-x-1"
        >
          <X className="w-3 h-3" />
          <span>Cancel</span>
        </button>
      </div>
    </div>
  )
}

// Benefits Edit Form Component
interface BenefitsEditFormProps {
  benefits: PackageBenefit
  onSave: (data: Partial<PackageBenefit>) => void
  onCancel: () => void
}

const BenefitsEditForm: React.FC<BenefitsEditFormProps> = ({ benefits, onSave, onCancel }) => {
  const [editData, setEditData] = useState<PackageBenefit>(benefits)
  
  const handleSave = () => {
    onSave(editData)
  }
  
  return (
    <div className="space-y-4">
      <div className="grid md:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">1-on-1</label>
          <input
            type="number"
            value={editData.one_on_one_sessions}
            onChange={(e) => setEditData({ ...editData, one_on_one_sessions: parseInt(e.target.value) || 0 })}
            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
            min="0"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">2-on-1</label>
          <input
            type="number"
            value={editData.two_on_one_sessions}
            onChange={(e) => setEditData({ ...editData, two_on_one_sessions: parseInt(e.target.value) || 0 })}
            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
            min="0"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Group</label>
          <input
            type="number"
            value={editData.group_classes}
            onChange={(e) => setEditData({ ...editData, group_classes: parseInt(e.target.value) || 0 })}
            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
            min="0"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Yoga</label>
          <input
            type="number"
            value={editData.yoga_class}
            onChange={(e) => setEditData({ ...editData, yoga_class: parseInt(e.target.value) || 0 })}
            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
            min="0"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Sparring</label>
          <input
            type="number"
            value={editData.sparring}
            onChange={(e) => setEditData({ ...editData, sparring: parseInt(e.target.value) || 0 })}
            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
            min="0"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Run Club</label>
          <input
            type="number"
            value={editData.run_club}
            onChange={(e) => setEditData({ ...editData, run_club: parseInt(e.target.value) || 0 })}
            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
            min="0"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Open Gym</label>
          <input
            type="number"
            value={editData.open_gym}
            onChange={(e) => setEditData({ ...editData, open_gym: parseInt(e.target.value) || 0 })}
            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
            min="0"
            placeholder="0=unlimited"
          />
        </div>
      </div>
      
      <div className="flex items-center space-x-2">
        <input
          type="checkbox"
          id="resetMonthly"
          checked={editData.benefits_reset_monthly}
          onChange={(e) => setEditData({ ...editData, benefits_reset_monthly: e.target.checked })}
          className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
        />
        <label htmlFor="resetMonthly" className="text-xs text-gray-700">
          Reset monthly
        </label>
      </div>
      
      <div className="flex space-x-2">
        <button
          onClick={handleSave}
          className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-sm flex items-center space-x-1"
        >
          <Save className="w-3 h-3" />
          <span>Save Benefits</span>
        </button>
        <button
          onClick={onCancel}
          className="bg-gray-600 hover:bg-gray-700 text-white px-3 py-1 rounded text-sm flex items-center space-x-1"
        >
          <X className="w-3 h-3" />
          <span>Cancel</span>
        </button>
      </div>
    </div>
  )
}

export default EnhancedPackageManager