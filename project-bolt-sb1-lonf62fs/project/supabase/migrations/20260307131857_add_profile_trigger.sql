/*
  # Add automatic profile creation trigger

  1. Changes
    - Creates a trigger function that automatically creates a profile when a user signs up
    - Adds a trigger on auth.users INSERT to call this function
    
  2. Security
    - Function runs with SECURITY DEFINER to bypass RLS
    - Only creates profile if one doesn't exist
    - Uses user metadata for name if available
*/

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', ''),
    NEW.email
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();