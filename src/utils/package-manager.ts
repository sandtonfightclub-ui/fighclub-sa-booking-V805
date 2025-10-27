/**
 * Fight Club SA - Simple Package Management Utility
 * 
 * Clean, simple package management that handles 46 packages across 4 base types
 * Works with existing invoicing and booking systems
 */

import { supabase } from '../supabase'

// ==================== PACKAGE DEFINITIONS ====================

export interface PackageDefinition {
  id: string
  name: string
  price: number
  billing_frequency: string
  duration_months: number
  package_category: string
  sessions_per_week: number | null
  position: number
  // Benefits
  group_classes: number
  yoga: number
  sparring: number
  run_club: number
  open_gym: number
  one_on_one_sessions: number
  two_on_one_sessions: number
  // Overage charges (for detecting overage)
  overcharge_group_classes: number
  overcharge_yoga: number
  overcharge_sparring: number
  overcharge_run_club: number
  overcharge_open_gym: number
  overcharge_one_on_one: number
  overcharge_two_on_one: number
}

/**
 * Clean benefit groups based on user's logic:
 * 
 * Group Classes Benefits:
 * - Unlimited yoga, sparring, run_club, group_classes, open_gym
 * - Private sessions set to 0 (for overage tracking)
 * 
 * Private Sessions Benefits:
 * - Frequency-based sessions (x1/x2/x3 per week)
 * - Unlimited group class benefits included
 */
const BENEFIT_GROUPS = {
  GROUP_CLASSES: {
    // All Group Classes packages get these benefits (unlimited access)
    group_classes: -1, // Unlimited (-1 means unlimited)
    yoga: -1,          // Unlimited
    sparring: -1,      // Unlimited  
    run_club: -1,      // Unlimited
    open_gym: -1,      // Unlimited
    one_on_one_sessions: 0, // Cannot book 1-on-1 sessions (overage tracking)
    two_on_one_sessions: 0, // Cannot book 2-on-1 sessions (overage tracking)
  },
  GROUP_CLASSES_DUO: {
    // Same unlimited benefits for duo packages
    group_classes: -1,
    yoga: -1,
    sparring: -1,
    run_club: -1,
    open_gym: -1,
    one_on_one_sessions: 0,
    two_on_one_sessions: 0,
  },
  PRIVATE_SESSIONS_1ON1: {
    // Frequency-based private sessions + unlimited group benefits
    group_classes: -1,
    yoga: -1,
    sparring: -1,
    run_club: -1,
    open_gym: -1,
    one_on_one_sessions: 4, // Will be set based on x1/x2/x3 per week
    two_on_one_sessions: 0, // Cannot book 2-on-1 sessions
  },
  PRIVATE_SESSIONS_2ON1: {
    // Frequency-based duo sessions + unlimited group benefits  
    group_classes: -1,
    yoga: -1,
    sparring: -1,
    run_club: -1,
    open_gym: -1,
    one_on_one_sessions: 0, // Cannot book 1-on-1 sessions
    two_on_one_sessions: 4, // Will be set based on x1/x2/x3 per week
  }
} as const

/**
 * All 46 packages with exact pricing from memory
 * Clean structure that matches user's requirements
 */
