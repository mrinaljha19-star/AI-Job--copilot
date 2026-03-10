/*
  # AI Job Copilot - Initial Schema

  ## Tables Created
  
  ### 1. profiles
  - `id` (uuid, primary key) - References auth.users
  - `name` (text) - User's full name
  - `email` (text) - User's email
  - `linkedin_url` (text) - LinkedIn profile URL
  - `skills` (text array) - List of skills
  - `years_experience` (integer) - Years of experience
  - `preferred_roles` (text array) - Preferred job roles
  - `preferred_locations` (text array) - Preferred work locations
  - `created_at` (timestamptz) - Profile creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ### 2. resumes
  - `id` (uuid, primary key)
  - `user_id` (uuid) - References profiles.id
  - `file_url` (text) - URL to resume PDF
  - `file_name` (text) - Original filename
  - `ats_score` (integer) - ATS score (0-100)
  - `matched_keywords` (text array) - Keywords found in resume
  - `missing_keywords` (text array) - Keywords missing from resume
  - `analyzed_at` (timestamptz) - Analysis timestamp
  - `created_at` (timestamptz) - Upload timestamp

  ### 3. jobs
  - `id` (uuid, primary key)
  - `company_name` (text) - Company name
  - `job_title` (text) - Job title
  - `location` (text) - Job location
  - `description` (text) - Job description
  - `required_skills` (text array) - Required skills
  - `apply_url` (text) - Application URL
  - `created_at` (timestamptz) - Creation timestamp
  - `created_by` (uuid) - Admin who created the job

  ### 4. applications
  - `id` (uuid, primary key)
  - `user_id` (uuid) - References profiles.id
  - `job_id` (uuid) - References jobs.id
  - `status` (text) - Application status (Applied, Viewed, Rejected, Interview, Offer)
  - `applied_at` (timestamptz) - Application date
  - `updated_at` (timestamptz) - Last status update

  ### 5. admin_users
  - `user_id` (uuid, primary key) - References auth.users
  - `created_at` (timestamptz) - When admin access was granted

  ## Security
  - Enable RLS on all tables
  - Users can read/write their own profile data
  - Users can read all jobs
  - Users can manage their own applications
  - Only admins can create/edit jobs
  - Admins can view all data
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  email text NOT NULL,
  linkedin_url text DEFAULT '',
  skills text[] DEFAULT '{}',
  years_experience integer DEFAULT 0,
  preferred_roles text[] DEFAULT '{}',
  preferred_locations text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create resumes table
CREATE TABLE IF NOT EXISTS resumes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  file_url text NOT NULL,
  file_name text NOT NULL,
  ats_score integer DEFAULT 0,
  matched_keywords text[] DEFAULT '{}',
  missing_keywords text[] DEFAULT '{}',
  analyzed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Create jobs table
CREATE TABLE IF NOT EXISTS jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name text NOT NULL,
  job_title text NOT NULL,
  location text NOT NULL,
  description text DEFAULT '',
  required_skills text[] DEFAULT '{}',
  apply_url text NOT NULL,
  created_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Create applications table
CREATE TABLE IF NOT EXISTS applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  job_id uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'Applied',
  applied_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, job_id)
);

-- Create admin_users table
CREATE TABLE IF NOT EXISTS admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Resumes policies
CREATE POLICY "Users can view own resumes"
  ON resumes FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own resumes"
  ON resumes FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own resumes"
  ON resumes FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own resumes"
  ON resumes FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Jobs policies
CREATE POLICY "Anyone can view jobs"
  ON jobs FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert jobs"
  ON jobs FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can update jobs"
  ON jobs FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can delete jobs"
  ON jobs FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = auth.uid()
    )
  );

-- Applications policies
CREATE POLICY "Users can view own applications"
  ON applications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own applications"
  ON applications FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own applications"
  ON applications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own applications"
  ON applications FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Admin users policies
CREATE POLICY "Admins can view admin list"
  ON admin_users FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = auth.uid()
    )
  );

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_resumes_user_id ON resumes(user_id);
CREATE INDEX IF NOT EXISTS idx_applications_user_id ON applications(user_id);
CREATE INDEX IF NOT EXISTS idx_applications_job_id ON applications(job_id);
CREATE INDEX IF NOT EXISTS idx_jobs_created_at ON jobs(created_at DESC);