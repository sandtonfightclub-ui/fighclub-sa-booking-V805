import { useState } from 'react';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';

export interface SupportStats {
  total_tickets: number;
  open_tickets: number;
  in_progress_tickets: number;
  waiting_customer_tickets: number;
  resolved_tickets: number;
  closed_tickets: number;
  urgent_open_tickets: number;
  avg_response_time_hours: number;
  tickets_last_7_days: number;
  resolved_last_7_days: number;
}

export interface SupportTicket {
  id: string;
  ticket_number: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  category: string;
  member_id: string | null;
  assigned_to: string | null;
  location_id: string | null;
  created_at: string;
  updated_at: string;
  member?: {
    id: string;
    name: string;
    email: string;
  };
  location?: {
    id: string;
    name: string;
  };
  assigned_user?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
  };
}

export interface Agent {
  type: 'branch' | 'staff';
  id: string;
  name: string;
  display_name: string;
  email?: string;
}

export interface Agents {
  branches: Agent[];
  head_office: Agent[];
}

export function useSupport() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchStats = async (): Promise<SupportStats | null> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase.functions.invoke('support-stats', {
        body: {}
      });
      
      if (err) {
        throw new Error(err.message || 'Failed to fetch support stats');
      }
      
      // Handle wrapped response
      const statsData = data?.data || data;
      return statsData;
    } catch (err) {
      const error = err as Error;
      setError(error);
      toast.error(error.message);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const fetchTickets = async (filters?: {
    status?: string;
    priority?: string;
    location_id?: string;
    assigned_to?: string;
  }): Promise<SupportTicket[]> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase.functions.invoke('support-tickets', {
        body: filters || {}
      });
      
      if (err) {
        throw new Error(err.message || 'Failed to fetch tickets');
      }
      
      // Handle wrapped response
      const ticketsData = data?.data || data || [];
      return ticketsData;
    } catch (err) {
      const error = err as Error;
      setError(error);
      toast.error(error.message);
      return [];
    } finally {
      setLoading(false);
    }
  };

  const fetchAgents = async (): Promise<Agents> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase.functions.invoke('support-agents', {
        body: {}
      });
      
      if (err) {
        throw new Error(err.message || 'Failed to fetch agents');
      }
      
      // Handle wrapped response
      const agentsData = data?.data || data || { branches: [], head_office: [] };
      return agentsData;
    } catch (err) {
      const error = err as Error;
      setError(error);
      toast.error(error.message);
      return { branches: [], head_office: [] };
    } finally {
      setLoading(false);
    }
  };

  const updateTicket = async (ticketId: string, updateData: any): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase.functions.invoke('support-ticket-update', {
        body: {
          ticket_id: ticketId,
          ...updateData
        }
      });
      
      if (err) {
        throw new Error(err.message || 'Failed to update ticket');
      }
      
      toast.success('Ticket updated successfully');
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

  const addNote = async (ticketId: string, content: string, isInternal: boolean): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase.functions.invoke('support-ticket-add-note', {
        body: {
          ticket_id: ticketId,
          content,
          is_internal: isInternal
        }
      });
      
      if (err) {
        throw new Error(err.message || 'Failed to add note');
      }
      
      toast.success('Note added successfully');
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

  return {
    loading,
    error,
    fetchStats,
    fetchTickets,
    fetchAgents,
    updateTicket,
    addNote
  };
}
