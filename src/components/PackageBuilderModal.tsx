import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';

interface PackageBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Package {
  id: string;
  name: string;
  description: string;
  price: number;
  billing_frequency: string;
  duration_months: number;
  type: string;
  package_category: string | null;
}

const PackageBuilderModal: React.FC<PackageBuilderModalProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  
  // Simple state for the exact flow
  const [whoTraining, setWhoTraining] = useState(''); // 'just-me' or 'me-and-partner'
  const [sessionType, setSessionType] = useState(''); // 'group' or 'personal'
  const [sessionsPerWeek, setSessionsPerWeek] = useState(''); // '1', '2', or '3'
  const [selectedPackageId, setSelectedPackageId] = useState('');
  
  const [isJoinEnabled, setIsJoinEnabled] = useState(false);

  // Load packages from database
  useEffect(() => {
    const fetchPackages = async () => {
      if (!isOpen) return;
      
      console.log('📡 Loading packages from database...');
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('packages')
          .select('*')
          .order('price');
        
        if (error) throw error;
        console.log('✅ Loaded', data?.length || 0, 'packages from database');
        setPackages(data || []);
      } catch (err) {
        console.error('❌ Error loading packages:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchPackages();
  }, [isOpen]);

  const resetForm = () => {
    setWhoTraining('');
    setSessionType('');
    setSessionsPerWeek('');
    setSelectedPackageId('');
    setStep(1);
    setIsJoinEnabled(false);
  };

  const handleModalClose = () => {
    resetForm();
    onClose();
  };

  const handlePackageSelect = (packageId: string) => {
    setSelectedPackageId(packageId);
    setIsJoinEnabled(true);
  };

  // Determine which step to show based on selections
  const getCurrentStep = () => {
    if (!whoTraining) return 1;
    if (!sessionType) return 2;
    if (sessionType === 'personal' && !sessionsPerWeek) return 3;
    return 4; // Show packages
  };

  const currentStep = getCurrentStep();

  // Get filtered packages based on selections
  const getFilteredPackages = (): Package[] => {
    console.log('🔍 DEBUGGING - Current state:', { whoTraining, sessionType, sessionsPerWeek });
    console.log('📦 Total packages loaded:', packages.length);
    
    if (packages.length === 0) {
      console.log('❌ NO PACKAGES LOADED!');
      return [];
    }
    
    // Basic validation
    if (!whoTraining || !sessionType) {
      console.log('❌ Missing selection criteria:', { whoTraining, sessionType, sessionsPerWeek });
      return [];
    }
    
    // sessionsPerWeek is only required for personal training, not group sessions
    if (sessionType === 'personal' && !sessionsPerWeek) {
      console.log('❌ Personal training requires sessions per week selection');
      return [];
    }
    
    console.log('🧠 Starting filtering for:', whoTraining, sessionType, sessionsPerWeek);
    
    // Filter by package category based on selections
    let filtered = packages;
    
    if (sessionType === 'group') {
      if (whoTraining === 'just-me') {
        filtered = filtered.filter(pkg => pkg.package_category === 'Group Classes');
      } else {
        filtered = filtered.filter(pkg => pkg.package_category === 'Group Classes Duo');
      }
    } else if (sessionType === 'personal') {
      if (whoTraining === 'just-me') {
        filtered = filtered.filter(pkg => pkg.package_category === '1-on-1 Sessions');
      } else {
        filtered = filtered.filter(pkg => pkg.package_category === '2-on-1 Sessions');
      }
      
      // For personal training, also filter by sessions per week
      if (sessionsPerWeek) {
        const sessionPattern = `x${sessionsPerWeek} session`;
        filtered = filtered.filter(pkg => {
          const matches = pkg.name.toLowerCase().includes(sessionPattern);
          console.log(`${matches ? '✅' : '❌'} ${pkg.name} (contains "${sessionPattern}")`);
          return matches;
        });
      }
    }
    
    console.log('🔍 After category filter:', filtered.length, 'packages');
    
    console.log('✅ Final filtered packages:', filtered.length);
    if (filtered.length > 0) {
      console.log('📋 Filtered packages:');
      filtered.forEach((pkg, i) => console.log(`${i+1}. ${pkg.name}`));
    }
    
    return filtered;
  };

  console.log('🔄 Re-rendering with state:', { whoTraining, sessionType, sessionsPerWeek, packagesCount: packages.length });
  const filteredPackages = getFilteredPackages();

  const groupedFilteredPackages = React.useMemo(() => {
    const groups: Record<string, Package[]> = {}
    filteredPackages.forEach(pkg => {
      const category = pkg.package_category || 'Other'
      if (!groups[category]) groups[category] = []
      groups[category].push(pkg)
    })
    
    // Define category order
    const categoryOrder = ['Group Classes', 'Group Classes Duo', '1-on-1 Sessions', '2-on-1 Sessions', 'Other']
    const sorted: Record<string, Package[]> = {}
    categoryOrder.forEach(cat => {
      if (groups[cat]) {
        sorted[cat] = groups[cat].sort((a, b) => {
          // Sort by billing frequency first (monthly before upfront), then by price
          if (a.billing_frequency !== b.billing_frequency) {
            return a.billing_frequency === 'monthly' ? -1 : 1
          }
          return parseFloat(a.price.toString()) - parseFloat(b.price.toString())
        })
      }
    })
    return sorted
  }, [filteredPackages]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black bg-opacity-75" 
        onClick={handleModalClose}
      />
      
      {/* Modal Dialog */}
      <div className="relative bg-gray-900 rounded-2xl w-full max-w-4xl max-h-[92vh] mx-4 flex flex-col shadow-2xl">
        {/* Close Button */}
        <button
          onClick={handleModalClose}
          className="absolute top-2 right-3 text-white text-4xl leading-none hover:text-red-500 transition-colors z-10 w-10 h-10 flex items-center justify-center"
          aria-label="Close"
        >
          ×
        </button>
        
        {/* Form Content */}
        <div className="p-6 overflow-auto">
          <div className="bg-gray-800 text-white p-6 rounded-2xl">
            <h2 className="text-center text-2xl font-black mb-6">FIGHTCLUB PACKAGE BUILDER</h2>
            
            {loading && (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600 mx-auto mb-4"></div>
                <p className="text-gray-300">Loading packages...</p>
              </div>
            )}
            
            {!loading && (
              <>
                {/* Step 1: Who is training? */}
                {currentStep === 1 && (
                  <div className="space-y-4">
                    <h3 className="text-xl font-bold mb-4">Who is training?</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <button
                        type="button"
                        onClick={() => setWhoTraining('just-me')}
                        className={`p-6 rounded-xl border-2 transition-all ${
                          whoTraining === 'just-me'
                            ? 'border-red-500 bg-red-900/20'
                            : 'border-gray-600 hover:border-gray-500'
                        }`}
                      >
                        <div className="text-center">
                          <div className="font-bold text-lg mb-2">Just me</div>
                          <div className="text-sm text-gray-300">Individual membership</div>
                        </div>
                      </button>
                      
                      <button
                        type="button"
                        onClick={() => setWhoTraining('me-and-partner')}
                        className={`p-6 rounded-xl border-2 transition-all ${
                          whoTraining === 'me-and-partner'
                            ? 'border-red-500 bg-red-900/20'
                            : 'border-gray-600 hover:border-gray-500'
                        }`}
                      >
                        <div className="text-center">
                          <div className="font-bold text-lg mb-2">Me and a partner</div>
                          <div className="text-sm text-gray-300">Duo membership</div>
                        </div>
                      </button>
                    </div>
                  </div>
                )}

                {/* Step 2: What sessions do you prefer? */}
                {currentStep === 2 && (
                  <div className="space-y-4">
                    <h3 className="text-xl font-bold mb-4">What sessions do you prefer?</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <button
                        type="button"
                        onClick={() => setSessionType('group')}
                        className={`p-6 rounded-xl border-2 transition-all ${
                          sessionType === 'group'
                            ? 'border-red-500 bg-red-900/20'
                            : 'border-gray-600 hover:border-gray-500'
                        }`}
                      >
                        <div className="text-center">
                          <div className="font-bold text-lg mb-2">Group Sessions</div>
                          <div className="text-sm text-gray-300">BoxFit Unlimited classes + open gym access</div>
                        </div>
                      </button>
                      
                      <button
                        type="button"
                        onClick={() => setSessionType('personal')}
                        className={`p-6 rounded-xl border-2 transition-all ${
                          sessionType === 'personal'
                            ? 'border-red-500 bg-red-900/20'
                            : 'border-gray-600 hover:border-gray-500'
                        }`}
                      >
                        <div className="text-center">
                          <div className="font-bold text-lg mb-2">Personal Training Sessions</div>
                          <div className="text-sm text-gray-300">1-on-1 or 2-on-1 focused training</div>
                        </div>
                      </button>
                    </div>
                  </div>
                )}

                {/* Step 3: How many sessions per week? (Only for Personal Training) */}
                {currentStep === 3 && sessionType === 'personal' && (
                  <div className="space-y-4">
                    <h3 className="text-xl font-bold mb-4">How many sessions per week do you want to do?</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {['1', '2', '3'].map(num => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setSessionsPerWeek(num)}
                          className={`p-6 rounded-xl border-2 transition-all ${
                            sessionsPerWeek === num
                              ? 'border-red-500 bg-red-900/20'
                              : 'border-gray-600 hover:border-gray-500'
                          }`}
                        >
                          <div className="text-center">
                            <div className="font-bold text-lg">{num} session{num !== '1' ? 's' : ''}</div>
                            <div className="text-sm text-gray-300">per week</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Step 4: Package Selection */}
                {currentStep === 4 && (
                  <div className="space-y-4">
                    <h3 className="text-xl font-bold mb-4">Choose Your Package</h3>
                    
                    {/* Package Benefits Info */}
                    <div className="border border-gray-600 rounded-xl p-4 bg-gray-700 mb-6">
                      <h4 className="text-center text-lg font-bold mb-3">What You Get</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-gray-200">
                        {sessionType === 'group' ? (
                          <>
                            <div className="flex items-start">
                              <span className="text-red-500 mr-2">✓</span>
                              Unlimited Group Classes
                            </div>
                            <div className="flex items-start">
                              <span className="text-red-500 mr-2">✓</span>
                              1 × Personal Training Session Per Month
                            </div>
                            <div className="flex items-start">
                              <span className="text-red-500 mr-2">✓</span>
                              Open Gym, Yoga, Sparring & Run Club
                            </div>
                            <div className="flex items-start">
                              <span className="text-red-500 mr-2">✓</span>
                              Access to any Fight Club gym
                            </div>
                            <div className="flex items-start">
                              <span className="text-red-500 mr-2">✓</span>
                              7-day trial — cancel within 7 days at no charge
                            </div>
                            <div className="flex items-start md:col-span-2">
                              <span className="text-red-500 mr-2">✓</span>
                              Class times: 5am • 6am • 7am • 8am • 9am • 12:30pm • 4pm • 5pm • 6pm • 7pm
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="flex items-start">
                              <span className="text-red-500 mr-2">✓</span>
                              {sessionsPerWeek} × {whoTraining === 'just-me' ? '1-on-1' : '2-on-1'} Sessions Per Week
                            </div>
                            <div className="flex items-start">
                              <span className="text-red-500 mr-2">✓</span>
                              Unlimited Group Classes Included
                            </div>
                            <div className="flex items-start">
                              <span className="text-red-500 mr-2">✓</span>
                              Session times 5am–8pm
                            </div>
                            <div className="flex items-start">
                              <span className="text-red-500 mr-2">✓</span>
                              Open Gym, Yoga, Sparring & Run Club
                            </div>
                            <div className="flex items-start">
                              <span className="text-red-500 mr-2">✓</span>
                              Access to any Fight Club gym
                            </div>
                            <div className="flex items-start md:col-span-2">
                              <span className="text-red-500 mr-2">✓</span>
                              7-day trial — cancel within 7 days at no charge
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                    
                    {/* Package Options */}
                    {Object.keys(groupedFilteredPackages).length > 0 ? (
                      <div className="space-y-4 mb-4">
                        {Object.entries(groupedFilteredPackages).map(([category, categoryPackages]) => (
                          <div key={category}>
                            <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">{category}</h4>
                            <div className="space-y-3">
                              {categoryPackages.map(pkg => (
                                <div 
                                  key={pkg.id}
                                  className={`p-4 border rounded-xl cursor-pointer transition-all duration-200 ${
                                    selectedPackageId === pkg.id
                                      ? 'border-red-500 bg-red-900/20'
                                      : 'border-gray-600 hover:border-gray-500'
                                  }`}
                                  onClick={() => handlePackageSelect(pkg.id)}
                                >
                                  <div className="flex justify-between items-center">
                                    <div className="flex-1">
                                      <h4 className="text-white font-semibold">{pkg.name}</h4>
                                      <p className="text-gray-300 text-sm">{pkg.description}</p>
                                      {pkg.billing_frequency === 'upfront' && (
                                        <p className="text-green-400 text-sm font-medium mt-1">
                                          Save on upfront payment!
                                        </p>
                                      )}
                                    </div>
                                    <div className="text-right ml-4">
                                      <div className="text-red-500 font-bold text-lg">
                                        R{parseFloat(pkg.price.toString()).toFixed(0)}
                                        {pkg.billing_frequency === 'monthly' ? '/month' : ' upfront'}
                                      </div>
                                      <div className="text-gray-400 text-sm">
                                        {pkg.duration_months} month{pkg.duration_months > 1 ? 's' : ''}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-gray-300">
                        <p>No packages available for your selection. Please try different options.</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Back Button */}
                {currentStep > 1 && (
                  <div className="flex justify-start mt-6">
                    <button
                      onClick={() => {
                        if (currentStep === 2) {
                          setWhoTraining('');
                          setSessionType('');
                          setSessionsPerWeek('');
                          setSelectedPackageId('');
                          setIsJoinEnabled(false);
                        } else if (currentStep === 3) {
                          setSessionType('');
                          setSessionsPerWeek('');
                          setSelectedPackageId('');
                          setIsJoinEnabled(false);
                        } else if (currentStep === 4) {
                          if (sessionType === 'personal') {
                            setSessionsPerWeek('');
                          } else {
                            setSessionType('');
                          }
                          setSelectedPackageId('');
                          setIsJoinEnabled(false);
                        }
                      }}
                      className="px-6 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
                    >
                      ← Back
                    </button>
                  </div>
                )}
              </>
            )}

            {/* Join Button */}
            <div className="sticky bottom-0 bg-gradient-to-t from-gray-800 to-transparent pt-6 pb-1 mt-6">
              <button
                onClick={() => {
                  if (isJoinEnabled && selectedPackageId) {
                    // Pass package ID via state, not URL - this ensures reliable package selection
                    navigate('/join', { state: { packageId: selectedPackageId } });
                  }
                }}
                className={`block w-full text-center py-3 px-6 rounded-full font-black text-sm uppercase transition-all duration-200 ${
                  isJoinEnabled 
                    ? 'bg-red-600 text-white hover:bg-red-700 shadow-lg cursor-pointer'
                    : 'bg-gray-600 text-gray-400 cursor-not-allowed'
                }`}
                disabled={!isJoinEnabled}
              >
                JOIN NOW
              </button>
            </div>

            {/* Progress Hint */}
            <div className="text-center text-sm text-gray-400 mt-3">
              {currentStep === 1 && "Start by choosing who will be training"}
              {currentStep === 2 && "Select your preferred session type"}
              {currentStep === 3 && "Choose your weekly session frequency"}
              {currentStep === 4 && selectedPackageId && "Ready — click JOIN NOW"}
              {currentStep === 4 && !selectedPackageId && "Select a package to continue"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PackageBuilderModal;