const ALL_PACKAGES: Omit<PackageDefinition, 'id'>[] = [
  // ==================== GROUP CLASSES (6 packages) ====================
  {
    name: 'Unlimited Classes 24 Months',
    price: 630,
    billing_frequency: 'monthly',
    duration_months: 24,
    package_category: 'Group Classes',
    sessions_per_week: null,
    position: 1,
    ...BENEFIT_GROUPS.GROUP_CLASSES,
    // Overage charges (reasonable rates for additional usage)
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 250,
    overcharge_two_on_one: 350,
  },
  {
    name: 'Unlimited Classes 12 Months',
    price: 860,
    billing_frequency: 'monthly',
    duration_months: 12,
    package_category: 'Group Classes',
    sessions_per_week: null,
    position: 2,
    ...BENEFIT_GROUPS.GROUP_CLASSES,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 250,
    overcharge_two_on_one: 350,
  },
  {
    name: 'Unlimited Classes 6 Months',
    price: 1265,
    billing_frequency: 'monthly',
    duration_months: 6,
    package_category: 'Group Classes',
    sessions_per_week: null,
    position: 3,
    ...BENEFIT_GROUPS.GROUP_CLASSES,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 250,
    overcharge_two_on_one: 350,
  },
  {
    name: 'Unlimited Classes Monthly',
    price: 1725,
    billing_frequency: 'monthly',
    duration_months: 1,
    package_category: 'Group Classes',
    sessions_per_week: null,
    position: 4,
    ...BENEFIT_GROUPS.GROUP_CLASSES,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 250,
    overcharge_two_on_one: 350,
  },
  {
    name: '6 Months Unlimited Upfront',
    price: 6325,
    billing_frequency: 'upfront',
    duration_months: 6,
    package_category: 'Group Classes',
    sessions_per_week: null,
    position: 5,
    ...BENEFIT_GROUPS.GROUP_CLASSES,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 250,
    overcharge_two_on_one: 350,
  },
  {
    name: '12 Months Unlimited Upfront',
    price: 8600,
    billing_frequency: 'upfront',
    duration_months: 12,
    package_category: 'Group Classes',
    sessions_per_week: null,
    position: 6,
    ...BENEFIT_GROUPS.GROUP_CLASSES,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 250,
    overcharge_two_on_one: 350,
  },

  // ==================== GROUP CLASSES DUO (4 packages) ====================
  {
    name: 'Unlimited Classes for 2 (duo) 24 Months',
    price: 1150,
    billing_frequency: 'monthly',
    duration_months: 24,
    package_category: 'Group Classes Duo',
    sessions_per_week: null,
    position: 1,
    ...BENEFIT_GROUPS.GROUP_CLASSES_DUO,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 250,
    overcharge_two_on_one: 350,
  },
  {
    name: 'Unlimited Classes for 2 (duo) 12 Months',
    price: 1440,
    billing_frequency: 'monthly',
    duration_months: 12,
    package_category: 'Group Classes Duo',
    sessions_per_week: null,
    position: 2,
    ...BENEFIT_GROUPS.GROUP_CLASSES_DUO,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 250,
    overcharge_two_on_one: 350,
  },
  {
    name: 'Unlimited Classes for 2 (duo) 6 Months',
    price: 2240,
    billing_frequency: 'monthly',
    duration_months: 6,
    package_category: 'Group Classes Duo',
    sessions_per_week: null,
    position: 3,
    ...BENEFIT_GROUPS.GROUP_CLASSES_DUO,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 250,
    overcharge_two_on_one: 350,
  },
  {
    name: 'Unlimited Classes for 2 (duo) Monthly',
    price: 3160,
    billing_frequency: 'monthly',
    duration_months: 1,
    package_category: 'Group Classes Duo',
    sessions_per_week: null,
    position: 4,
    ...BENEFIT_GROUPS.GROUP_CLASSES_DUO,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 250,
    overcharge_two_on_one: 350,
  },

  // ==================== 1-ON-1 SESSIONS (18 packages) ====================
  // x1 Session per week
  {
    name: '1-on-1 x1 Session 24 Months',
    price: 1150,
    billing_frequency: 'monthly',
    duration_months: 24,
    package_category: '1-on-1 Sessions',
    sessions_per_week: 1,
    position: 1,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_1ON1,
    one_on_one_sessions: 4, // ~4 sessions per month for x1 per week
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 275,
    overcharge_two_on_one: 400,
  },
  {
    name: '1-on-1 x1 Session 12 Months',
    price: 1440,
    billing_frequency: 'monthly',
    duration_months: 12,
    package_category: '1-on-1 Sessions',
    sessions_per_week: 1,
    position: 2,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_1ON1,
    one_on_one_sessions: 4,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 275,
    overcharge_two_on_one: 400,
  },
  {
    name: '1-on-1 x1 Session 6 Months',
    price: 2010,
    billing_frequency: 'monthly',
    duration_months: 6,
    package_category: '1-on-1 Sessions',
    sessions_per_week: 1,
    position: 3,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_1ON1,
    one_on_one_sessions: 4,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 275,
    overcharge_two_on_one: 400,
  },
  {
    name: '1-on-1 x1 Session Monthly',
    price: 2755,
    billing_frequency: 'monthly',
    duration_months: 1,
    package_category: '1-on-1 Sessions',
    sessions_per_week: 1,
    position: 4,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_1ON1,
    one_on_one_sessions: 4,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 275,
    overcharge_two_on_one: 400,
  },
  {
    name: '1-on-1 x1 Session 6 Months Upfront',
    price: 10500,
    billing_frequency: 'upfront',
    duration_months: 6,
    package_category: '1-on-1 Sessions',
    sessions_per_week: 1,
    position: 5,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_1ON1,
    one_on_one_sessions: 4,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 275,
    overcharge_two_on_one: 400,
  },
  {
    name: '1-on-1 x1 Session 12 Months Upfront',
    price: 14400,
    billing_frequency: 'upfront',
    duration_months: 12,
    package_category: '1-on-1 Sessions',
    sessions_per_week: 1,
    position: 6,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_1ON1,
    one_on_one_sessions: 4,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 275,
    overcharge_two_on_one: 400,
  },

  // x2 Sessions per week
  {
    name: '1-on-1 x2 Sessions 24 Months',
    price: 2070,
    billing_frequency: 'monthly',
    duration_months: 24,
    package_category: '1-on-1 Sessions',
    sessions_per_week: 2,
    position: 7,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_1ON1,
    one_on_one_sessions: 8, // ~8 sessions per month for x2 per week
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 275,
    overcharge_two_on_one: 400,
  },
  {
    name: '1-on-1 x2 Sessions 12 Months',
    price: 2530,
    billing_frequency: 'monthly',
    duration_months: 12,
    package_category: '1-on-1 Sessions',
    sessions_per_week: 2,
    position: 8,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_1ON1,
    one_on_one_sessions: 8,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 275,
    overcharge_two_on_one: 400,
  },
  {
    name: '1-on-1 x2 Sessions 6 Months',
    price: 3220,
    billing_frequency: 'monthly',
    duration_months: 6,
    package_category: '1-on-1 Sessions',
    sessions_per_week: 2,
    position: 9,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_1ON1,
    one_on_one_sessions: 8,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 275,
    overcharge_two_on_one: 400,
  },
  {
    name: '1-on-1 x2 Sessions Monthly',
    price: 4140,
    billing_frequency: 'monthly',
    duration_months: 1,
    package_category: '1-on-1 Sessions',
    sessions_per_week: 2,
    position: 10,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_1ON1,
    one_on_one_sessions: 8,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 275,
    overcharge_two_on_one: 400,
  },
  {
    name: '1-on-1 x2 Sessions 6 Months Upfront',
    price: 16100,
    billing_frequency: 'upfront',
    duration_months: 6,
    package_category: '1-on-1 Sessions',
    sessions_per_week: 2,
    position: 11,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_1ON1,
    one_on_one_sessions: 8,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 275,
    overcharge_two_on_one: 400,
  },
  {
    name: '1-on-1 x2 Sessions 12 Months Upfront',
    price: 24150,
    billing_frequency: 'upfront',
    duration_months: 12,
    package_category: '1-on-1 Sessions',
    sessions_per_week: 2,
    position: 12,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_1ON1,
    one_on_one_sessions: 8,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 275,
    overcharge_two_on_one: 400,
  },

  // x3 Sessions per week
  {
    name: '1-on-1 x3 Sessions 24 Months',
    price: 3100,
    billing_frequency: 'monthly',
    duration_months: 24,
    package_category: '1-on-1 Sessions',
    sessions_per_week: 3,
    position: 13,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_1ON1,
    one_on_one_sessions: 12, // ~12 sessions per month for x3 per week
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 275,
    overcharge_two_on_one: 400,
  },
  {
    name: '1-on-1 x3 Sessions 12 Months',
    price: 3795,
    billing_frequency: 'monthly',
    duration_months: 12,
    package_category: '1-on-1 Sessions',
    sessions_per_week: 3,
    position: 14,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_1ON1,
    one_on_one_sessions: 12,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 275,
    overcharge_two_on_one: 400,
  },
  {
    name: '1-on-1 x3 Sessions 6 Months',
    price: 4830,
    billing_frequency: 'monthly',
    duration_months: 6,
    package_category: '1-on-1 Sessions',
    sessions_per_week: 3,
    position: 15,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_1ON1,
    one_on_one_sessions: 12,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 275,
    overcharge_two_on_one: 400,
  },
  {
    name: '1-on-1 x3 Sessions Monthly',
    price: 6210,
    billing_frequency: 'monthly',
    duration_months: 1,
    package_category: '1-on-1 Sessions',
    sessions_per_week: 3,
    position: 16,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_1ON1,
    one_on_one_sessions: 12,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 275,
    overcharge_two_on_one: 400,
  },
  {
    name: '1-on-1 x3 Sessions 6 Months Upfront',
    price: 24150,
    billing_frequency: 'upfront',
    duration_months: 6,
    package_category: '1-on-1 Sessions',
    sessions_per_week: 3,
    position: 17,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_1ON1,
    one_on_one_sessions: 12,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 275,
    overcharge_two_on_one: 400,
  },
  {
    name: '1-on-1 x3 Sessions 12 Months Upfront',
    price: 37950,
    billing_frequency: 'upfront',
    duration_months: 12,
    package_category: '1-on-1 Sessions',
    sessions_per_week: 3,
    position: 18,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_1ON1,
    one_on_one_sessions: 12,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 275,
    overcharge_two_on_one: 400,
  },

  // ==================== 2-ON-1 SESSIONS (18 packages) ====================
  // x1 Session per week
  {
    name: '2-on-1 x1 Session 24 Months',
    price: 1610,
    billing_frequency: 'monthly',
    duration_months: 24,
    package_category: '2-on-1 Sessions',
    sessions_per_week: 1,
    position: 1,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_2ON1,
    two_on_one_sessions: 4, // ~4 sessions per month for x1 per week
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 300,
    overcharge_two_on_one: 275,
  },
  {
    name: '2-on-1 x1 Session 12 Months',
    price: 1980,
    billing_frequency: 'monthly',
    duration_months: 12,
    package_category: '2-on-1 Sessions',
    sessions_per_week: 1,
    position: 2,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_2ON1,
    two_on_one_sessions: 4,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 300,
    overcharge_two_on_one: 275,
  },
  {
    name: '2-on-1 x1 Session 6 Months',
    price: 2575,
    billing_frequency: 'monthly',
    duration_months: 6,
    package_category: '2-on-1 Sessions',
    sessions_per_week: 1,
    position: 3,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_2ON1,
    two_on_one_sessions: 4,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 300,
    overcharge_two_on_one: 275,
  },
  {
    name: '2-on-1 x1 Session Monthly',
    price: 3220,
    billing_frequency: 'monthly',
    duration_months: 1,
    package_category: '2-on-1 Sessions',
    sessions_per_week: 1,
    position: 4,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_2ON1,
    two_on_one_sessions: 4,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 300,
    overcharge_two_on_one: 275,
  },
  {
    name: '2-on-1 x1 Session 6 Months Upfront',
    price: 12875,
    billing_frequency: 'upfront',
    duration_months: 6,
    package_category: '2-on-1 Sessions',
    sessions_per_week: 1,
    position: 5,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_2ON1,
    two_on_one_sessions: 4,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 300,
    overcharge_two_on_one: 275,
  },
  {
    name: '2-on-1 x1 Session 12 Months Upfront',
    price: 19800,
    billing_frequency: 'upfront',
    duration_months: 12,
    package_category: '2-on-1 Sessions',
    sessions_per_week: 1,
    position: 6,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_2ON1,
    two_on_one_sessions: 4,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 300,
    overcharge_two_on_one: 275,
  },

  // x2 Sessions per week
  {
    name: '2-on-1 x2 Sessions 24 Months',
    price: 2300,
    billing_frequency: 'monthly',
    duration_months: 24,
    package_category: '2-on-1 Sessions',
    sessions_per_week: 2,
    position: 7,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_2ON1,
    two_on_one_sessions: 8, // ~8 sessions per month for x2 per week
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 300,
    overcharge_two_on_one: 275,
  },
  {
    name: '2-on-1 x2 Sessions 12 Months',
    price: 3035,
    billing_frequency: 'monthly',
    duration_months: 12,
    package_category: '2-on-1 Sessions',
    sessions_per_week: 2,
    position: 8,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_2ON1,
    two_on_one_sessions: 8,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 300,
    overcharge_two_on_one: 275,
  },
  {
    name: '2-on-1 x2 Sessions 6 Months',
    price: 4230,
    billing_frequency: 'monthly',
    duration_months: 6,
    package_category: '2-on-1 Sessions',
    sessions_per_week: 2,
    position: 9,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_2ON1,
    two_on_one_sessions: 8,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 300,
    overcharge_two_on_one: 275,
  },
  {
    name: '2-on-1 x2 Sessions Monthly',
    price: 5220,
    billing_frequency: 'monthly',
    duration_months: 1,
    package_category: '2-on-1 Sessions',
    sessions_per_week: 2,
    position: 10,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_2ON1,
    two_on_one_sessions: 8,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 300,
    overcharge_two_on_one: 275,
  },
  {
    name: '2-on-1 x2 Sessions 6 Months Upfront',
    price: 21150,
    billing_frequency: 'upfront',
    duration_months: 6,
    package_category: '2-on-1 Sessions',
    sessions_per_week: 2,
    position: 11,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_2ON1,
    two_on_one_sessions: 8,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 300,
    overcharge_two_on_one: 275,
  },
  {
    name: '2-on-1 x2 Sessions 12 Months Upfront',
    price: 30035,
    billing_frequency: 'upfront',
    duration_months: 12,
    package_category: '2-on-1 Sessions',
    sessions_per_week: 2,
    position: 12,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_2ON1,
    two_on_one_sessions: 8,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 300,
    overcharge_two_on_one: 275,
  },

  // x3 Sessions per week
  {
    name: '2-on-1 x3 Sessions 24 Months',
    price: 3450,
    billing_frequency: 'monthly',
    duration_months: 24,
    package_category: '2-on-1 Sessions',
    sessions_per_week: 3,
    position: 13,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_2ON1,
    two_on_one_sessions: 12, // ~12 sessions per month for x3 per week
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 300,
    overcharge_two_on_one: 275,
  },
  {
    name: '2-on-1 x3 Sessions 12 Months',
    price: 4554,
    billing_frequency: 'monthly',
    duration_months: 12,
    package_category: '2-on-1 Sessions',
    sessions_per_week: 3,
    position: 14,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_2ON1,
    two_on_one_sessions: 12,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 300,
    overcharge_two_on_one: 275,
  },
  {
    name: '2-on-1 x3 Sessions 6 Months',
    price: 6350,
    billing_frequency: 'monthly',
    duration_months: 6,
    package_category: '2-on-1 Sessions',
    sessions_per_week: 3,
    position: 15,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_2ON1,
    two_on_one_sessions: 12,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 300,
    overcharge_two_on_one: 275,
  },
  {
    name: '2-on-1 x3 Sessions Monthly',
    price: 8280,
    billing_frequency: 'monthly',
    duration_months: 1,
    package_category: '2-on-1 Sessions',
    sessions_per_week: 3,
    position: 16,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_2ON1,
    two_on_one_sessions: 12,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 300,
    overcharge_two_on_one: 275,
  },
  {
    name: '2-on-1 x3 Sessions 6 Months Upfront',
    price: 31750,
    billing_frequency: 'upfront',
    duration_months: 6,
    package_category: '2-on-1 Sessions',
    sessions_per_week: 3,
    position: 17,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_2ON1,
    two_on_one_sessions: 12,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 300,
    overcharge_two_on_one: 275,
  },
  {
    name: '2-on-1 x3 Sessions 12 Months Upfront',
    price: 45540,
    billing_frequency: 'upfront',
    duration_months: 12,
    package_category: '2-on-1 Sessions',
    sessions_per_week: 3,
    position: 18,
    ...BENEFIT_GROUPS.PRIVATE_SESSIONS_2ON1,
    two_on_one_sessions: 12,
    overcharge_group_classes: 50,
    overcharge_yoga: 25,
    overcharge_sparring: 25,
    overcharge_run_club: 25,
    overcharge_open_gym: 0,
    overcharge_one_on_one: 300,
    overcharge_two_on_one: 275,
  },
]

