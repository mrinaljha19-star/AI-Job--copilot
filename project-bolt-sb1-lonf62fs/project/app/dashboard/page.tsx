'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, Briefcase, ListChecks, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    resumeCount: 0,
    jobMatches: 0,
    applications: 0,
    atsScore: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      if (!user) return;

      const [resumesRes, jobsRes, appsRes] = await Promise.all([
        supabase.from('resumes').select('*', { count: 'exact' }).eq('user_id', user.id),
        supabase.from('jobs').select('*', { count: 'exact' }),
        supabase.from('applications').select('*', { count: 'exact' }).eq('user_id', user.id),
      ]);

      const latestResume = resumesRes.data?.[0];

      setStats({
        resumeCount: resumesRes.count || 0,
        jobMatches: jobsRes.count || 0,
        applications: appsRes.count || 0,
        atsScore: latestResume?.ats_score || 0,
      });
      setLoading(false);
    }

    fetchStats();
  }, [user]);

  const statCards = [
    {
      title: 'ATS Score',
      value: stats.atsScore > 0 ? `${stats.atsScore}/100` : 'N/A',
      icon: TrendingUp,
      description: 'Latest resume score',
      color: 'bg-blue-500',
    },
    {
      title: 'Resume Uploads',
      value: stats.resumeCount,
      icon: FileText,
      description: 'Total resumes analyzed',
      color: 'bg-green-500',
    },
    {
      title: 'Job Matches',
      value: stats.jobMatches,
      icon: Briefcase,
      description: 'Available positions',
      color: 'bg-orange-500',
    },
    {
      title: 'Applications',
      value: stats.applications,
      icon: ListChecks,
      description: 'Jobs applied to',
      color: 'bg-slate-700',
    },
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-slate-200 rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-slate-200 rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-600 mt-2">Welcome back! Here's an overview of your job search.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat) => (
          <Card key={stat.title} className="relative overflow-hidden">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-slate-600">
                  {stat.title}
                </CardTitle>
                <div className={`p-2 rounded-lg ${stat.color}`}>
                  <stat.icon className="w-4 h-4 text-white" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{stat.value}</div>
              <p className="text-sm text-slate-500 mt-1">{stat.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link href="/dashboard/resume">
              <Button className="w-full justify-start" variant="outline">
                <FileText className="w-4 h-4 mr-2" />
                Upload & Analyze Resume
              </Button>
            </Link>
            <Link href="/dashboard/jobs">
              <Button className="w-full justify-start" variant="outline">
                <Briefcase className="w-4 h-4 mr-2" />
                Browse Job Matches
              </Button>
            </Link>
            <Link href="/dashboard/applications">
              <Button className="w-full justify-start" variant="outline">
                <ListChecks className="w-4 h-4 mr-2" />
                Track Applications
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Getting Started</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-3 text-sm text-slate-600">
              <li className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs">
                  1
                </span>
                <span>Complete your profile with skills and preferences</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs">
                  2
                </span>
                <span>Upload your resume for ATS analysis</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs">
                  3
                </span>
                <span>Browse job matches and start applying</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs">
                  4
                </span>
                <span>Track your applications and follow up</span>
              </li>
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
