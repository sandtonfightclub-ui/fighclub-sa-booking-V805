import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface Package {
  id: string;
  name: string;
}

interface PackageBenefit {
  id: string;
  package_id: string;
  one_on_one_sessions: number;
  two_on_one_sessions: number;
  group_classes: number;
  yoga_class: number;
  sparring: number;
  run_club: number;
  open_gym: number;
  benefits_reset_monthly: boolean;
}

const PackageBenefitsConfig: React.FC = () => {
  const [packages, setPackages] = useState<Package[]>([]);
  const [benefits, setBenefits] = useState<{ [key: string]: PackageBenefit }>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Fetch packages
      const { data: packagesData, error: packagesError } = await supabase
        .from('packages')
        .select('id, name')
        .eq('is_active', true)
        .order('name');

      if (packagesError) throw packagesError;

      // Fetch benefits
      const { data: benefitsData, error: benefitsError } = await supabase
        .from('package_benefits')
        .select('*');

      if (benefitsError) throw benefitsError;

      setPackages(packagesData || []);
      
      // Create a map of package_id to benefits
      const benefitsMap: { [key: string]: PackageBenefit } = {};
      (benefitsData || []).forEach((benefit: PackageBenefit) => {
        benefitsMap[benefit.package_id] = benefit;
      });
      setBenefits(benefitsMap);
    } catch (error: any) {
      console.error('Error fetching data:', error.message);
      alert('Error loading data: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBenefitChange = (packageId: string, field: string, value: number | boolean) => {
    console.log(`Benefit change: ${field} = ${value} for package ${packageId}`);
    setBenefits(prev => {
      const existingBenefit = prev[packageId] || {
        id: '',
        package_id: packageId,
        one_on_one_sessions: 0,
        two_on_one_sessions: 0,
        group_classes: 0,
        yoga_class: 0,
        sparring: 0,
        run_club: 0,
        open_gym: 0,
        benefits_reset_monthly: true
      };
      
      return {
        ...prev,
        [packageId]: {
          ...existingBenefit,
          [field]: value
        }
      };
    });
  };

  const saveBenefits = async (packageId: string) => {
    setSaving(true);
    try {
      const benefit = benefits[packageId];
      console.log('Saving benefits:', { packageId, benefit });
      
      if (!benefit) {
        console.error('No benefit data found for package:', packageId);
        alert('No benefit data to save');
        setSaving(false);
        return;
      }
      
      if (benefit.id) {
        // Update existing
        const { error } = await supabase
          .from('package_benefits')
          .update({
            one_on_one_sessions: benefit.one_on_one_sessions,
            two_on_one_sessions: benefit.two_on_one_sessions,
            group_classes: benefit.group_classes,
            yoga_class: benefit.yoga_class,
            sparring: benefit.sparring,
            run_club: benefit.run_club,
            open_gym: benefit.open_gym,
            benefits_reset_monthly: benefit.benefits_reset_monthly
          })
          .eq('id', benefit.id);

        if (error) throw error;
      } else {
        // Create new
        const { error } = await supabase
          .from('package_benefits')
          .insert({
            package_id: packageId,
            one_on_one_sessions: benefit.one_on_one_sessions || 0,
            two_on_one_sessions: benefit.two_on_one_sessions || 0,
            group_classes: benefit.group_classes || 0,
            yoga_class: benefit.yoga_class || 0,
            sparring: benefit.sparring || 0,
            run_club: benefit.run_club || 0,
            open_gym: benefit.open_gym || 0,
            benefits_reset_monthly: benefit.benefits_reset_monthly || true
          });

        if (error) throw error;
      }

      alert('Benefits saved successfully!');
      fetchData();
    } catch (error: any) {
      console.error('Error saving benefits:', error.message);
      alert('Error saving benefits: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const getBenefitValue = (packageId: string, field: string): number | boolean => {
    const value = benefits[packageId]?.[field as keyof PackageBenefit];
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value;
    return 0;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-lg text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900">Package Benefits Configuration</h1>
        <p className="text-gray-600 mt-1">Configure numerical benefits for each membership package</p>
      </div>

      {/* Benefits Configuration */}
      <div className="space-y-6">
        {packages.map((pkg) => {
          const pkgBenefit = benefits[pkg.id] || {
            package_id: pkg.id,
            one_on_one_sessions: 0,
            two_on_one_sessions: 0,
            group_classes: 0,
            yoga_class: 0,
            sparring: 0,
            run_club: 0,
            open_gym: 0,
            benefits_reset_monthly: true
          } as PackageBenefit;

          return (
            <div key={pkg.id} className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">{pkg.name}</h2>
                <button
                  onClick={() => saveBenefits(pkg.id)}
                  disabled={saving}
                  className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors"
                >
                  {saving ? 'Saving...' : 'Save Benefits'}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    1-on-1 Sessions
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={pkgBenefit.one_on_one_sessions}
                    onChange={(e) => handleBenefitChange(pkg.id, 'one_on_one_sessions', parseInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    2-on-1 Sessions
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={pkgBenefit.two_on_one_sessions}
                    onChange={(e) => handleBenefitChange(pkg.id, 'two_on_one_sessions', parseInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Group Classes
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={pkgBenefit.group_classes}
                    onChange={(e) => handleBenefitChange(pkg.id, 'group_classes', parseInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
                  />
                  <p className="text-xs text-gray-500 mt-1">Use 999 for unlimited</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Yoga Classes
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={pkgBenefit.yoga_class}
                    onChange={(e) => handleBenefitChange(pkg.id, 'yoga_class', parseInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Sparring Sessions
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={pkgBenefit.sparring}
                    onChange={(e) => handleBenefitChange(pkg.id, 'sparring', parseInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Run Club
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={pkgBenefit.run_club}
                    onChange={(e) => handleBenefitChange(pkg.id, 'run_club', parseInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
                  />
                  <p className="text-xs text-gray-500 mt-1">Use 999 for unlimited</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Open Gym
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={pkgBenefit.open_gym}
                    onChange={(e) => handleBenefitChange(pkg.id, 'open_gym', parseInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-gray-900"
                  />
                </div>

                <div className="flex items-center">
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pkgBenefit.benefits_reset_monthly}
                      onChange={(e) => handleBenefitChange(pkg.id, 'benefits_reset_monthly', e.target.checked)}
                      className="mr-2 h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded"
                    />
                    <span className="text-sm font-medium text-gray-700">Reset Monthly</span>
                  </label>
                </div>
              </div>

              {/* Visual Summary */}
              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">Benefits Summary</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  <div>
                    <span className="text-gray-600">1-on-1:</span>
                    <span className="ml-2 font-semibold text-gray-900">{pkgBenefit.one_on_one_sessions}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">2-on-1:</span>
                    <span className="ml-2 font-semibold text-gray-900">{pkgBenefit.two_on_one_sessions}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Group:</span>
                    <span className="ml-2 font-semibold text-gray-900">
                      {pkgBenefit.group_classes >= 999 ? 'Unlimited' : pkgBenefit.group_classes}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Yoga:</span>
                    <span className="ml-2 font-semibold text-gray-900">{pkgBenefit.yoga_class}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Sparring:</span>
                    <span className="ml-2 font-semibold text-gray-900">{pkgBenefit.sparring}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Run Club:</span>
                    <span className="ml-2 font-semibold text-gray-900">
                      {pkgBenefit.run_club >= 999 ? 'Unlimited' : pkgBenefit.run_club}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Open Gym:</span>
                    <span className="ml-2 font-semibold text-gray-900">{pkgBenefit.open_gym}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Reset:</span>
                    <span className="ml-2 font-semibold text-gray-900">
                      {pkgBenefit.benefits_reset_monthly ? 'Monthly' : 'Never'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PackageBenefitsConfig;
