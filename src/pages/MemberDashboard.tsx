import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { QRCodeSVG } from 'qrcode.react';
import ClientBookingCalendar from './ClientBookingCalendar';
import MyBookedSessions from './MyBookedSessions';
import PopupMerchStore from './MerchStore';
import PopupMemberInvoicesDashboard from './MemberInvoicesDashboard';
import PopupMemberTicketDashboard from './MemberTicketDashboard';
import FCFriends from './FCFriends';

interface MemberData {
  id: string;
  member_id: string;
  first_name: string;
  last_name: string;
  email: string;
  membership_status: string;
  package_id: string;
  branch: string | null;
}

interface PackageData {
  name: string;
  type: string;
}

interface BenefitAllocation {
  one_on_one_remaining: number;
  two_on_one_remaining: number;
  group_classes_remaining: number;
  yoga_class_remaining: number;
  sparring_remaining: number;
  run_club_remaining: number;
  open_gym_remaining: number;
}

interface PackageBenefits {
  one_on_one_sessions: number;
  two_on_one_sessions: number;
  group_classes: number;
  yoga_class: number;
  sparring: number;
  run_club: number;
  open_gym: number;
}

interface MembershipStats {
  sessionsThisMonth: number;
  sessionsRemaining: number;
  totalMonthlyAllocation: number;
  achievements: number;
  totalPoints: number;
  locationCount: number;
}

