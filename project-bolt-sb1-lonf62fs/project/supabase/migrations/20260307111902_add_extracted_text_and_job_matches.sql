/*
  # Add Missing Schema Components

  ## Changes
  
  ### 1. Update resumes table
  - Add `extracted_text` column to store parsed resume content
  
  ### 2. Rename jobs table columns
  - Rename `company_name` to `company`
  - Rename `job_title` to `title`
  - Rename `required_skills` to `required_keywords`
  
  ### 3. Create job_matches table
  - `id` (uuid, primary key)
  - `user_id` (uuid) - References profiles.id
  - `job_id` (uuid) - References jobs.id
  - `match_score` (integer) - Score 0-100
  - `created_at` (timestamptz) - When match was calculated
  
  ## Security
  - Enable RLS on job_matches table
  - Users can view their own matches
  - Users can insert/update their own matches
*/

-- Add extracted_text column to resumes
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'resumes' AND column_name = 'extracted_text'
  ) THEN
    ALTER TABLE resumes ADD COLUMN extracted_text text DEFAULT '';
  END IF;
END $$;

-- Rename jobs table columns
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'jobs' AND column_name = 'company_name'
  ) THEN
    ALTER TABLE jobs RENAME COLUMN company_name TO company;
  END IF;
  
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'jobs' AND column_name = 'job_title'
  ) THEN
    ALTER TABLE jobs RENAME COLUMN job_title TO title;
  END IF;
  
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'jobs' AND column_name = 'required_skills'
  ) THEN
    ALTER TABLE jobs RENAME COLUMN required_skills TO required_keywords;
  END IF;
END $$;

-- Create job_matches table
CREATE TABLE IF NOT EXISTS job_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  job_id uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  match_score integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, job_id)
);

-- Enable RLS on job_matches
ALTER TABLE job_matches ENABLE ROW LEVEL SECURITY;

-- Job matches policies
CREATE POLICY "Users can view own job matches"
  ON job_matches FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own job matches"
  ON job_matches FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own job matches"
  ON job_matches FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own job matches"
  ON job_matches FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_job_matches_user_id ON job_matches(user_id);
CREATE INDEX IF NOT EXISTS idx_job_matches_job_id ON job_matches(job_id);
CREATE INDEX IF NOT EXISTS idx_job_matches_score ON job_matches(match_score DESC);