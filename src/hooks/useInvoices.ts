import { useState } from 'react';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';

export interface Invoice {
  id: string;
  member_id: string;
  invoice_number: string;
  amount: number;
  status: string;
  due_date: string;
  created_at: string;
  [key: string]: any;
}

export function useInvoices() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchInvoices = async (filters?: {
    status?: string;
    member_id?: string;
    from_date?: string;
    to_date?: string;
  }): Promise<Invoice[]> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase.functions.invoke('invoices', {
        body: filters || {}
      });

      if (err) {
        throw new Error(err.message || 'Failed to fetch invoices');
      }

      const invoicesData = data?.data || data || [];
      return invoicesData;
    } catch (err) {
      const error = err as Error;
      setError(error);
      toast.error(error.message);
      return [];
    } finally {
      setLoading(false);
    }
  };

  const fetchInvoiceById = async (id: string): Promise<Invoice | null> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase
        .from('invoices')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (err) {
        throw new Error(err.message || 'Failed to fetch invoice');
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

  const sendInvoice = async (invoiceId: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase.functions.invoke('invoice-send', {
        body: { invoice_id: invoiceId }
      });

      if (err) {
        throw new Error(err.message || 'Failed to send invoice');
      }

      toast.success('Invoice sent successfully');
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

  const createInvoice = async (invoiceData: any): Promise<Invoice | null> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase.functions.invoke('invoice-create', {
        body: invoiceData
      });

      if (err) {
        throw new Error(err.message || 'Failed to create invoice');
      }

      toast.success('Invoice created successfully');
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
    fetchInvoices,
    fetchInvoiceById,
    sendInvoice,
    createInvoice
  };
}
