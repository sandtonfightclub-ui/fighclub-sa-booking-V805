import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  // Use try-catch to handle potential auth context errors
  let authData
  try {
    authData = useAuth()
  } catch (error) {
    console.error('ProtectedRoute: Auth context error:', error)
    // Redirect to login if auth context fails
    return <Navigate to="/login" replace />
  }
  
  const { isAuthenticated, loading } = authData

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;