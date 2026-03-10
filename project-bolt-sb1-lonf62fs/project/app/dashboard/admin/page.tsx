'use client';

import { useEffect, useState } from 'react';
import { supabase, Job } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Trash2, Plus } from 'lucide-react';

export default function AdminPage() {
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    company_name: '',
    job_title: '',
    location: '',
    description: '',
    required_skills: '',
    apply_url: '',
  });

  useEffect(() => {
    async function checkAdminAndFetchJobs() {
      if (!user) return;

      const { data: adminData } = await supabase
        .from('admin_users')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!adminData) {
        setLoading(false);
        return;
      }

      setIsAdmin(true);

      const { data } = await supabase
        .from('jobs')
        .select('*')
        .order('created_at', { ascending: false });

      setJobs(data || []);
      setLoading(false);
    }

    checkAdminAndFetchJobs();
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setSaving(true);
    setMessage('');

    const requiredSkills = formData.required_skills
      .split(',')
      .map((skill) => skill.trim())
      .filter((skill) => skill);

    const { error } = await supabase.from('jobs').insert({
      company_name: formData.company_name,
      job_title: formData.job_title,
      location: formData.location,
      description: formData.description,
      required_skills: requiredSkills,
      apply_url: formData.apply_url,
      created_by: user.id,
    });

    if (error) {
      setMessage('Error creating job listing');
    } else {
      setMessage('Job listing created successfully!');
      setFormData({
        company_name: '',
        job_title: '',
        location: '',
        description: '',
        required_skills: '',
        apply_url: '',
      });
      setShowForm(false);

      const { data } = await supabase
        .from('jobs')
        .select('*')
        .order('created_at', { ascending: false });
      setJobs(data || []);
      setTimeout(() => setMessage(''), 3000);
    }

    setSaving(false);
  };

  const handleDelete = async (jobId: string) => {
    setDeleting(jobId);
    setMessage('');

    const { error } = await supabase.from('jobs').delete().eq('id', jobId);

    if (error) {
      setMessage('Error deleting job listing');
    } else {
      setJobs(jobs.filter((job) => job.id !== jobId));
      setMessage('Job listing deleted successfully!');
      setTimeout(() => setMessage(''), 3000);
    }

    setDeleting(null);
  };

  if (loading) {
    return <div className="h-screen flex items-center justify-center">Loading...</div>;
  }

  if (!isAdmin) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Admin Panel</h1>
          <p className="text-slate-600 mt-2">Manage job listings</p>
        </div>
        <Alert>
          <AlertDescription className="text-red-800">
            You don't have admin access. Contact support to request admin privileges.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Admin Panel</h1>
          <p className="text-slate-600 mt-2">Manage job listings</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} className="gap-2">
          <Plus className="w-4 h-4" />
          {showForm ? 'Cancel' : 'Add Job Listing'}
        </Button>
      </div>

      {message && (
        <Alert className={message.includes('Error') ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'}>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>Create New Job Listing</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Company Name</Label>
                  <Input
                    value={formData.company_name}
                    onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Job Title</Label>
                  <Input
                    value={formData.job_title}
                    onChange={(e) => setFormData({ ...formData, job_title: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Location</Label>
                  <Input
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Application URL</Label>
                  <Input
                    value={formData.apply_url}
                    onChange={(e) => setFormData({ ...formData, apply_url: e.target.value })}
                    required
                    placeholder="https://..."
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Job Description</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={5}
                />
              </div>

              <div className="space-y-2">
                <Label>Required Skills (comma-separated)</Label>
                <Input
                  value={formData.required_skills}
                  onChange={(e) => setFormData({ ...formData, required_skills: e.target.value })}
                  placeholder="React, Node.js, Python"
                />
              </div>

              <Button type="submit" disabled={saving} className="w-full">
                {saving ? 'Creating...' : 'Create Job Listing'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {jobs.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-slate-500">No job listings yet. Create one to get started!</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {jobs.map((job) => (
            <Card key={job.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">{job.job_title}</h3>
                    <p className="text-slate-600 font-medium">{job.company_name}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(job.id)}
                    disabled={deleting === job.id}
                  >
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                </div>

                <p className="text-slate-600 text-sm mb-4">{job.location}</p>

                {job.description && (
                  <p className="text-slate-600 text-sm mb-4 line-clamp-2">{job.description}</p>
                )}

                {job.required_skills.length > 0 && (
                  <div className="mb-4">
                    <p className="text-sm font-semibold text-slate-700 mb-2">Required Skills:</p>
                    <div className="flex flex-wrap gap-2">
                      {job.required_skills.map((skill) => (
                        <Badge key={skill} variant="secondary">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                <a
                  href={job.apply_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-blue-600 hover:underline"
                >
                  {job.apply_url}
                </a>

                <p className="text-xs text-slate-500 mt-4">
                  Created on {new Date(job.created_at).toLocaleDateString()}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
