-- Migration: enable_rls_member_data_tables
-- Created at: 1760046496

-- Enable RLS on member-specific data tables
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE check_ins ENABLE ROW LEVEL SECURITY;
ALTER TABLE dependants ENABLE ROW LEVEL SECURITY;
ALTER TABLE member_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE member_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE member_favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE member_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE member_streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE member_benefit_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE member_add_ons ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE membership_freezes ENABLE ROW LEVEL SECURITY;
ALTER TABLE member_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE parental_consent ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Bookings policies
CREATE POLICY "bookings_select_own"
ON bookings
FOR SELECT
TO authenticated
USING (
  member_id IN (
    SELECT id FROM members WHERE user_id = auth.uid()
  )
);

CREATE POLICY "bookings_insert_own"
ON bookings
FOR INSERT
TO authenticated
WITH CHECK (
  member_id IN (
    SELECT id FROM members WHERE user_id = auth.uid()
  )
);

CREATE POLICY "bookings_update_own"
ON bookings
FOR UPDATE
TO authenticated
USING (
  member_id IN (
    SELECT id FROM members WHERE user_id = auth.uid()
  )
);

CREATE POLICY "bookings_admin_access"
ON bookings
FOR ALL
TO authenticated
USING (is_admin());

CREATE POLICY "bookings_service_role_access"
ON bookings
FOR ALL
TO service_role
USING (true);

-- Session bookings policies
CREATE POLICY "session_bookings_select_own"
ON session_bookings
FOR SELECT
TO authenticated
USING (
  member_id IN (
    SELECT id FROM members WHERE user_id = auth.uid()
  )
);

CREATE POLICY "session_bookings_insert_own"
ON session_bookings
FOR INSERT
TO authenticated
WITH CHECK (
  member_id IN (
    SELECT id FROM members WHERE user_id = auth.uid()
  )
);

CREATE POLICY "session_bookings_update_own"
ON session_bookings
FOR UPDATE
TO authenticated
USING (
  member_id IN (
    SELECT id FROM members WHERE user_id = auth.uid()
  )
);

CREATE POLICY "session_bookings_admin_access"
ON session_bookings
FOR ALL
TO authenticated
USING (is_staff());

CREATE POLICY "session_bookings_service_role_access"
ON session_bookings
FOR ALL
TO service_role
USING (true);

-- Check-ins policies
CREATE POLICY "check_ins_select_own"
ON check_ins
FOR SELECT
TO authenticated
USING (
  member_id IN (
    SELECT id FROM members WHERE user_id = auth.uid()
  )
);

CREATE POLICY "check_ins_admin_staff_access"
ON check_ins
FOR ALL
TO authenticated
USING (is_staff());

CREATE POLICY "check_ins_service_role_access"
ON check_ins
FOR ALL
TO service_role
USING (true);

-- Dependants policies (members can manage their own dependants)
CREATE POLICY "dependants_select_own"
ON dependants
FOR SELECT
TO authenticated
USING (
  member_id IN (
    SELECT id FROM members WHERE user_id = auth.uid()
  )
);

CREATE POLICY "dependants_manage_own"
ON dependants
FOR ALL
TO authenticated
USING (
  member_id IN (
    SELECT id FROM members WHERE user_id = auth.uid()
  )
);

CREATE POLICY "dependants_admin_access"
ON dependants
FOR ALL
TO authenticated
USING (is_admin());

CREATE POLICY "dependants_service_role_access"
ON dependants
FOR ALL
TO service_role
USING (true);

-- Member achievements (own access)
CREATE POLICY "member_achievements_select_own"
ON member_achievements
FOR SELECT
TO authenticated
USING (
  member_id IN (
    SELECT id FROM members WHERE user_id = auth.uid()
  )
);

CREATE POLICY "member_achievements_admin_access"
ON member_achievements
FOR ALL
TO authenticated
USING (is_staff());

CREATE POLICY "member_achievements_service_role_access"
ON member_achievements
FOR ALL
TO service_role
USING (true);

-- Member preferences (own access)
CREATE POLICY "member_preferences_manage_own"
ON member_preferences
FOR ALL
TO authenticated
USING (
  member_id IN (
    SELECT id FROM members WHERE user_id = auth.uid()
  )
);

CREATE POLICY "member_preferences_admin_access"
ON member_preferences
FOR ALL
TO authenticated
USING (is_admin());

CREATE POLICY "member_preferences_service_role_access"
ON member_preferences
FOR ALL
TO service_role
USING (true);

