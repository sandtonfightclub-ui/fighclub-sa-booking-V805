-- Migration: add_branch_assignment_to_support_tickets
-- Created at: 1760466335

-- Add branch assignment column to support_tickets
ALTER TABLE support_tickets ADD COLUMN IF NOT EXISTS assigned_branch branch_location;

-- Add check constraint to ensure ticket is assigned to EITHER branch OR staff, not both
ALTER TABLE support_tickets 
ADD CONSTRAINT check_single_assignment 
CHECK (
  (assigned_branch IS NULL AND assigned_staff_id IS NULL) OR  -- Unassigned
  (assigned_branch IS NOT NULL AND assigned_staff_id IS NULL) OR  -- Assigned to branch
  (assigned_branch IS NULL AND assigned_staff_id IS NOT NULL)     -- Assigned to staff
);

-- Add index for efficient branch-based queries
CREATE INDEX IF NOT EXISTS idx_support_tickets_assigned_branch ON support_tickets(assigned_branch);

-- Add comment
COMMENT ON COLUMN support_tickets.assigned_branch IS 'Branch location assigned to handle this ticket (mutually exclusive with assigned_staff_id)';;