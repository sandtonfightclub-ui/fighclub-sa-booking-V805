import React, { useState } from 'react'
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import { StaffAuthProvider, useStaffAuth } from './contexts/StaffAuthContext'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import Login from './pages/Login'
import StaffLogin from './components/StaffLogin'
import ClientLogin from './pages/ClientLogin'
import Homepage from './pages/Homepage'
import Join from './pages/Join'
import JoinSuccess from './pages/JoinSuccess'
import Welcome from './pages/Welcome'
import PaymentSuccess from './pages/PaymentSuccess'
import PaymentCancel from './pages/PaymentCancel'
import PayFastRedirect from './pages/PayFastRedirect'
import SessionsDashboard from './pages/SessionsDashboard'
import Members from './pages/Members'
import AddMember from './pages/AddMember'
import MemberDetail from './pages/MemberDetail'
import Packages from './pages/Packages'
import Invoices from './pages/Invoices'
import InvoiceManagement from './pages/InvoiceManagement'
import Payments from './pages/Payments'
import WordPress from './pages/WordPress'
import Settings from './pages/Settings'
import Support from './pages/Support'
import SupportTickets from './pages/SupportTickets'
import SupportTicketDetail from './pages/SupportTicketDetail'
import ChatSupport from './pages/ChatSupport'
import InvoiceSafety from './pages/InvoiceSafety'
import AdminPackages from './pages/AdminPackages'
import EnhancedPackageManager from './pages/EnhancedPackageManager'
import FinancialDashboard from './pages/FinancialDashboard'
import Admin from './pages/Admin'
import MemberDashboard from './pages/MemberDashboard'
import StaffManagement from './pages/StaffManagement'
import PackageBenefitsConfig from './pages/PackageBenefitsConfig'
import TrainerManagement from './pages/TrainerManagement'
import Bookings from './pages/Bookings'
import BookingsDashboard from './pages/BookingsDashboard'
import ClientBookingCalendar from './pages/ClientBookingCalendar'
import MyBookedSessions from './pages/MyBookedSessions'
import ClientBookingPage from './pages/ClientBookingPage'
import MyBookingsPage from './pages/MyBookingsPage'
import AdminBookOnBehalf from './pages/AdminBookOnBehalf'
import AdminBookingSearch from './pages/AdminBookingSearch'
import SearchSessions from './pages/SearchSessions'
import PackagesConsolidated from './pages/PackagesConsolidated'
import PublicHolidaysManager from './components/PublicHolidaysManager'
import TrainerOffDaysManager from './components/TrainerOffDaysManager'
import GroupSessions from './pages/GroupSessions'
import ScheduleTemplates from './pages/ScheduleTemplates'
import MemberTicketDashboard from './pages/MemberTicketDashboard'
import MemberTicketDetail from './pages/MemberTicketDetail'
import PayFast from './pages/PayFast'
import PaymentAutomationDashboard from './pages/PaymentAutomationDashboard'
import DoBilling from './pages/DoBilling'
import DoBillingEnhanced from './pages/DoBillingEnhanced'
import FloatingChatWidget from './components/FloatingChatWidget'
import MerchStore from './pages/MerchStore'
import MemberInvoicesDashboard from './pages/MemberInvoicesDashboard'
import FCFriends from './pages/FCFriends'
import QRScannerDashboard from './pages/QRScannerDashboard'
import AIManagementDashboard from './pages/AIManagementDashboard'
import './App.css'

// Protected Route component for Staff Portal
const StaffProtectedRoute: React.FC<{ children: React.ReactNode, requiredPermission?: string }> = ({ children, requiredPermission }) => {
  const { staffUser, loading } = useStaffAuth()
  
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    )
  }
  
  if (!staffUser) {
    return <Navigate to="/staff-portal/login" replace />
  }
  
  return <>{children}</>
}

// Protected Route component for Admin
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, loading, user, supabaseUser } = useAuth()
  
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    )
  }
  
  // Only allow admin users (those authenticated via API/token, not Supabase auth)
  if (!isAuthenticated || (!user && supabaseUser)) {
    return <Navigate to="/admin-portal/login" replace />
  }
  
  return <>{children}</>
}

// Protected Route component for Members
const MemberProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, loading, supabaseUser } = useAuth()
  
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    )
  }
  
  // Only allow member users (those authenticated via Supabase auth)
  if (!isAuthenticated || !supabaseUser) {
    return <Navigate to="/client-portal/login" replace />
  }
  
  return <>{children}</>
}