-- Apply similar patterns to other member-specific tables
CREATE POLICY "member_favorites_manage_own" ON member_favorites FOR ALL TO authenticated USING (member_id IN (SELECT id FROM members WHERE user_id = auth.uid()));
CREATE POLICY "member_favorites_admin_access" ON member_favorites FOR ALL TO authenticated USING (is_admin());
CREATE POLICY "member_favorites_service_role_access" ON member_favorites FOR ALL TO service_role USING (true);

CREATE POLICY "member_stats_select_own" ON member_stats FOR SELECT TO authenticated USING (member_id IN (SELECT id FROM members WHERE user_id = auth.uid()));
CREATE POLICY "member_stats_admin_access" ON member_stats FOR ALL TO authenticated USING (is_staff());
CREATE POLICY "member_stats_service_role_access" ON member_stats FOR ALL TO service_role USING (true);

CREATE POLICY "member_streaks_select_own" ON member_streaks FOR SELECT TO authenticated USING (member_id IN (SELECT id FROM members WHERE user_id = auth.uid()));
CREATE POLICY "member_streaks_admin_access" ON member_streaks FOR ALL TO authenticated USING (is_staff());
CREATE POLICY "member_streaks_service_role_access" ON member_streaks FOR ALL TO service_role USING (true);

CREATE POLICY "member_benefit_allocations_select_own" ON member_benefit_allocations FOR SELECT TO authenticated USING (member_id IN (SELECT id FROM members WHERE user_id = auth.uid()));
CREATE POLICY "member_benefit_allocations_admin_access" ON member_benefit_allocations FOR ALL TO authenticated USING (is_admin());
CREATE POLICY "member_benefit_allocations_service_role_access" ON member_benefit_allocations FOR ALL TO service_role USING (true);

CREATE POLICY "member_add_ons_manage_own" ON member_add_ons FOR ALL TO authenticated USING (member_id IN (SELECT id FROM members WHERE user_id = auth.uid()));
CREATE POLICY "member_add_ons_admin_access" ON member_add_ons FOR ALL TO authenticated USING (is_admin());
CREATE POLICY "member_add_ons_service_role_access" ON member_add_ons FOR ALL TO service_role USING (true);

CREATE POLICY "session_usage_select_own" ON session_usage FOR SELECT TO authenticated USING (member_id IN (SELECT id FROM members WHERE user_id = auth.uid()));
CREATE POLICY "session_usage_admin_access" ON session_usage FOR ALL TO authenticated USING (is_staff());
CREATE POLICY "session_usage_service_role_access" ON session_usage FOR ALL TO service_role USING (true);

CREATE POLICY "session_ratings_manage_own" ON session_ratings FOR ALL TO authenticated USING (member_id IN (SELECT id FROM members WHERE user_id = auth.uid()));
CREATE POLICY "session_ratings_staff_read" ON session_ratings FOR SELECT TO authenticated USING (is_staff());
CREATE POLICY "session_ratings_service_role_access" ON session_ratings FOR ALL TO service_role USING (true);

CREATE POLICY "membership_freezes_select_own" ON membership_freezes FOR SELECT TO authenticated USING (member_id IN (SELECT id FROM members WHERE user_id = auth.uid()));
CREATE POLICY "membership_freezes_admin_access" ON membership_freezes FOR ALL TO authenticated USING (is_admin());
CREATE POLICY "membership_freezes_service_role_access" ON membership_freezes FOR ALL TO service_role USING (true);

CREATE POLICY "member_subscriptions_select_own" ON member_subscriptions FOR SELECT TO authenticated USING (member_id IN (SELECT id FROM members WHERE user_id = auth.uid()));
CREATE POLICY "member_subscriptions_admin_access" ON member_subscriptions FOR ALL TO authenticated USING (is_admin());
CREATE POLICY "member_subscriptions_service_role_access" ON member_subscriptions FOR ALL TO service_role USING (true);

CREATE POLICY "parental_consent_select_own" ON parental_consent FOR SELECT TO authenticated USING (member_id IN (SELECT id FROM members WHERE user_id = auth.uid()));
CREATE POLICY "parental_consent_admin_access" ON parental_consent FOR ALL TO authenticated USING (is_admin());
CREATE POLICY "parental_consent_service_role_access" ON parental_consent FOR ALL TO service_role USING (true);

CREATE POLICY "notifications_select_own" ON notifications FOR SELECT TO authenticated USING (member_id IN (SELECT id FROM members WHERE user_id = auth.uid()));
CREATE POLICY "notifications_admin_access" ON notifications FOR ALL TO authenticated USING (is_admin());
CREATE POLICY "notifications_service_role_access" ON notifications FOR ALL TO service_role USING (true);;