// ==================== UTILITY FUNCTIONS ====================

/**
 * Initialize all 46 packages in the database
 * Only call this once during setup
 */
export async function initializeAllPackages(): Promise<void> {
  console.log('🎯 Initializing all 46 Fight Club SA packages...')
  
  try {
    // Check if packages already exist
    const { data: existingPackages } = await supabase
      .from('packages')
      .select('id, name')
    
    if (existingPackages && existingPackages.length > 0) {
      console.log(`⚠️  ${existingPackages.length} packages already exist. Skipping initialization.`)
      return
    }

    // Insert all packages
    const packagesToInsert = ALL_PACKAGES.map((pkg, index) => ({
      id: crypto.randomUUID(), // Generate unique IDs
      name: pkg.name,
      description: `${pkg.package_category} - ${pkg.billing_frequency} billing`,
      type: 'normal',
      price: pkg.price,
      duration_months: pkg.duration_months,
      billing_frequency: pkg.billing_frequency,
      package_category: pkg.package_category,
      sessions_per_week: pkg.sessions_per_week,
      position: pkg.position,
      
      // Benefit columns (stored directly in packages table)
      benefit_group_classes: pkg.group_classes,
      benefit_yoga: pkg.yoga,
      benefit_sparring: pkg.sparring,
      benefit_run_club: pkg.run_club,
      benefit_open_gym: pkg.open_gym,
      benefit_one_on_one_sessions: pkg.one_on_one_sessions,
      benefit_two_on_one_sessions: pkg.two_on_one_sessions,
      
      // Overage charge columns
      overcharge_group_classes: pkg.overcharge_group_classes,
      overcharge_yoga: pkg.overcharge_yoga,
      overcharge_sparring: pkg.overcharge_sparring,
      overcharge_run_club: pkg.overcharge_run_club,
      overcharge_open_gym: pkg.overcharge_open_gym,
      overcharge_one_on_one: pkg.overcharge_one_on_one,
      overcharge_two_on_one: pkg.overcharge_two_on_one,
    }))

    const { error } = await supabase
      .from('packages')
      .insert(packagesToInsert)

    if (error) {
      console.error('❌ Error inserting packages:', error)
      throw error
    }

    console.log('✅ Successfully initialized all 46 packages!')
    console.log(`📊 Packages by category:`)
    console.log(`   - Group Classes: ${packagesToInsert.filter(p => p.package_category === 'Group Classes').length}`)
    console.log(`   - Group Classes Duo: ${packagesToInsert.filter(p => p.package_category === 'Group Classes Duo').length}`)
    console.log(`   - 1-on-1 Sessions: ${packagesToInsert.filter(p => p.package_category === '1-on-1 Sessions').length}`)
    console.log(`   - 2-on-1 Sessions: ${packagesToInsert.filter(p => p.package_category === '2-on-1 Sessions').length}`)
    
  } catch (error) {
    console.error('❌ Failed to initialize packages:', error)
    throw error
  }
}

