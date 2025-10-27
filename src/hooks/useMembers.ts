import { useState } from 'react';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';
import { Database } from '../supabase/types';

type Member = Database['public']['Tables']['members']['Row'];

export function useMembers() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchMembers = async (filters?: any): Promise<Member[]> => {
    setLoading(true);
    setError(null);
    try {
      let query = supabase.from('members').select('*');

      if (filters?.status) {
        query = query.eq('membership_status', filters.status);
      }
      if (filters?.branch) {
        query = query.eq('location_id', filters.branch);
      }
      if (filters?.search) {
        query = query.or(`first_name.ilike.%${filters.search}%,last_name.ilike.%${filters.search}%,email.ilike.%${filters.search}%`);
      }

      query = query.order('created_at', { ascending: false });

      const { data, error: err } = await query;

      if (err) {
        throw new Error(err.message || 'Failed to fetch members');
      }

      return data || [];
    } catch (err) {
      const error = err as Error;
      setError(error);
      toast.error(error.message);
      return [];
    } finally {
      setLoading(false);
    }
  };

  const fetchMemberById = async (id: string): Promise<Member | null> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase
        .from('members')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (err) {
        throw new Error(err.message || 'Failed to fetch member');
      }

      return data;
    } catch (err) {
      const error = err as Error;
      setError(error);
      toast.error(error.message);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const updateMember = async (id: string, updates: Partial<Member>): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const { error: err } = await supabase
        .from('members')
        .update(updates)
        .eq('id', id);

      if (err) {
        throw new Error(err.message || 'Failed to update member');
      }

      toast.success('Member updated successfully');
      return true;
    } catch (err) {
      const error = err as Error;
      setError(error);
      toast.error(error.message);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const createMember = async (memberData: any): Promise<Member | null> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase.functions.invoke('member-create', {
        body: memberData
      });

      if (err) {
        throw new Error(err.message || 'Failed to create member');
      }

      toast.success('Member created successfully');
      return data?.data || data;
    } catch (err) {
      const error = err as Error;
      setError(error);
      toast.error(error.message);
      return null;
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    error,
    fetchMembers,
    fetchMemberById,
    updateMember,
    createMember
  };
}
