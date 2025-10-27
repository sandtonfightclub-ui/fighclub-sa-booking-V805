import { supabase } from '../lib/supabase';

export interface SessionToFilter {
  id: string;
  session_date: string;
  trainer_id?: string | null;
}

/**
 * Filters out sessions that fall on:
 * 1. Trainer off days (from trainer_off_days table)
 * 2. Public holidays (from public_holidays table)
 * 
 * @param sessions - Array of sessions to filter
 * @returns Filtered array of sessions
 */
export async function filterBlockedSessions<T extends SessionToFilter>(sessions: T[]): Promise<T[]> {
  if (sessions.length === 0) return sessions;

  try {
    // Fetch all trainer off days
    const { data: offDays, error: offDaysError } = await supabase
      .from('trainer_off_days')
      .select('trainer_id, from_date, to_date');

    if (offDaysError) {
      console.error('Error fetching trainer off days:', offDaysError);
    }

    // Fetch all public holidays
    const { data: holidays, error: holidaysError } = await supabase
      .from('public_holidays')
      .select('holiday_date');

    if (holidaysError) {
      console.error('Error fetching public holidays:', holidaysError);
    }

    // Create a set of holiday dates for quick lookup
    const holidayDates = new Set((holidays || []).map(h => h.holiday_date));

    // Filter sessions
    return sessions.filter(session => {
      // Check if session date is a public holiday
      if (holidayDates.has(session.session_date)) {
        return false; // Block session on public holiday
      }

      // Check if session falls within trainer's off days
      if (session.trainer_id && offDays) {
        const trainerOffPeriods = offDays.filter(od => od.trainer_id === session.trainer_id);
        
        for (const offPeriod of trainerOffPeriods) {
          const sessionDate = new Date(session.session_date);
          const fromDate = new Date(offPeriod.from_date);
          const toDate = new Date(offPeriod.to_date);
          
          // Check if session date is within the off period (inclusive)
          if (sessionDate >= fromDate && sessionDate <= toDate) {
            return false; // Block session during trainer's leave
          }
        }
      }

      return true; // Session is available
    });
  } catch (error) {
    console.error('Error filtering blocked sessions:', error);
    return sessions; // Return all sessions on error to avoid breaking the UI
  }
}