/**
 * Get all packages organized by category
 * Returns clean data structure for UI components
 */
export async function getPackagesByCategory() {
  try {
    const { data: packages, error } = await supabase
      .from('packages')
      .select('*')
      .order('package_category, position, price')

    if (error) throw error

    // Group packages by category
    const packagesByCategory = {
      'Group Classes': [],
      'Group Classes Duo': [],
      '1-on-1 Sessions': [],
      '2-on-1 Sessions': []
    }

    packages?.forEach(pkg => {
      const category = pkg.package_category as keyof typeof packagesByCategory
      if (packagesByCategory[category]) {
        packagesByCategory[category].push(pkg)
      }
    })

    return packagesByCategory
  } catch (error) {
    console.error('Error fetching packages:', error)
    throw error
  }
}

/**
 * Get a single package by ID with benefits
 * Returns package with all benefit data
 */
export async function getPackageById(packageId: string) {
  try {
    const { data: packageData, error } = await supabase
      .from('packages')
      .select('*')
      .eq('id', packageId)
      .single()

    if (error) throw error
    return packageData
  } catch (error) {
    console.error('Error fetching package:', error)
    throw error
  }
}

/**
 * Update package pricing
 * Simple function for price updates without affecting benefits
 */
export async function updatePackagePrice(packageId: string, newPrice: number): Promise<void> {
  try {
    const { error } = await supabase
      .from('packages')
      .update({ price: newPrice })
      .eq('id', packageId)

    if (error) throw error
    console.log(`✅ Updated package ${packageId} price to R${newPrice}`)
  } catch (error) {
    console.error('Error updating package price:', error)
    throw error
  }
}

