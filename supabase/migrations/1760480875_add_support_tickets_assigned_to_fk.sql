-- Migration: add_support_tickets_assigned_to_fk
-- Created at: 1760480875


-- Add foreign key constraint for assigned_to column
ALTER TABLE support_tickets
ADD CONSTRAINT support_tickets_assigned_to_fkey
FOREIGN KEY (assigned_to)
REFERENCES admin_users(id)
ON DELETE SET NULL;
;