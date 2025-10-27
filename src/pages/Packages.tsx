import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Edit, Trash2, Package, DollarSign, Calendar, Users, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import { MembershipPackage, memberService } from '../lib/memberService';
import { getPackagesByCategory } from '../utils/package-manager';

type BillingFrequency = 'monthly' | '6_month_upfront' | '12_month_upfront';

const Packages: React.FC = () => {
  const [packages, setPackages] = useState<MembershipPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingPackage, setEditingPackage] = useState<MembershipPackage | null>(null);
  const [includeInactive, setIncludeInactive] = useState(false);

  const [newPackage, setNewPackage] = useState({
    name: '',
    description: '',
    price: 0,
    duration_months: 1,
    package_length_months: 1,
    features: [] as string[],
    is_active: true,
    billing_frequency: 'monthly' as BillingFrequency
  });

  const [featureInput, setFeatureInput] = useState('');

  useEffect(() => {
    fetchPackages();
  }, [includeInactive]);

  const fetchPackages = async () => {
    try {
      setLoading(true);
      const packageData = await getPackagesByCategory();
      // Convert the grouped packages to a flat array for compatibility
      const flatPackages = Object.values(packageData).flat();
      setPackages(flatPackages);
    } catch (error) {
      console.error('Error fetching packages:', error);
      toast.error('Failed to fetch packages');
    } finally {
      setLoading(false);
    }
  };

  const handleAddPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await memberService.createPackage({
        ...newPackage,
        // Adjust duration based on billing frequency for compatibility
        duration_months: newPackage.billing_frequency === 'monthly' ? newPackage.package_length_months :
                        newPackage.billing_frequency === '6_month_upfront' ? 6 : 12
      });
      toast.success('Package created successfully');
      setShowAddModal(false);
      setNewPackage({
        name: '',
        description: '',
        price: 0,
        duration_months: 1,
        package_length_months: 1,
        features: [],
        is_active: true,
        billing_frequency: 'monthly'
      });
      fetchPackages();
    } catch (error: any) {
      console.error('Error creating package:', error);
      toast.error(error.message || 'Failed to create package');
    }
  };

  const handleEditPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPackage) return;
    
    try {
      await memberService.updatePackage(editingPackage.id, editingPackage);
      toast.success('Package updated successfully');
      setShowEditModal(false);
      setEditingPackage(null);
      fetchPackages();
    } catch (error: any) {
      console.error('Error updating package:', error);
      toast.error(error.message || 'Failed to update package');
    }
  };

  const handleDeletePackage = async (id: string) => {
    if (!confirm('Are you sure you want to deactivate this package?')) return;
    
    try {
      await memberService.updatePackage(id, { is_active: false });
      toast.success('Package deactivated successfully');
      fetchPackages();
    } catch (error: any) {
      console.error('Error deactivating package:', error);
      toast.error(error.message || 'Failed to deactivate package');
    }
  };

  const addFeature = (features: string[], setFeatures: (features: string[]) => void, input: string, setInput: (input: string) => void) => {
    if (input.trim() && !features.includes(input.trim())) {
      setFeatures([...features, input.trim()]);
      setInput('');
    }
  };

  const removeFeature = (features: string[], setFeatures: (features: string[]) => void, feature: string) => {
    setFeatures(features.filter(f => f !== feature));
  };

  const getStatusColor = (status: boolean) => {
    return status 
      ? 'bg-green-100 text-green-800 border-green-200' 
      : 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const getBillingFrequencyColor = (frequency: string) => {
    switch (frequency) {
      case 'monthly':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case '6_month_upfront':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case '12_month_upfront':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatPrice = (price: number) => {
    return `R${price.toFixed(2)}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-fight-red"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white mb-2">Membership Packages</h1>
          <p className="text-gray-400">Manage Fight Club SA membership plans with billing frequencies</p>
        </div>
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-gray-300">
            <input
              type="checkbox"
              checked={includeInactive}
              onChange={(e) => setIncludeInactive(e.target.checked)}
              className="w-4 h-4 text-fight-red bg-gray-800 border-gray-600 rounded focus:ring-fight-red"
            />
            Show inactive
          </label>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 bg-fight-red text-white px-4 py-2 rounded-lg hover:bg-fight-red/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Package
          </motion.button>
        </div>
      </div>

      {/* Packages Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {packages.map((pkg, index) => {
          const pricePerBilling = pkg.price_per_billing || pkg.price;
          const totalCycles = pkg.total_billing_cycles || 1;
          const packageLength = pkg.package_length_months || pkg.duration_months;
          const frequencyName = memberService.getBillingFrequencyName(pkg.billing_frequency);
          
          return (
            <motion.div
              key={pkg.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`border rounded-lg p-6 hover:border-gray-600 transition-colors ${
                pkg.is_active 
                  ? 'bg-gray-900 border-gray-800' 
                  : 'bg-gray-800/50 border-gray-700 opacity-75'
              }`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="bg-fight-red p-2 rounded-lg">
                    <Package className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">{pkg.name}</h3>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium border ${
                      getStatusColor(pkg.is_active)
                    }`}>
                      {pkg.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      // Create a complete deep copy of the package data for editing
                      const packageCopy = {
                        id: pkg.id,
                        name: pkg.name || '',
                        description: pkg.description || '',
                        price: pkg.price || 0,
                        duration_months: pkg.duration_months || 1,
                        package_length_months: pkg.package_length_months || 1,
                        features: Array.isArray(pkg.features) ? [...pkg.features] : [],
                        is_active: pkg.is_active !== undefined ? pkg.is_active : true,
                        billing_frequency: pkg.billing_frequency || 'monthly',
                        created_at: pkg.created_at,
                        updated_at: pkg.updated_at
                      };
                      console.log('Editing package:', packageCopy); // Debug log
                      setEditingPackage(JSON.parse(JSON.stringify(packageCopy)));
                      setShowEditModal(true);
                    }}
                    className="p-1 text-gray-400 hover:text-fight-red transition-colors"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeletePackage(pkg.id)}
                    className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {pkg.description && (
                <p className="text-gray-400 text-sm mb-4">{pkg.description}</p>
              )}

              {/* Enhanced Billing Information */}
              <div className="space-y-3 mb-4">
                <div className="bg-gray-800 p-3 rounded-lg">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-gray-400">Package Length:</span>
                      <div className="text-white font-medium">{packageLength} months</div>
                    </div>
                    <div>
                      <span className="text-gray-400">Billing Cycles:</span>
                      <div className="text-white font-medium">{totalCycles}</div>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 text-gray-300">
                  <DollarSign className="w-4 h-4 text-fight-red" />
                  <div>
                    <span className="font-medium">{formatPrice(pricePerBilling)}</span>
                    <span className="text-gray-400 text-sm ml-1">
                      per {pkg.billing_frequency === 'monthly' ? 'month' : 
                          pkg.billing_frequency === '6_month_upfront' ? '6 months' : '12 months'}
                    </span>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-fight-red" />
                  <span className={`px-2 py-1 rounded-full text-xs font-medium border ${
                    getBillingFrequencyColor(pkg.billing_frequency)
                  }`}>
                    {frequencyName}
                  </span>
                </div>
                
                {pkg.total_package_value && (
                  <div className="border-t border-gray-700 pt-2">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-400 text-sm">Total Value:</span>
                      <span className="text-fight-red font-bold">{formatPrice(pkg.total_package_value)}</span>
                    </div>
                  </div>
                )}
                
                {pkg.billing_frequency !== 'monthly' && (
                  <div className="text-gray-400 text-xs">
                    Base rate: {formatPrice(pkg.price)}/month
                  </div>
                )}
              </div>

              {pkg.features && pkg.features.length > 0 && (
                <div>
                  <h4 className="text-white font-medium mb-2">Features</h4>
                  <ul className="space-y-1">
                    {pkg.features.map((feature, idx) => (
                      <li key={idx} className="text-gray-400 text-sm flex items-center gap-2">
                        <div className="w-1 h-1 bg-fight-red rounded-full"></div>
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {packages.length === 0 && (
        <div className="text-center py-12">
          <Package className="mx-auto h-12 w-12 text-gray-600 mb-4" />
          <h3 className="text-gray-400 text-lg font-medium mb-2">No packages found</h3>
          <p className="text-gray-500">Create your first membership package to get started.</p>
        </div>
      )}

      {/* Add Package Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-gray-900 rounded-lg p-6 w-full max-w-md max-h-[90vh] overflow-y-auto"
          >
            <h2 className="text-xl font-bold text-white mb-4">Add New Package</h2>
            <form onSubmit={handleAddPackage} className="space-y-4">
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-1">Package Name</label>
                <input
                  type="text"
                  value={newPackage.name}
                  onChange={(e) => setNewPackage({ ...newPackage, name: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-fight-red"
                  required
                />
              </div>
              
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-1">Description</label>
                <textarea
                  value={newPackage.description}
                  onChange={(e) => setNewPackage({ ...newPackage, description: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-fight-red"
                  rows={3}
                />
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-1">Base Price (ZAR/month)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newPackage.price}
                    onChange={(e) => setNewPackage({ ...newPackage, price: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-fight-red"
                    required
                  />
                </div>
                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-1">Package Length (Months)</label>
                  <input
                    type="number"
                    min="1"
                    max="24"
                    value={newPackage.package_length_months}
                    onChange={(e) => setNewPackage({ ...newPackage, package_length_months: parseInt(e.target.value) || 1 })}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-fight-red"
                    required
                  />
                  <p className="text-xs text-gray-400 mt-1">1-24 months</p>
                </div>
                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-1">Billing Frequency</label>
                  <select
                    value={newPackage.billing_frequency}
                    onChange={(e) => setNewPackage({ ...newPackage, billing_frequency: e.target.value as BillingFrequency })}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-fight-red"
                  >
                    <option value="monthly">Monthly Billing</option>
                    <option value="6_month_upfront">6-Month Upfront</option>
                    <option value="12_month_upfront">12-Month Upfront</option>
                  </select>
                </div>
              </div>

              {/* Enhanced Price Preview */}
              <div className="p-3 bg-gray-800 rounded-lg">
                <div className="text-gray-300 text-sm mb-2">Package Summary:</div>
                <div className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Package Length:</span>
                    <span className="text-white">{newPackage.package_length_months} months</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Billing Frequency:</span>
                    <span className="text-white">{newPackage.billing_frequency}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Price per Billing:</span>
                    <span className="text-white font-medium">
                      {formatPrice(newPackage.price)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Total Billing Cycles:</span>
                    <span className="text-white">
                      {newPackage.billing_frequency === 'monthly' ? newPackage.package_length_months :
                       newPackage.billing_frequency === '6_month_upfront' ? Math.ceil(newPackage.package_length_months / 6) :
                       Math.ceil(newPackage.package_length_months / 12)} cycles
                    </span>
                  </div>
                  <div className="border-t border-gray-700 pt-1 mt-2">
                    <div className="flex justify-between">
                      <span className="text-gray-300 font-medium">Total Package Value:</span>
                      <span className="text-fight-red font-bold">
                        {formatPrice(
                          newPackage.price *
                          (newPackage.billing_frequency === 'monthly' ? newPackage.package_length_months :
                           newPackage.billing_frequency === '6_month_upfront' ? Math.ceil(newPackage.package_length_months / 6) :
                           Math.ceil(newPackage.package_length_months / 12))
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-gray-300 text-sm font-medium mb-1">Features</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={featureInput}
                    onChange={(e) => setFeatureInput(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addFeature(newPackage.features, (features) => setNewPackage({ ...newPackage, features }), featureInput, setFeatureInput);
                      }
                    }}
                    placeholder="Add a feature..."
                    className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-fight-red"
                  />
                  <button
                    type="button"
                    onClick={() => addFeature(newPackage.features, (features) => setNewPackage({ ...newPackage, features }), featureInput, setFeatureInput)}
                    className="px-3 py-2 bg-fight-red text-white rounded-lg hover:bg-fight-red/90"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {newPackage.features.map((feature, idx) => (
                    <span
                      key={idx}
                      className="bg-gray-800 text-gray-300 px-2 py-1 rounded text-sm flex items-center gap-1"
                    >
                      {feature}
                      <button
                        type="button"
                        onClick={() => removeFeature(newPackage.features, (features) => setNewPackage({ ...newPackage, features }), feature)}
                        className="text-gray-500 hover:text-red-400"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
              
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-gray-300 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-fight-red text-white rounded-lg hover:bg-fight-red/90 transition-colors"
                >
                  Create Package
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Edit Package Modal */}
      {showEditModal && editingPackage && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-gray-900 rounded-lg p-6 w-full max-w-md max-h-[90vh] overflow-y-auto"
          >
            <h2 className="text-xl font-bold text-white mb-4">Edit Package</h2>
            <form onSubmit={handleEditPackage} className="space-y-4">
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-1">Package Name</label>
                <input
                  type="text"
                  value={editingPackage.name}
                  onChange={(e) => setEditingPackage({ ...editingPackage, name: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-fight-red"
                  required
                />
              </div>
              
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-1">Description</label>
                <textarea
                  value={editingPackage.description || ''}
                  onChange={(e) => setEditingPackage({ ...editingPackage, description: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-fight-red"
                  rows={3}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-1">Base Price (ZAR/month)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editingPackage.price}
                    onChange={(e) => setEditingPackage({ ...editingPackage, price: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-fight-red"
                    required
                  />
                </div>
                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-1">Billing Frequency</label>
                  <select
                    value={editingPackage.billing_frequency}
                    onChange={(e) => setEditingPackage({ ...editingPackage, billing_frequency: e.target.value as BillingFrequency })}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-fight-red"
                  >
                    <option value="monthly">Monthly Billing</option>
                    <option value="6_month_upfront">6-Month Upfront</option>
                    <option value="12_month_upfront">12-Month Upfront</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-gray-300 text-sm font-medium mb-1">Status</label>
                <select
                  value={editingPackage.is_active ? 'active' : 'inactive'}
                  onChange={(e) => setEditingPackage({ ...editingPackage, is_active: e.target.value === 'active' })}
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-fight-red"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              
              {/* Features Section for Edit */}
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-1">Features</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={featureInput}
                    onChange={(e) => setFeatureInput(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addFeature(
                          editingPackage.features || [],
                          (features) => setEditingPackage({ ...editingPackage, features }),
                          featureInput,
                          setFeatureInput
                        );
                      }
                    }}
                    placeholder="Add feature..."
                    className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-fight-red"
                  />
                  <button
                    type="button"
                    onClick={() => addFeature(
                      editingPackage.features || [],
                      (features) => setEditingPackage({ ...editingPackage, features }),
                      featureInput,
                      setFeatureInput
                    )}
                    className="px-3 py-2 bg-fight-red text-white rounded-lg hover:bg-fight-red/90"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {(editingPackage.features || []).map((feature, index) => (
                    <span
                      key={index}
                      className="bg-gray-800 text-gray-300 px-2 py-1 rounded text-sm flex items-center gap-1"
                    >
                      {feature}
                      <button
                        type="button"
                        onClick={() => removeFeature(
                          editingPackage.features || [],
                          (features) => setEditingPackage({ ...editingPackage, features }),
                          feature
                        )}
                        className="text-gray-500 hover:text-red-400"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
              
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setEditingPackage(null);
                  }}
                  className="px-4 py-2 text-gray-300 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-fight-red text-white rounded-lg hover:bg-fight-red/90 transition-colors"
                >
                  Update Package
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default Packages;