/**
 * Update package benefits
 * Simple function for benefit updates without affecting pricing
 */
export async function updatePackageBenefits(packageId: string, benefits: Partial<{
  group_classes: number
  yoga: number
  sparring: number
  run_club: number
  open_gym: number
  one_on_one_sessions: number
  two_on_one_sessions: number
}>): Promise<void> {
  try {
    const updateData: any = {}
    
    Object.entries(benefits).forEach(([key, value]) => {
      updateData[`benefit_${key}`] = value
    })

    const { error } = await supabase
      .from('packages')
      .update(updateData)
      .eq('id', packageId)

    if (error) throw error
    console.log(`✅ Updated package ${packageId} benefits:`, benefits)
  } catch (error) {
    console.error('Error updating package benefits:', error)
    throw error
  }
}

/**
 * Get packages for invoicing (uses price)
 * Returns packages with price data for billing calculations
 */
export async function getPackagesForInvoicing() {
  try {
    const { data: packages, error } = await supabase
      .from('packages')
      .select('id, name, price, package_category, billing_frequency, duration_months')
      .order('package_category, price')

    if (error) throw error
    return packages || []
  } catch (error) {
    console.error('Error fetching packages for invoicing:', error)
    throw error
  }
}

/**
 * Get packages for bookings (uses session allocations)
 * Returns packages with benefit allocations for booking logic
 */
