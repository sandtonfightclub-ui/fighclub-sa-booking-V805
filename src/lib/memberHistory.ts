import { supabase } from '../supabase'

interface AddHistoryEntryParams {
  member_id: string
  action_type: 'profile_update' | 'package_change' | 'freeze' | 'cancel' | 'reactivate' | 'payment_method_change'
  action_description: string
  old_values?: any
  new_values?: any
  staff_member_name?: string
  staff_member_id?: string
}

export const addMemberHistoryEntry = async (params: AddHistoryEntryParams): Promise<boolean> => {
  try {
    const { error } = await supabase.functions.invoke('get-member-history', {
      body: params
    })
    
    if (error) {
      console.error('Error adding history entry:', error)
      return false
    }
    
    return true
  } catch (err) {
    console.error('Error adding history entry:', err)
    return false
  }
}

// Helper function to get current staff member name from session or localStorage
export const getCurrentStaffMember = (): { name?: string, id?: string } => {
  // Try to get from localStorage or session storage
  const staffData = localStorage.getItem('staff_member')
  if (staffData) {
    try {
      const parsed = JSON.parse(staffData)
      return {
        name: parsed.name || parsed.first_name + ' ' + parsed.last_name,
        id: parsed.id
      }
    } catch (e) {
      // Fallback to basic info
    }
  }
  
  // Return default if no staff info available
  return {
    name: 'Staff Member',
    id: undefined
  }
}