// Main App Layout component for admin/dashboard
const AppLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      
      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <Header 
          sidebarOpen={sidebarOpen} 
          setSidebarOpen={setSidebarOpen}
        />
        
        {/* Page content */}
        <main className="flex-1 overflow-auto bg-gray-50">
          <div className="container mx-auto px-4 py-6">
            <Routes>
              <Route path="/sessions-dashboard" element={<SessionsDashboard />} />
              <Route path="/qr-scanner" element={<QRScannerDashboard />} />
              <Route path="/members" element={<Members />} />
              <Route path="/members/new" element={<AddMember />} />
              <Route path="/members/:id" element={<MemberDetail />} />
              <Route path="/packages" element={<Packages />} />
              <Route path="/invoices" element={<Invoices />} />
              <Route path="/invoice-management" element={<InvoiceManagement />} />
              <Route path="/payments" element={<Payments />} />
              <Route path="/wordpress" element={<WordPress />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/support" element={<SupportTickets />} />
              <Route path="/support-tickets" element={<SupportTickets />} />
              <Route path="/support-tickets/:id" element={<SupportTicketDetail />} />
              <Route path="/chat-support" element={<ChatSupport />} />
              <Route path="/invoice-safety" element={<InvoiceSafety />} />
              <Route path="/admin-packages" element={<AdminPackages />} />
              <Route path="/enhanced-package-manager" element={<EnhancedPackageManager />} />
            <Route path="/staff-management" element={<StaffManagement />} />
              <Route path="/public-holidays" element={<PublicHolidaysManager />} />
              <Route path="/trainer-availability" element={<TrainerOffDaysManager />} />
              <Route path="/group-sessions" element={<GroupSessions />} />
              <Route path="/schedule-templates" element={<ScheduleTemplates />} />
              <Route path="/package-benefits" element={<PackageBenefitsConfig />} />
              <Route path="/trainer-management" element={<TrainerManagement />} />
              <Route path="/bookings" element={<BookingsDashboard />} />
              <Route path="/bookings/search" element={<AdminBookingSearch />} />
              <Route path="/bookings/book-on-behalf" element={<AdminBookOnBehalf />} />
              <Route path="/packages-consolidated" element={<PackagesConsolidated />} />
              <Route path="/financial-dashboard" element={<FinancialDashboard />} />
              <Route path="/payfast" element={<PayFast />} />
              <Route path="/payment-automation" element={<PaymentAutomationDashboard />} />
              <Route path="/ai-management" element={<AIManagementDashboard />} />
              <Route path="/dobilling" element={<DoBillingEnhanced />} />
              <Route path="/admin" element={<Admin />} />
            </Routes>
          </div>
        </main>
      </div>
    </div>
  )
}

function App() {
  return (
    <StaffAuthProvider>
      <Router>
        {/* Floating Chat Widget - Shows on all pages except chat-support */}
        <FloatingChatWidget />
        
        <Routes>
          {/* Public Homepage Route - NO AUTH REQUIRED */}
          <Route path="/" element={<Homepage />} />
          
          {/* Public Merch Store Route - NO AUTH REQUIRED */}
          <Route path="/merch-store" element={<MerchStore />} />
          
          {/* Public Membership Signup Routes - NO AUTH REQUIRED */}
          <Route path="/join" element={<Join />} />
          <Route path="/join/success" element={<JoinSuccess />} />
          <Route path="/welcome" element={<Welcome />} />
          <Route path="/join/payment-success" element={<PaymentSuccess />} />
          <Route path="/join/payment-cancel" element={<PaymentCancel />} />
          <Route path="/payfast-redirect" element={<PayFastRedirect />} />
          
          {/* Portal Login Routes */}
          <Route path="/client-portal/login" element={<ClientLogin />} />
          <Route path="/admin-portal/login" element={<Login />} />
          <Route path="/staff-portal/login" element={<StaffLogin />} />
          
          {/* Member Dashboard Route - Protected */}
          <Route 
            path="/member-dashboard" 
            element={
              <MemberProtectedRoute>
                <MemberDashboard />
              </MemberProtectedRoute>
            } 
          />
          
          {/* Member Portal Routes - Protected */}
          <Route 
            path="/client-portal/book-sessions" 
            element={
              <MemberProtectedRoute>
                <ClientBookingPage />
              </MemberProtectedRoute>
            } 
          />
          <Route 
            path="/client-portal/my-bookings" 
            element={
              <MemberProtectedRoute>
                <MyBookingsPage />
              </MemberProtectedRoute>
            } 
          />
          <Route 
            path="/member-portal/support" 
            element={
              <MemberProtectedRoute>
                <MemberTicketDashboard />
              </MemberProtectedRoute>
            } 
          />
          <Route 
            path="/member-portal/support/:id" 
            element={
              <MemberProtectedRoute>
                <MemberTicketDetail />
              </MemberProtectedRoute>
            } 
          />
          <Route 
            path="/member-portal/invoices" 
            element={
              <MemberProtectedRoute>
                <MemberInvoicesDashboard />
              </MemberProtectedRoute>
            } 
          />
          <Route 
            path="/member-portal/fc-friends" 
            element={
              <MemberProtectedRoute>
                <FCFriends />
              </MemberProtectedRoute>
            } 
          />
          
          {/* Portal Routes - These redirect to the appropriate login pages */}
          <Route path="/client-portal" element={<Navigate to="/client-portal/login" replace />} />
          <Route path="/member-portal" element={<Navigate to="/member-dashboard" replace />} />
          <Route path="/staff-portal" element={<Navigate to="/staff-portal/login" replace />} />
          
          {/* Protected Staff/Admin Routes - All under single layout */}
          <Route 
            path="/*" 
            element={
              <StaffProtectedRoute>
                <AppLayout />
              </StaffProtectedRoute>
            } 
          />
        </Routes>
      </Router>
    </StaffAuthProvider>
  )
}

export default App
