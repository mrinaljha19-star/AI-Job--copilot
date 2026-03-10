'use client';

import { useEffect, useState } from 'react';
import { supabase, Application, Job } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { CircleCheck as CheckCircle2, Trash2, Briefcase } from 'lucide-react';

interface ApplicationWithJob extends Application {
  jobs?: Job;
}

const statusColors: Record<string, string> = {
  Applied: 'bg-blue-100 text-blue-800',
  Viewed: 'bg-purple-100 text-purple-800',
  Interview: 'bg-yellow-100 text-yellow-800',
  Offer: 'bg-green-100 text-green-800',
  Rejected: 'bg-red-100 text-red-800',
};

export default function ApplicationsPage() {
  const { user } = useAuth();
  const [applications, setApplications] = useState<ApplicationWithJob[]>([]);
  const [jobs, setJobs] = useState<Map<string, Job>>(new Map());
  const [loading, setLoading] = useState(true);
  const [updatingApp, setUpdatingApp] = useState<string | null>(null);
  const [deletingApp, setDeletingApp] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      if (!user) return;

      const [appsRes, jobsRes] = await Promise.all([
        supabase
          .from('applications')
          .select('*')
          .eq('user_id', user.id)
          .order('applied_at', { ascending: false }),
        supabase.from('jobs').select('*'),
      ]);

      setApplications(appsRes.data || []);

      const jobsMap = new Map();
      jobsRes.data?.forEach((job) => {
        jobsMap.set(job.id, job);
      });
      setJobs(jobsMap);
      setLoading(false);
    }

    fetchData();
  }, [user]);

  const handleStatusChange = async (appId: string, newStatus: string) => {
    setUpdatingApp(appId);

    const { error } = await supabase
      .from('applications')
      .update({
        status: newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('id', appId);

    if (!error) {
      setApplications(
        applications.map((app) =>
          app.id === appId ? { ...app, status: newStatus as any } : app
        )
      );
    }
    setUpdatingApp(null);
  };

  const handleDelete = async (appId: string) => {
    setDeletingApp(appId);

    const { error } = await supabase.from('applications').delete().eq('id', appId);

    if (!error) {
      setApplications(applications.filter((app) => app.id !== appId));
    }
    setDeletingApp(null);
  };

  const stats = {
    total: applications.length,
    applied: applications.filter((a) => a.status === 'Applied').length,
    interviews: applications.filter((a) => a.status === 'Interview').length,
    offers: applications.filter((a) => a.status === 'Offer').length,
  };

  if (loading) {
    return <div className="h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Application Tracker</h1>
        <p className="text-slate-600 mt-2">Track the status of all your job applications</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Applications', value: stats.total, color: 'bg-slate-100' },
          { label: 'Applied', value: stats.applied, color: 'bg-blue-100' },
          { label: 'Interviews', value: stats.interviews, color: 'bg-yellow-100' },
          { label: 'Offers', value: stats.offers, color: 'bg-green-100' },
        ].map((stat) => (
          <Card key={stat.label} className={stat.color}>
            <CardContent className="pt-6">
              <p className="text-sm text-slate-600">{stat.label}</p>
              <p className="text-3xl font-bold text-slate-900">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {applications.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Briefcase className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500">No applications yet. Start applying to jobs to track them here.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const job = jobs.get(app.job_id);
            return (
              <Card key={app.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold text-slate-900">
                        {job?.job_title || 'Unknown Job'}
                      </h3>
                      <p className="text-sm text-slate-600">
                        {job?.company_name || 'Unknown Company'} • {job?.location || 'Unknown Location'}
                      </p>
                      <p className="text-xs text-slate-500 mt-2">
                        Applied on {new Date(app.applied_at).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <Select
                        value={app.status}
                        onValueChange={(value) => handleStatusChange(app.id, value)}
                        disabled={updatingApp === app.id}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Applied">Applied</SelectItem>
                          <SelectItem value="Viewed">Viewed</SelectItem>
                          <SelectItem value="Interview">Interview</SelectItem>
                          <SelectItem value="Offer">Offer</SelectItem>
                          <SelectItem value="Rejected">Rejected</SelectItem>
                        </SelectContent>
                      </Select>

                      <Badge className={statusColors[app.status]}>
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        {app.status}
                      </Badge>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(app.id)}
                        disabled={deletingApp === app.id}
                      >
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