export async function getPackagesForBooking() {
  try {
    const { data: packages, error } = await supabase
      .from('packages')
      .select(`
        id, 
        name, 
        package_category,
        benefit_group_classes,
        benefit_yoga,
        benefit_sparring,
        benefit_run_club,
        benefit_open_gym,
        benefit_one_on_one_sessions,
        benefit_two_on_one_sessions,
        overcharge_group_classes,
        overcharge_yoga,
        overcharge_sparring,
        overcharge_run_club,
        overcharge_open_gym,
        overcharge_one_on_one,
        overcharge_two_on_one
      `)
      .order('package_category, price')

    if (error) throw error
    return packages || []
  } catch (error) {
    console.error('Error fetching packages for booking:', error)
    throw error
  }
}

/**
 * Check if member can book a session based on their package
 * Returns true if member has allocations remaining, false if overage needed
 */
export async function checkSessionBookingEligibility(
  packageId: string, 
  sessionType: string, 
  currentUsage: number
): Promise<{ canBook: boolean; overageCharge?: number; remaining?: number }> {
  try {
    const pkg = await getPackageById(packageId)
    if (!pkg) throw new Error('Package not found')

    // Get the benefit allocation for this session type
    const benefitKey = `benefit_${sessionType}` as keyof typeof pkg
    const allocation = pkg[benefitKey] as number
    const overageKey = `overcharge_${sessionType}` as keyof typeof pkg
    const overageCharge = pkg[overageKey] as number

    // -1 means unlimited access
    if (allocation === -1) {
      return { canBook: true }
    }

    // Check if within allocation
    if (currentUsage < allocation) {
      return { 
        canBook: true, 
        remaining: allocation - currentUsage 
      }
    }

    // Over allocation - can book with overage charge
    return { 
      canBook: false, 
      overageCharge,
      remaining: 0
    }

  } catch (error) {
    console.error('Error checking booking eligibility:', error)
    throw error
  }
}

