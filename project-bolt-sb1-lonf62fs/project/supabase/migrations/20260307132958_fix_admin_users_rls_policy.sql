/*
  # Fix admin_users RLS policy infinite recursion

  1. Changes
    - Drop the existing policy that causes infinite recursion
    - Create a new policy that allows users to check if they are an admin
    - The policy directly checks if the user_id matches auth.uid() without subqueries
    
  2. Security
    - Users can only see their own admin record
    - Prevents infinite recursion by not querying admin_users within the policy
*/

DROP POLICY IF EXISTS "Admins can view admin list" ON admin_users;

CREATE POLICY "Users can view own admin status"
  ON admin_users FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());