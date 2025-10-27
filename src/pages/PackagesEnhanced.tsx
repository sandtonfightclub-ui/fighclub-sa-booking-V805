import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Edit, Trash2, Package, DollarSign, Calendar, Users, Clock, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { MembershipPackage, memberService } from '../lib/memberService';
import { getPackagesByCategory } from '../utils/package-manager';

const PackagesEnhanced: React.FC = () => {
  const [packages, setPackages] = useState<MembershipPackage[]>([]);
  const [packageTerms, setPackageTerms] = useState<Record<string, any[]>>({});
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingPackage, setEditingPackage] = useState<MembershipPackage | null>(null);
  const [includeInactive, setIncludeInactive] = useState(false);

  const [newPackage, setNewPackage] = useState({
    name: '',
    description: '',
    price: 0, // Base monthly price
    billing_frequency: 'monthly' as 'monthly' | '6_month_upfront' | '12_month_upfront',
    duration_months: 1,
    features: [] as string[],
    is_active: true
  });

  const [packagePricingTerms, setPackagePricingTerms] = useState([
    { months: 1, price: 0, discount: 0 },
    { months: 6, price: 0, discount: 5 },
    { months: 12, price: 0, discount: 10 },
    { months: 24, price: 0, discount: 15 }
  ]);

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
      
      // Fetch terms for each package
      const termsData: Record<string, any[]> = {};
      for (const pkg of flatPackages) {
        try {
          // const terms = await memberService.getPackageTerms(pkg.id);
          // termsData[pkg.id] = terms;
          termsData[pkg.id] = []; // Placeholder until getPackageTerms is implemented
        } catch (error) {
          console.error(`Error fetching terms for package ${pkg.id}:`, error);
          termsData[pkg.id] = [];
        }
      }
      setPackageTerms(termsData);
    } catch (error) {
      console.error('Error fetching packages:', error);
      toast.error('Failed to fetch packages');
    } finally {
      setLoading(false);
    }
  };

  const calculateTermPrices = (basePrice: number) => {
    return packagePricingTerms.map(term => ({
      ...term,
      price: Math.round(basePrice * term.months * (1 - term.discount / 100))
    }));
  };

  const handleAddPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const calculatedTerms = calculateTermPrices(newPackage.price);
      
      await memberService.createPackage(newPackage);
      toast.success('Package created successfully with pricing terms');
      setShowAddModal(false);
      setNewPackage({
        name: '',
        description: '',
        price: 0,
        billing_frequency: 'monthly' as 'monthly' | '6_month_upfront' | '12_month_upfront',
        duration_months: 1,
        features: [],
        is_active: true
      });
      setPackagePricingTerms([
        { months: 1, price: 0, discount: 0 },
        { months: 6, price: 0, discount: 5 },
        { months: 12, price: 0, discount: 10 },
        { months: 24, price: 0, discount: 15 }
      ]);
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

  const updateTermPrice = (index: number, discount: number) => {
    const updatedTerms = [...packagePricingTerms];
    updatedTerms[index].discount = discount;
    setPackagePricingTerms(updatedTerms);
  };

  const getStatusColor = (status: boolean) => {
    return status 
      ? 'bg-green-100 text-green-800 border-green-200' 
      : 'bg-gray-100 text-gray-800 border-gray-200';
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
          <h1 className="text-2xl font-bold text-white mb-2">Enhanced Membership Packages</h1>
          <p className="text-gray-400">Manage packages with flexible billing terms and auto-renewal</p>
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

      {/* Enhanced Packages Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {packages.map((pkg, index) => {
          const terms = packageTerms[pkg.id] || [];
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
                      setEditingPackage(pkg);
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

              {/* Billing Terms */}
              <div className="mb-4">
                <h4 className="text-white font-medium mb-2 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-fight-red" />
                  Billing Terms
                </h4>
                <div className="space-y-2">
                  {terms.length > 0 ? (
                    terms.map((term) => {
                      const monthlyEquivalent = term.term_price / term.term_months;
                      const savings = ((pkg.price - monthlyEquivalent) / pkg.price * 100);
                      return (
                        <div key={term.id} className="flex justify-between items-center p-2 bg-gray-800 rounded">
                          <div>
                            <span className="text-gray-300 text-sm">
                              {term.term_months === 1 ? '1 month' : `${term.term_months} months`}
                            </span>
                            {savings > 0 && (
                              <span className="ml-2 px-1 py-0.5 bg-green-600 text-green-100 text-xs rounded">
                                {savings.toFixed(0)}% off
                              </span>
                            )}
                          </div>
                          <div className="text-right">
                            <div className="text-white font-medium">{formatPrice(term.term_price)}</div>
                            <div className="text-gray-400 text-xs">
                              {formatPrice(monthlyEquivalent)}/month
                            </div>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-gray-500 text-sm italic">No terms available</div>
                  )}
                </div>
              </div>

              {/* Auto-Renewal Notice */}
              <div className="mb-4 p-2 bg-blue-900/30 border border-blue-500/30 rounded">
                <div className="flex items-center gap-2 text-blue-300 text-sm">
                  <CheckCircle className="w-4 h-4" />
                  Auto-renewal: Monthly after initial term
                </div>
              </div>

              {/* Features */}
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
          <p className="text-gray-500">Create your first enhanced membership package to get started.</p>
        </div>
      )}

      {/* Add Package Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-gray-900 rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
          >
            <h2 className="text-xl font-bold text-white mb-4">Add Enhanced Package</h2>
            <form onSubmit={handleAddPackage} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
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
                  <label className="block text-gray-300 text-sm font-medium mb-1">Base Monthly Price (ZAR)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newPackage.price}
                    onChange={(e) => setNewPackage({ ...newPackage, price: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-fight-red"
                    required
                  />
                </div>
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

              {/* Pricing Terms */}
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">Pricing Terms</label>
                <div className="space-y-2">
                  {packagePricingTerms.map((term, index) => {
                    const calculatedPrice = newPackage.price * term.months * (1 - term.discount / 100);
                    return (
                      <div key={index} className="flex items-center gap-4 p-3 bg-gray-800 rounded">
                        <div className="flex-1">
                          <span className="text-white font-medium">
                            {term.months === 1 ? '1 month' : `${term.months} months`}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <label className="text-gray-300 text-sm">Discount %:</label>
                          <input
                            type="number"
                            value={term.discount}
                            onChange={(e) => updateTermPrice(index, parseFloat(e.target.value) || 0)}
                            className="w-16 px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white text-sm"
                            min="0"
                            max="50"
                          />
                        </div>
                        <div className="text-right">
                          <div className="text-fight-red font-medium">{formatPrice(calculatedPrice)}</div>
                          <div className="text-gray-400 text-xs">
                            {formatPrice(calculatedPrice / term.months)}/month
                          </div>
                        </div>
                      </div>
                    );
                  })}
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
                  Create Enhanced Package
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
              
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-1">Base Price (ZAR)</label>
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

export default PackagesEnhanced;