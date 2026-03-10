import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,
    storageKey: 'sb-auth-token',
    flowType: 'pkce',
  },
  global: {
    headers: {
      'X-Client-Info': 'supabase-js-web',
    },
  },
});

export type Profile = {
  id: string;
  name: string;
  email: string;
  linkedin_url: string;
  skills: string[];
  years_experience: number;
  preferred_roles: string[];
  preferred_locations: string[];
  created_at: string;
  updated_at: string;
};

export type Resume = {
  id: string;
  user_id: string;
  file_url: string;
  file_name: string;
  ats_score: number;
  matched_keywords: string[];
  missing_keywords: string[];
  extracted_text: string | null;
  analyzed_at: string | null;
  created_at: string;
};

export type Job = {
  id: string;
  company_name: string;
  job_title: string;
  location: string;
  description: string;
  required_skills: string[];
  apply_url: string;
  created_at: string;
  created_by: string | null;
};

export type Application = {
  id: string;
  user_id: string;
  job_id: string;
  status: 'Applied' | 'Viewed' | 'Rejected' | 'Interview' | 'Offer';
  applied_at: string;
  updated_at: string;
};
