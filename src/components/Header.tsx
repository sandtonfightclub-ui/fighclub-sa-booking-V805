import React from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useStaffAuth } from '../contexts/StaffAuthContext'

interface HeaderProps {
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean) => void
  title?: string
}

const Header: React.FC<HeaderProps> = ({ sidebarOpen, setSidebarOpen, title }) => {
  const navigate = useNavigate()
  const { logout } = useAuth()
  const { staffUser, logout: staffLogout } = useStaffAuth()

  const handleLogout = async () => {
    if (staffUser) {
      staffLogout()
      navigate('/')
    } else {
      await logout()
      navigate('/')
    }
  }

  const displayName = staffUser 
    ? `${staffUser.name} ${staffUser.surname}`
    : 'Admin'
  
  const displayRole = staffUser && staffUser.role
    ? staffUser.role.replace('_', ' ').split(' ').map(w => w && w.length > 0 ? w.charAt(0).toUpperCase() + w.slice(1) : '').filter(w => w).join(' ')
    : 'Administrator'
  
  const initials = staffUser && staffUser.name && staffUser.surname
    ? `${staffUser.name.charAt(0)}${staffUser.surname.charAt(0)}`
    : 'A'

  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="flex items-center justify-between h-16 px-4 sm:px-6">
        {/* Mobile menu button */}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="lg:hidden p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-red-500"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        {/* Page title */}
        <div className="flex-1 lg:flex-none">
          {title && (
            <h1 className="text-xl font-semibold text-gray-900 ml-2 lg:ml-0">
              {title}
            </h1>
          )}
        </div>

        {/* Header actions */}
        <div className="flex items-center space-x-4">
          {/* Notification icon */}
          <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5v-5zM12 3a9 9 0 11-9 9 9 9 0 019-9z" />
            </svg>
          </button>
          
          {/* User menu */}
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center">
              <span className="text-white text-sm font-medium">{initials}</span>
            </div>
            <div className="hidden sm:block">
              <p className="text-sm font-medium text-gray-900">{displayName}</p>
              <p className="text-xs text-gray-500">{displayRole}</p>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center space-x-2 px-3 py-2 text-sm font-medium text-gray-700 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="Logout"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span className="hidden md:inline">Logout</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}

export default Header