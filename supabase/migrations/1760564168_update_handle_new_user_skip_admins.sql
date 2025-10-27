-- Migration: update_handle_new_user_skip_admins
-- Created at: 1760564168


-- Update handle_new_user function to skip member creation for admin users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Skip member creation if user metadata indicates this is an admin
  IF (NEW.raw_user_meta_data->>'role' IN ('branch_admin', 'super_admin', 'admin')) THEN
    RETURN NEW;
  END IF;

  -- Create member record for regular users
  INSERT INTO public.members (id, email, qr_access_code)
  VALUES (
    NEW.id,
    NEW.email,
    'FC-' || UPPER(SUBSTRING(MD5(RANDOM()::TEXT || NEW.id::TEXT) FROM 1 FOR 8))
  );
  
  RETURN NEW;
END;
$$;
;