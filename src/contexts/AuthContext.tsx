import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { User as SupabaseUser } from '@supabase/supabase-js';

interface User {
  id: number;
  name: string;
  email: string;
}

interface Member {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  qr_access_code?: string;
  registration_date?: string;
  membership_status?: string;
  [key: string]: any;
}

interface AuthContextType {
  user: User | null;
  supabaseUser: SupabaseUser | null;
  member: Member | null;
  memberData: Member | null;
  memberId: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string, role?: 'admin' | 'member') => Promise<void>;
  logout: () => Promise<void>;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [supabaseUser, setSupabaseUser] = useState<SupabaseUser | null>(null);
  const [member, setMember] = useState<Member | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchMemberData = async (authUserId: string) => {
    try {
      const { data, error } = await supabase
        .from('members')
        .select('*')
        .eq('user_id', authUserId)
        .maybeSingle();

      if (error) {
        console.error('Error fetching member data:', error);
        return;
      }

      if (data) {
        setMember(data);
      }
    } catch (error) {
      console.error('Error fetching member data:', error);
    }
  };

  useEffect(() => {
    // Load user on mount - one-time check
    async function loadUser() {
      setLoading(true);
      try {
        const { data: { user: currentUser } } = await supabase.auth.getUser();
        if (currentUser) {
          setSupabaseUser(currentUser);
          const userMetadata = currentUser.user_metadata;
          const role = userMetadata?.role;
          
          if (role === 'admin' || role === 'branch_admin') {
            // Admin user
            const adminUser = {
              id: userMetadata.admin_user_id || currentUser.id,
              name: `${userMetadata.first_name || ''} ${userMetadata.last_name || ''}`.trim() || 'Admin User',
              email: currentUser.email || 'admin@fightclubsa.com'
            };
            setUser(adminUser);
          } else {
            // Member user
            await fetchMemberData(currentUser.id);
          }
        }
      } catch (error) {
        console.error('Error loading user:', error);
      } finally {
        setLoading(false);
      }
    }
    loadUser();

    // Set up auth listener - KEEP SIMPLE, no async operations in callback
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        // NO async operations here
        setSupabaseUser(session?.user ?? null);
        
        if (session?.user) {
          const userMetadata = session.user.user_metadata;
          const role = userMetadata?.role;
          
          if (role === 'admin' || role === 'branch_admin') {
            // Admin user
            const adminUser = {
              id: userMetadata.admin_user_id || session.user.id,
              name: `${userMetadata.first_name || ''} ${userMetadata.last_name || ''}`.trim() || 'Admin User',
              email: session.user.email || 'admin@fightclubsa.com'
            };
            setUser(adminUser);
          } else {
            // Member user - fetch member data outside callback
            fetchMemberData(session.user.id);
          }
        } else {
          setUser(null);
          setMember(null);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const login = async (email: string, password: string, role?: 'admin' | 'member') => {
    try {
      // If role is explicitly 'member', use Supabase auth directly
      if (role === 'member') {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) {
          throw new Error(error.message || 'Invalid email or password');
        }
        return;
      }

      // For admin login or when role is not specified, try admin authentication first
      const { data: adminData, error: adminError } = await supabase.functions.invoke('admin-auth', {
        body: { email, password }
      });

      // If admin verification succeeds, sign in with Supabase Auth
      if (!adminError && adminData?.data?.verified) {
        // Sign in with Supabase Auth - this creates the session properly on the client
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (signInError) {
          throw new Error('Failed to establish admin session');
        }

        // User will be updated through onAuthStateChange listener
        return;
      }

      // If admin login fails and role is not explicitly 'admin', try member authentication
      if (role !== 'admin') {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) {
          throw new Error(error.message || 'Invalid email or password');
        }
      } else {
        // Admin login failed and role is explicitly 'admin'
        throw new Error(adminData?.error?.message || 'Invalid admin credentials');
      }
    } catch (error) {
      throw error;
    }
  };

  const logout = async () => {
    try {
      await supabase.auth.signOut();
      setUser(null);
      setMember(null);
      setSupabaseUser(null);
    } catch (error) {
      console.error('Error logging out:', error);
      // Force clear state even if signOut fails
      setUser(null);
      setMember(null);
      setSupabaseUser(null);
    }
  };

  const isAuthenticated = !!user || !!supabaseUser;

  const value = {
    user,
    supabaseUser,
    member,
    memberData: member,
    memberId: member?.id || null,
    isAuthenticated,
    login,
    logout,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
