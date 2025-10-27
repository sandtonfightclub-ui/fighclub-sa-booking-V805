-- Migration: create_branch_admin_users_direct
-- Created at: 1760564740


-- Create branch admin users directly in admin_users table
-- These will be used for branch-level access

INSERT INTO admin_users (auth_user_id, email, password_hash, first_name, last_name, role, location_id, is_active)
VALUES
  (gen_random_uuid(), 'bassoniaadmin@fightclub.co.za', '', 'Bassonia', 'Admin', 'branch_admin', '53804e34-e0a9-4e54-ba55-fb5d8b1f75a0', true),
  (gen_random_uuid(), 'bellairsadmin@fightclub.co.za', '', 'Bellairs', 'Admin', 'branch_admin', '10d7299c-48eb-4bb3-b257-7c9cad875946', true),
  (gen_random_uuid(), 'boskruinadmin@fightclub.co.za', '', 'Boskruin', 'Admin', 'branch_admin', 'e170f3b8-ecc4-4a47-88d6-1a2576e10a2d', true),
  (gen_random_uuid(), 'boxburgadmin@fightclub.co.za', '', 'Boxburg', 'Admin', 'branch_admin', '36b87a3b-6767-48a2-b623-20a220588117', true),
  (gen_random_uuid(), 'bryanst onadmin@fightclub.co.za', '', 'Bryanston', 'Admin', 'branch_admin', '92d96a9b-93ff-4ad2-a32f-4eff5751e331', true),
  (gen_random_uuid(), 'centurionadmin@fightclub.co.za', '', 'Centurion', 'Admin', 'branch_admin', '9826ae10-bea6-431d-acd1-6426c50b89fa', true),
  (gen_random_uuid(), 'clearwateradmin@fightclub.co.za', '', 'Clearwater', 'Admin', 'branch_admin', '8d724bd2-9a5d-468b-9952-65c16155b031', true),
  (gen_random_uuid(), 'dainfernadmin@fightclub.co.za', '', 'Dainfern', 'Admin', 'branch_admin', '9504499c-34a5-42b2-8dc7-11a00927c1d0', true),
  (gen_random_uuid(), 'kyalamiadmin@fightclub.co.za', '', 'Kyalami', 'Admin', 'branch_admin', 'c48ac82f-77f2-4737-9aa2-3748a8c3c48a', true),
  (gen_random_uuid(), 'menlynadmin@fightclub.co.za', '', 'Menlyn', 'Admin', 'branch_admin', '96f5d8d8-1bac-41fc-a870-bd2bcaff3250', true),
  (gen_random_uuid(), 'midrandandmin@fightclub.co.za', '', 'Midrand', 'Admin', 'branch_admin', '4b710a9e-1c37-4098-afd5-2face4b00e09', true),
  (gen_random_uuid(), 'morningsideadmin@fightclub.co.za', '', 'Morningside', 'Admin', 'branch_admin', '60d81a5a-86c1-4903-80bf-f15ff1878747', true),
  (gen_random_uuid(), 'umhlangaadmin@fightclub.co.za', '', 'Umhlanga', 'Admin', 'branch_admin', 'ebb56675-4dc9-418f-8edf-e8d9afd13457', true),
  (gen_random_uuid(), 'victoryparkadmin@fightclub.co.za', '', 'Victory Park', 'Admin', 'branch_admin', '423d3554-d984-4307-8ea7-314dc6cab1cf', true)
ON CONFLICT (email) DO NOTHING;
;