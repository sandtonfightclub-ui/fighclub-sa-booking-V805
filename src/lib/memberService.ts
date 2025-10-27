// Member Service - Types and utilities for member management

export interface MembershipPackage {
  id: string
  name: string
  price: number
  billing_cycle: string
  description: string
  created_at: string
  updated_at: string
  billing_frequency: string
  price_per_billing: number
  total_billing_cycles: number
  package_length_months: number
  duration_months: number
  is_active: boolean
  features: string[]
  total_package_value: number
}

export interface Member {
  id: string
  member_id: string
  first_name: string
  last_name: string
  email: string
  phone: string
  branch: string
  id_passport_number: string
  date_of_birth: string
  first_billing_date: string
  last_billing_date: string
  package_id: string
  membership_status: string
  status: string
  created_at: string
  updated_at: string
}

export interface Invoice {
  id: string
  member_id: string
  invoice_number: string
  amount: number
  due_date: string
  status: string
  notes: string
  package_id: string
  created_at: string
  updated_at: string
}


// Placeholder for member service functions
export const memberService = {
  getSafetyMonitoringReport: async () => { throw new Error('Not implemented'); },
  triggerInvoiceScheduler: async () => { throw new Error('Not implemented'); },
  getPackages: async () => { throw new Error('Not implemented'); },
  createPackage: async (pkg: any) => { throw new Error('Not implemented'); },
  updatePackage: async (id: string, pkg: any) => { throw new Error('Not implemented'); },
  getBillingFrequencyPrice: (pkg: MembershipPackage, freq: string) => 0,
  getBillingFrequencyName: (freq: string) => freq,
};
