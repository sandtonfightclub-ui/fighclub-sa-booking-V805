import { useState } from 'react';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';

export interface Payment {
  id: string;
  member_id: string;
  amount: number;
  status: string;
  payment_method: string;
  created_at: string;
  [key: string]: any;
}

export function usePayments() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchPayments = async (filters?: {
    status?: string;
    member_id?: string;
    from_date?: string;
    to_date?: string;
  }): Promise<Payment[]> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase.functions.invoke('payments', {
        body: filters || {}
      });

      if (err) {
        throw new Error(err.message || 'Failed to fetch payments');
      }

      const paymentsData = data?.data || data || [];
      return paymentsData;
    } catch (err) {
      const error = err as Error;
      setError(error);
      toast.error(error.message);
      return [];
    } finally {
      setLoading(false);
    }
  };

  const processPayment = async (paymentData: any): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase.functions.invoke('process-payment', {
        body: paymentData
      });

      if (err) {
        throw new Error(err.message || 'Failed to process payment');
      }

      toast.success('Payment processed successfully');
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

  const verifyPayment = async (paymentId: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase.functions.invoke('verify-payment', {
        body: { payment_id: paymentId }
      });

      if (err) {
        throw new Error(err.message || 'Failed to verify payment');
      }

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

  const refundPayment = async (paymentId: string, reason?: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase.functions.invoke('refund-payment', {
        body: { payment_id: paymentId, reason }
      });

      if (err) {
        throw new Error(err.message || 'Failed to refund payment');
      }

      toast.success('Payment refunded successfully');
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
    fetchPayments,
    processPayment,
    verifyPayment,
    refundPayment
  };
}
