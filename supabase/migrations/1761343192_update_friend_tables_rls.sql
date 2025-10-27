-- Migration: update_friend_tables_rls
-- Created at: 1761343192


-- Enable RLS on friend tables if not already enabled
ALTER TABLE friend_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE friendships ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist to recreate them
DROP POLICY IF EXISTS "Members can view friend requests" ON friend_requests;
DROP POLICY IF EXISTS "Members can create friend requests" ON friend_requests;
DROP POLICY IF EXISTS "Members can update friend requests" ON friend_requests;
DROP POLICY IF EXISTS "Members can view friendships" ON friendships;
DROP POLICY IF EXISTS "Members can create friendships" ON friendships;

-- Friend requests policies
CREATE POLICY "Members can view friend requests" ON friend_requests
    FOR SELECT USING (
        auth.role() IN ('anon', 'service_role') AND
        (requester_id IN (SELECT id FROM members WHERE user_id = auth.uid()) OR
         recipient_id IN (SELECT id FROM members WHERE user_id = auth.uid()))
    );

CREATE POLICY "Members can create friend requests" ON friend_requests
    FOR INSERT WITH CHECK (auth.role() IN ('anon', 'service_role'));

CREATE POLICY "Members can update friend requests" ON friend_requests
    FOR UPDATE USING (
        auth.role() IN ('anon', 'service_role') AND
        recipient_id IN (SELECT id FROM members WHERE user_id = auth.uid())
    );

-- Friendships policies
CREATE POLICY "Members can view friendships" ON friendships
    FOR SELECT USING (
        auth.role() IN ('anon', 'service_role') AND
        (member1_id IN (SELECT id FROM members WHERE user_id = auth.uid()) OR
         member2_id IN (SELECT id FROM members WHERE user_id = auth.uid()))
    );

CREATE POLICY "Members can create friendships" ON friendships
    FOR INSERT WITH CHECK (auth.role() IN ('anon', 'service_role'));

-- Add delete policy for unfriending
CREATE POLICY "Members can delete friendships" ON friendships
    FOR DELETE USING (
        auth.role() IN ('anon', 'service_role') AND
        (member1_id IN (SELECT id FROM members WHERE user_id = auth.uid()) OR
         member2_id IN (SELECT id FROM members WHERE user_id = auth.uid()))
    );
;