/**
 * Add new 1-2 session per week group classes option (for future expansion)
 * This function shows how to add the planned 1-2 session/week group classes
 */
export async function addGroupClassesSessionOptions(): Promise<void> {
  console.log('🎯 Adding 1-2 session per week group classes options...')
  
  // Future expansion: Add group classes with limited sessions per week
  const sessionOptions = [
    { name: 'Group Classes x1 Session per week', sessions_per_week: 1, price_modifier: 0.8 },
    { name: 'Group Classes x2 Sessions per week', sessions_per_week: 2, price_modifier: 0.9 },
  ]

  try {
    for (const option of sessionOptions) {
      // Create new package variants for each billing period
      const billingPeriods = [
        { duration: 24, price: 630 },
        { duration: 12, price: 860 },
        { duration: 6, price: 1265 },
        { duration: 1, price: 1725 },
      ]

      for (const period of billingPeriods) {
        const newPackage = {
          id: crypto.randomUUID(),
          name: `${option.name} ${period.duration} Months`,
          description: `Limited group classes - ${option.sessions_per_week} session per week`,
          type: 'normal',
          price: Math.round(period.price * option.price_modifier),
          duration_months: period.duration,
          billing_frequency: 'monthly',
          package_category: 'Group Classes',
          sessions_per_week: option.sessions_per_week,
          position: 100 + option.sessions_per_week, // Position after unlimited options
          
          // Limited benefits instead of unlimited
          benefit_group_classes: 4 * option.sessions_per_week, // 4 sessions per week
          benefit_yoga: 4 * option.sessions_per_week,
          benefit_sparring: 4 * option.sessions_per_week,
          benefit_run_club: 4 * option.sessions_per_week,
          benefit_open_gym: -1, // Still unlimited open gym
          benefit_one_on_one_sessions: 0,
          benefit_two_on_one_sessions: 0,
          
          // Overage charges
          overcharge_group_classes: 30,
          overcharge_yoga: 20,
          overcharge_sparring: 20,
          overcharge_run_club: 20,
          overcharge_open_gym: 0,
          overcharge_one_on_one: 250,
          overcharge_two_on_one: 350,
        }

        const { error } = await supabase
          .from('packages')
          .insert(newPackage)

        if (error) throw error
      }
    }

    console.log('✅ Successfully added 1-2 session per week group classes options!')
  } catch (error) {
    console.error('❌ Failed to add group classes session options:', error)
    throw error
  }
}