const MemberDashboard = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [memberData, setMemberData] = useState<MemberData | null>(null);
  const [packageData, setPackageData] = useState<PackageData | null>(null);
  const [benefitAllocation, setBenefitAllocation] = useState<BenefitAllocation | null>(null);
  const [packageBenefits, setPackageBenefits] = useState<PackageBenefits | null>(null);
  const [stats, setStats] = useState<MembershipStats>({
    sessionsThisMonth: 0,
    sessionsRemaining: 0,
    totalMonthlyAllocation: 0,
    achievements: 0,
    totalPoints: 0,
    locationCount: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [showQRModal, setShowQRModal] = useState(false);
  const [showBookSessionsModal, setShowBookSessionsModal] = useState(false);
  const [showMyBookingsModal, setShowMyBookingsModal] = useState(false);
  
  // Quick Action Popups
  const [showMerchStoreModal, setShowMerchStoreModal] = useState(false);
  const [showInvoicesModal, setShowInvoicesModal] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [showFCFriendsModal, setShowFCFriendsModal] = useState(false);
  const [showUpdateDetailsModal, setShowUpdateDetailsModal] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [dailyQRCode, setDailyQRCode] = useState<string | null>(null);
  const [qrLoading, setQrLoading] = useState(false);

  useEffect(() => {
    fetchMemberData();
  }, []);

  useEffect(() => {
    if (memberData?.id) {
      fetchDailyQRCode();
    }
  }, [memberData]);

  useEffect(() => {
    // Refresh data when refreshTrigger changes (after booking)
    if (refreshTrigger > 0) {
      fetchMemberData();
    }
  }, [refreshTrigger]);

  // Function to trigger data refresh (used by child components)
  const handleDataRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  const fetchMemberData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      
      if (userError) throw userError;
      if (!user) throw new Error('No authenticated user');

      // Fetch member profile with package info
      const { data: memberProfile, error: profileError } = await supabase
        .from('members')
        .select('id, member_id, first_name, last_name, email, membership_status, package_id, branch')
        .eq('user_id', user.id)
        .maybeSingle();

      if (profileError) throw profileError;
      if (!memberProfile) throw new Error('Member profile not found');
      setMemberData(memberProfile);

      // Fetch package details
      if (memberProfile.package_id) {
        const { data: packageInfo, error: packageError } = await supabase
          .from('packages')
          .select('name, type')
          .eq('id', memberProfile.package_id)
          .maybeSingle();

        if (packageError) {
          console.error('Error fetching package info:', packageError);
        } else if (packageInfo) {
          setPackageData(packageInfo);
        } else {
          console.error('Package info not found for package_id:', memberProfile.package_id);
        }

        // Fetch package benefits (total allocation) - can be multiple rows
        const { data: pkgBenefitsList, error: pkgBenefitsError } = await supabase
          .from('package_benefits')
          .select('*')
          .eq('package_id', memberProfile.package_id);

        if (!pkgBenefitsError && pkgBenefitsList && pkgBenefitsList.length > 0) {
          // Aggregate benefits from all rows
          const aggregated: PackageBenefits = {
            one_on_one_sessions: 0,
            two_on_one_sessions: 0,
            group_classes: 0,
            yoga_class: 0,
            sparring: 0,
            run_club: 0,
            open_gym: 0
          };
          
          pkgBenefitsList.forEach(benefit => {
            const sessionType = benefit.session_type.toLowerCase().replace(/[^a-z0-9]+/g, '_');
            const count = benefit.allocation_count || 0;
            
            // Map session types to benefit fields
            if (sessionType.includes('1_on_1') || sessionType === '1on1') {
              aggregated.one_on_one_sessions += count;
            } else if (sessionType.includes('2_on_1') || sessionType === '2on1') {
              aggregated.two_on_one_sessions += count;
            } else if (sessionType.includes('group')) {
              aggregated.group_classes += count;
            } else if (sessionType.includes('yoga')) {
              aggregated.yoga_class += count;
            } else if (sessionType.includes('sparring')) {
              aggregated.sparring += count;
            } else if (sessionType.includes('run')) {
              aggregated.run_club += count;
            } else if (sessionType.includes('open') || sessionType.includes('gym')) {
              aggregated.open_gym += count;
            }
          });
          
          setPackageBenefits(aggregated);
        }
      }

      // Fetch member benefit allocations (remaining sessions)
      const { data: benefits, error: benefitsError } = await supabase
        .from('member_benefit_allocations')
        .select('*')
        .eq('member_id', memberProfile.id)
        .maybeSingle();

      if (benefitsError) {
        console.error('Error fetching benefit allocations:', benefitsError);
      } else if (benefits) {
        setBenefitAllocation(benefits);
      } else {
        console.error('Benefit allocations not found for member_id:', memberProfile.id);
      }

      // Fetch sessions taken this month (October 2025)
      const { data: sessionsUsage, error: sessionsError } = await supabase
        .from('session_usage')
        .select('session_type')
        .eq('member_id', memberProfile.id)
        .gte('session_date', '2025-10-01')
        .lt('session_date', '2025-11-01');

      // Count total locations
      const { count: locationCount } = await supabase
        .from('locations')
        .select('*', { count: 'exact', head: true });

      // Calculate stats
      const sessionsThisMonth = sessionsUsage?.length || 0;
      
      let totalRemaining = 0;
      let totalAllocation = 0;
      
      if (benefits) {
        totalRemaining = 
          (benefits.one_on_one_remaining || 0) +
          (benefits.two_on_one_remaining || 0) +
          (benefits.group_classes_remaining || 0) +
          (benefits.yoga_class_remaining || 0) +
          (benefits.sparring_remaining || 0) +
          (benefits.run_club_remaining || 0) +
          (benefits.open_gym_remaining || 0);
      }

      if (packageBenefits) {
        totalAllocation = 
          (packageBenefits.one_on_one_sessions || 0) +
          (packageBenefits.two_on_one_sessions || 0) +
          (packageBenefits.group_classes || 0) +
          (packageBenefits.yoga_class || 0) +
          (packageBenefits.sparring || 0) +
          (packageBenefits.run_club || 0) +
          (packageBenefits.open_gym || 0);
      }

      setStats({
        sessionsThisMonth,
        sessionsRemaining: totalRemaining,
        totalMonthlyAllocation: totalAllocation,
        achievements: 0, // TODO: Implement achievements system
        totalPoints: 0, // TODO: Implement points system
        locationCount: locationCount || 17
      });

    } catch (err: any) {
      setError(err.message || 'Failed to load member data');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchDailyQRCode = async () => {
    if (!memberData?.id) return;
    
    setQrLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      
      const { data, error } = await supabase
        .from('daily_qr_codes')
        .select('qr_code_data')
        .eq('member_id', memberData.id)
        .eq('valid_date', today)
        .eq('is_active', true)
        .maybeSingle();

      if (!error && data) {
        setDailyQRCode(data.qr_code_data);
      } else {
        // Fallback to member ID if no QR code found
        setDailyQRCode(memberData.id);
      }
    } catch (err) {
      console.error('Error fetching daily QR code:', err);
      setDailyQRCode(memberData.id);
    } finally {
      setQrLoading(false);
    }
  };

  const handleMenuClick = (menuItem: string) => {
    setActiveMenu(menuItem);
    // Show coming soon notification
    setTimeout(() => setActiveMenu(null), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-white text-xl">Loading your dashboard...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-red-500 text-xl">Error: {error}</div>
      </div>
    );
  }

  if (!memberData) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-white text-xl">Member data not found</div>
      </div>
    );
  }

  const monthlyProgress = stats.totalMonthlyAllocation > 0 
    ? Math.round((stats.sessionsThisMonth / stats.totalMonthlyAllocation) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 text-white">
      {/* Header */}
      <header className="bg-black/50 backdrop-blur-sm border-b border-gray-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <img 
                src="/media/logo.png" 
                alt="Fight Club SA Logo" 
                className="h-12 w-auto"
              />
              <div>
                <h1 className="text-2xl font-bold">Fight Club SA</h1>
                <p className="text-sm text-gray-400">Member Dashboard</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={() => setShowQRModal(true)}
                className="flex items-center gap-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white px-4 py-2 rounded-lg transition-all duration-200 shadow-lg hover:shadow-red-500/50"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                </svg>
                <span className="font-medium">My QR Code</span>
              </button>
              <div className="text-right">
                <p className="text-sm text-gray-400">Welcome back,</p>
                <p className="font-semibold text-red-500">{memberData.first_name} {memberData.last_name}</p>
              </div>
              <button
                onClick={async () => {
                  await logout();
                  navigate('/');
                }}
                className="flex items-center gap-2 bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-all duration-200"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span className="font-medium">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">


        {/* Quick Actions */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold mb-6">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <button
              onClick={() => setShowMerchStoreModal(true)}
              className="bg-white hover:bg-gray-100 text-black p-4 rounded-lg font-medium transition-all duration-200"
            >
              Merch Store
            </button>
            <button
              onClick={() => setShowInvoicesModal(true)}
              className="bg-white hover:bg-gray-100 text-black p-4 rounded-lg font-medium transition-all duration-200"
            >
              Invoices
            </button>
            <button
              onClick={() => setShowSupportModal(true)}
              className="bg-white hover:bg-gray-100 text-black p-4 rounded-lg font-medium transition-all duration-200"
            >
              Support Tickets
            </button>
            <button
              onClick={() => setShowFCFriendsModal(true)}
              className="bg-white hover:bg-gray-100 text-black p-4 rounded-lg font-medium transition-all duration-200"
            >
              FC Friends
            </button>
            <button
              onClick={() => setShowUpdateDetailsModal(true)}
              className="bg-white hover:bg-gray-100 text-black p-4 rounded-lg font-medium transition-all duration-200"
            >
              Update Details
            </button>
          </div>
        </div>

        {/* Book Your Sessions - Black Styling */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold mb-6">Book Your Sessions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Book New Sessions Card - Black Styling */}
            <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-6 hover:bg-gray-800/70 transition-all cursor-pointer group"
                 onClick={() => setShowBookSessionsModal(true)}>
              <div className="flex items-center justify-between mb-3">
                <div className="bg-white/10 backdrop-blur-sm rounded-full p-3 group-hover:scale-110 transition-transform">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                </div>
                <svg className="w-5 h-5 text-white/60 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Book New Sessions</h3>
              <p className="text-gray-400 text-sm mb-4">
                Browse available sessions across all locations and book your spot in seconds
              </p>
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3 border border-white/20">
                <p className="text-xs text-gray-200 font-medium">✨ Interactive Calendar</p>
                <p className="text-xs text-gray-300 mt-1">Filter by location, trainer, and session type</p>
              </div>
            </div>

            {/* My Bookings Card - Black Styling */}
            <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-6 hover:bg-gray-800/70 transition-all cursor-pointer group"
                 onClick={() => setShowMyBookingsModal(true)}>
              <div className="flex items-center justify-between mb-3">
                <div className="bg-white/10 backdrop-blur-sm rounded-full p-3 group-hover:scale-110 transition-transform">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                  </svg>
                </div>
                <svg className="w-5 h-5 text-white/60 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">My Booked Sessions</h3>
              <p className="text-gray-400 text-sm mb-4">
                View, manage, and cancel your upcoming sessions
              </p>
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3 border border-white/20">
                <p className="text-xs text-gray-200 font-medium">📋 Session History</p>
                <p className="text-xs text-gray-300 mt-1">Track attendance and manage cancellations</p>
              </div>
            </div>
          </div>
        </div>



        {/* Session Breakdown - Package Name from Database */}
        {benefitAllocation && packageData && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
              <span className="text-red-500">●</span> {packageData.name}
            </h2>
            <div className="flex gap-6 overflow-x-auto pb-4" style={{scrollbarWidth: 'none', msOverflowStyle: 'none'}}>
              {benefitAllocation.group_classes_remaining >= -999 && (
                <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-8 hover:bg-gray-800/70 transition-all min-w-[280px] flex-shrink-0">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-3xl">🥊</span>
                    <span className="text-xs bg-blue-500/20 text-blue-400 px-3 py-1 rounded-full font-medium">
                      Group
                    </span>
                  </div>
                  <div className={`text-4xl font-bold mb-2 ${
                    benefitAllocation.group_classes_remaining < 0 ? 'text-red-400' : 'text-white'
                  }`}>
                    {benefitAllocation.group_classes_remaining < 0 
                      ? `${benefitAllocation.group_classes_remaining} sessions` 
                      : benefitAllocation.group_classes_remaining
                    }
                  </div>
                  <p className="text-gray-400 text-sm">Group Classes</p>
                </div>
              )}

              {benefitAllocation.one_on_one_remaining >= -999 && (
                <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-8 hover:bg-gray-800/70 transition-all min-w-[280px] flex-shrink-0">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-3xl">👤</span>
                    <span className="text-xs bg-purple-500/20 text-purple-400 px-3 py-1 rounded-full font-medium">
                      1-on-1
                    </span>
                  </div>
                  <div className={`text-4xl font-bold mb-2 ${
                    benefitAllocation.one_on_one_remaining < 0 ? 'text-red-400' : 'text-white'
                  }`}>
                    {benefitAllocation.one_on_one_remaining < 0 
                      ? `${benefitAllocation.one_on_one_remaining} sessions` 
                      : benefitAllocation.one_on_one_remaining
                    }
                  </div>
                  <p className="text-gray-400 text-sm">Private Sessions</p>
                </div>
              )}

              {benefitAllocation.two_on_one_remaining >= -999 && (
                <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-8 hover:bg-gray-800/70 transition-all min-w-[280px] flex-shrink-0">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-3xl">👥</span>
                    <span className="text-xs bg-pink-500/20 text-pink-400 px-3 py-1 rounded-full font-medium">
                      2-on-1
                    </span>
                  </div>
                  <div className={`text-4xl font-bold mb-2 ${
                    benefitAllocation.two_on_one_remaining < 0 ? 'text-red-400' : 'text-white'
                  }`}>
                    {benefitAllocation.two_on_one_remaining < 0 
                      ? `${benefitAllocation.two_on_one_remaining} sessions` 
                      : benefitAllocation.two_on_one_remaining
                    }
                  </div>
                  <p className="text-gray-400 text-sm">Semi-Private</p>
                </div>
              )}

              {benefitAllocation.yoga_class_remaining >= -999 && (
                <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-8 hover:bg-gray-800/70 transition-all min-w-[280px] flex-shrink-0">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-3xl">🧘</span>
                    <span className="text-xs bg-green-500/20 text-green-400 px-3 py-1 rounded-full font-medium">
                      Recovery
                    </span>
                  </div>
                  <div className={`text-4xl font-bold mb-2 ${
                    benefitAllocation.yoga_class_remaining < 0 ? 'text-red-400' : 'text-white'
                  }`}>
                    {benefitAllocation.yoga_class_remaining < 0 
                      ? `${benefitAllocation.yoga_class_remaining} classes` 
                      : benefitAllocation.yoga_class_remaining
                    }
                  </div>
                  <p className="text-gray-400 text-sm">Yoga Classes</p>
                </div>
              )}

              {benefitAllocation.sparring_remaining >= -999 && (
                <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-8 hover:bg-gray-800/70 transition-all min-w-[280px] flex-shrink-0">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-3xl">🥋</span>
                    <span className="text-xs bg-orange-500/20 text-orange-400 px-3 py-1 rounded-full font-medium">
                      Practice
                    </span>
                  </div>
                  <div className={`text-4xl font-bold mb-2 ${
                    benefitAllocation.sparring_remaining < 0 ? 'text-red-400' : 'text-white'
                  }`}>
                    {benefitAllocation.sparring_remaining < 0 
                      ? `${benefitAllocation.sparring_remaining} sessions` 
                      : benefitAllocation.sparring_remaining
                    }
                  </div>
                  <p className="text-gray-400 text-sm">Sparring</p>
                </div>
              )}

              {benefitAllocation.run_club_remaining >= -999 && (
                <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-8 hover:bg-gray-800/70 transition-all min-w-[280px] flex-shrink-0">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-3xl">🏃</span>
                    <span className="text-xs bg-yellow-500/20 text-yellow-400 px-3 py-1 rounded-full font-medium">
                      Cardio
                    </span>
                  </div>
                  <div className={`text-4xl font-bold mb-2 ${
                    benefitAllocation.run_club_remaining < 0 ? 'text-red-400' : 'text-white'
                  }`}>
                    {benefitAllocation.run_club_remaining < 0 
                      ? `${benefitAllocation.run_club_remaining} sessions` 
                      : benefitAllocation.run_club_remaining
                    }
                  </div>
                  <p className="text-gray-400 text-sm">Run Club</p>
                </div>
              )}

              {benefitAllocation.open_gym_remaining >= -999 && (
                <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-8 hover:bg-gray-800/70 transition-all min-w-[280px] flex-shrink-0">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-3xl">💪</span>
                    <span className="text-xs bg-teal-500/20 text-teal-400 px-3 py-1 rounded-full font-medium">
                      Open
                    </span>
                  </div>
                  <div className={`text-4xl font-bold mb-2 ${
                    benefitAllocation.open_gym_remaining < 0 ? 'text-red-400' : 'text-white'
                  }`}>
                    {benefitAllocation.open_gym_remaining < 0 
                      ? `${benefitAllocation.open_gym_remaining} sessions` 
                      : benefitAllocation.open_gym_remaining
                    }
                  </div>
                  <p className="text-gray-400 text-sm">Open Gym</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* QR Code Modal */}
      {showQRModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowQRModal(false)}>
          <div className="bg-gray-900 rounded-2xl border border-gray-700 p-8 max-w-md w-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-white">Your Member QR Code</h3>
              <button
                onClick={() => setShowQRModal(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="flex flex-col items-center bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-6 border border-gray-700">
              {qrLoading ? (
                <div className="flex items-center justify-center p-10">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
                </div>
              ) : (
                <>
                  <div className="bg-white p-6 rounded-xl shadow-2xl">
                    <QRCodeSVG 
                      value={dailyQRCode || memberData.id} 
                      size={220}
                      level="H"
                      includeMargin={true}
                    />
                  </div>
                  <div className="mt-6 text-center">
                    <p className="text-gray-300 mb-2 font-semibold">
                      Scan this QR code at the gym to check in
                    </p>
                    <p className="text-xs text-gray-400 mb-3">
                      This QR code is valid for today only and changes daily for security
                    </p>
                    <p className="text-xs text-gray-500 font-mono bg-black/30 px-3 py-1 rounded-lg inline-block">
                      ID: {memberData.member_id}
                    </p>
                  </div>
                </>
              )}
            </div>

            <button
              onClick={() => setShowQRModal(false)}
              className="mt-6 w-full bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white py-3 rounded-xl font-semibold transition-all duration-200 shadow-lg hover:shadow-red-500/50"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Coming Soon Notification */}
      {activeMenu && (
        <div className="fixed bottom-8 right-8 bg-gradient-to-r from-red-600 to-red-700 text-white px-6 py-4 rounded-xl shadow-2xl animate-fade-in border border-red-500/50">
          <p className="font-bold flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {activeMenu}
          </p>
          <p className="text-sm opacity-90 mt-1">Coming Soon</p>
        </div>
      )}

      {/* Book Sessions Modal */}
      {showBookSessionsModal && memberData && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-7xl max-h-[90vh] overflow-hidden shadow-2xl">
            <div className="bg-black p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-white">Book New Sessions</h2>
              <button
                onClick={() => {
                  setShowBookSessionsModal(false);
                  // Refresh data when booking modal closes
                  handleDataRefresh();
                }}
                className="text-white hover:bg-white/20 rounded-full p-2 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="overflow-y-auto max-h-[calc(90vh-80px)]">
              <ClientBookingCalendar 
                memberId={memberData.id} 
                memberBranch={memberData.branch} 
                onBookingComplete={handleDataRefresh}
              />
            </div>
          </div>
        </div>
      )}

      {/* My Bookings Modal */}
      {showMyBookingsModal && memberData && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-7xl max-h-[90vh] overflow-hidden shadow-2xl">
            <div className="bg-black p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-white">My Booked Sessions</h2>
              <button
                onClick={() => setShowMyBookingsModal(false)}
                className="text-white hover:bg-white/20 rounded-full p-2 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="overflow-y-auto max-h-[calc(90vh-80px)]">
              <MyBookedSessions memberId={memberData.id} />
            </div>
          </div>
        </div>
      )}

      {/* Merch Store Modal */}
      {showMerchStoreModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-6xl max-h-[90vh] overflow-hidden shadow-2xl">
            <div className="bg-black p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-white">Official Fight Club Merchandise</h2>
              <button
                onClick={() => setShowMerchStoreModal(false)}
                className="text-white hover:bg-gray-800 rounded-full p-2 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="overflow-y-auto max-h-[calc(90vh-80px)]">
              <div className="min-h-full">
                <PopupMerchStore isPopup={true} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Invoices Modal */}
      {showInvoicesModal && memberData && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-7xl max-h-[90vh] overflow-hidden shadow-2xl">
            <div className="bg-black p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-white">My Invoices</h2>
              <button
                onClick={() => setShowInvoicesModal(false)}
                className="text-white hover:bg-gray-800 rounded-full p-2 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="overflow-y-auto max-h-[calc(90vh-80px)]">
              <div className="min-h-full">
                <PopupMemberInvoicesDashboard isPopup={true} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Support Tickets Modal */}
      {showSupportModal && memberData && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-6xl max-h-[90vh] overflow-hidden shadow-2xl">
            <div className="bg-black p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-white">Support Tickets</h2>
              <button
                onClick={() => setShowSupportModal(false)}
                className="text-white hover:bg-gray-800 rounded-full p-2 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="overflow-y-auto max-h-[calc(90vh-80px)]">
              <div className="min-h-full">
                <PopupMemberTicketDashboard isPopup={true} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FC Friends Modal */}
      {showFCFriendsModal && memberData && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-6xl max-h-[90vh] overflow-hidden shadow-2xl">
            <div className="bg-black p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-white">FC Friends</h2>
              <button
                onClick={() => setShowFCFriendsModal(false)}
                className="text-white hover:bg-gray-800 rounded-full p-2 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="overflow-y-auto max-h-[calc(90vh-80px)]">
              <div className="min-h-full">
                <FCFriends isPopup={true} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Update Details Modal */}
      {showUpdateDetailsModal && memberData && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl">
            <div className="bg-black p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-white">Update Details</h2>
              <button
                onClick={() => setShowUpdateDetailsModal(false)}
                className="text-white hover:bg-gray-800 rounded-full p-2 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="overflow-y-auto max-h-[calc(90vh-80px)] bg-gradient-to-br from-gray-900 via-black to-gray-900 text-white">
              <div className="p-8">
                <div className="text-center py-12">
                  <svg className="w-16 h-16 text-gray-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <h3 className="text-xl font-semibold text-gray-300 mb-2">Update Details Coming Soon</h3>
                  <p className="text-gray-500 mb-6">
                    This feature is currently under development. You'll soon be able to update your personal information, contact details, and preferences.
                  </p>
                  <div className="space-y-4">
                    <div className="bg-gray-800/50 p-4 rounded-lg">
                      <h4 className="font-semibold text-white mb-2">Features Coming:</h4>
                      <ul className="text-sm text-gray-400 space-y-1">
                        <li>• Update personal information</li>
                        <li>• Change contact details</li>
                        <li>• Modify preferences</li>
                        <li>• Upload profile picture</li>
                      </ul>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowUpdateDetailsModal(false)}
                    className="mt-6 bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg transition-colors"
                  >
                    Got it!
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MemberDashboard;
