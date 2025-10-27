import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../supabase';

interface StaffUser {
  id: string;
  name: string;
  surname: string;
  email: string;
  role: 'head_office' | 'branch_admin' | 'trainer';
  branch_id: string | null;
}

interface StaffAuthContextType {
  staffUser: StaffUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  hasPermission: (permission: string) => boolean;
}

const StaffAuthContext = createContext<StaffAuthContextType | undefined>(undefined);

export const useStaffAuth = () => {
  const context = useContext(StaffAuthContext);
  if (!context) {
    throw new Error('useStaffAuth must be used within StaffAuthProvider');
  }
  return context;
};

const PERMISSIONS = {
  head_office: [
    'view_all_data',
    'manage_staff',
    'manage_packages',
    'view_packages',
    'manage_locations',
    'view_financial',
    'manage_invoices',
    'view_all_sessions',
    'book_sessions',
    'manage_members',
    'view_reports',
    'manage_settings',
    'manage_sessions'
  ],
  branch_admin: [
    'view_branch_data',
    'view_all_sessions',
    'book_sessions',
    'view_members',
    'view_packages',
    'manage_sessions'
  ],
  trainer: [
    'view_own_sessions',
    'view_own_schedule'
  ]
};

export const StaffAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [staffUser, setStaffUser] = useState<StaffUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('staff_user');
    if (storedUser) {
      try {
        setStaffUser(JSON.parse(storedUser));
      } catch (e) {
        localStorage.removeItem('staff_user');
      }
    }
    setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('staff-auth', {
        body: {
          action: 'login',
          email,
          password
        }
      });

      if (error) throw error;
      if (!data?.data?.user) throw new Error('Invalid response from server');

      const user = data.data.user;
      setStaffUser(user);
      localStorage.setItem('staff_user', JSON.stringify(user));
    } catch (error: any) {
      throw new Error(error.message || 'Login failed');
    }
  };

  const logout = () => {
    setStaffUser(null);
    localStorage.removeItem('staff_user');
  };

  const hasPermission = (permission: string): boolean => {
    if (!staffUser) return false;
    const rolePermissions = PERMISSIONS[staffUser.role] || [];
    return rolePermissions.includes(permission);
  };

  return (
    <StaffAuthContext.Provider value={{ staffUser, loading, login, logout, hasPermission }}>
      {children}
    </StaffAuthContext.Provider>
  );
};