// ==================== HELPER FUNCTIONS ====================

/**
 * Get billing period display name
 */
export function getBillingPeriodDisplay(durationMonths: number, billingFrequency: string): string {
  if (billingFrequency === 'upfront') {
    return `${durationMonths} Months Upfront`
  }
  
  if (durationMonths === 1) return 'Monthly'
  if (durationMonths === 6) return '6 Months'
  if (durationMonths === 12) return '12 Months'
  if (durationMonths === 24) return '24 Months'
  
  return `${durationMonths} Months`
}

/**
 * Get session frequency display
 */
export function getSessionFrequencyDisplay(sessionsPerWeek: number | null): string {
  if (!sessionsPerWeek) return 'Unlimited'
  if (sessionsPerWeek === 1) return 'x1 Session per week'
  if (sessionsPerWeek === 2) return 'x2 Sessions per week'
  if (sessionsPerWeek === 3) return 'x3 Sessions per week'
  
  return `${sessionsPerWeek} sessions per week`
}

/**
 * Format price display
 */
export function formatPrice(price: number): string {
  return `R${price.toLocaleString()}`
}

/**
 * Get benefit display text
 */
export function getBenefitDisplay(count: number): string {
  if (count === -1) return 'Unlimited'
  return `${count} per month`
}

console.log('🎯 Package Manager loaded! Use initializeAllPackages() to set up all 46 packages.')
console.log('📋 Available functions:')
console.log('   - initializeAllPackages() - Set up all packages')
console.log('   - getPackagesByCategory() - Get packages organized by category')
console.log('   - getPackagesForInvoicing() - Get packages for billing')
console.log('   - getPackagesForBooking() - Get packages for session booking')
console.log('   - checkSessionBookingEligibility() - Check if member can book session')
console.log('   - updatePackagePrice() - Update package pricing')
console.log('   - updatePackageBenefits() - Update package benefits')
console.log('   - addGroupClassesSessionOptions() - Add future 1-2 session/week options')