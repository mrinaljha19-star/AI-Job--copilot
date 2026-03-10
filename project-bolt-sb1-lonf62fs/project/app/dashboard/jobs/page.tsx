'use client';

import { useEffect, useState } from 'react';
import { supabase, Job, Application, Resume, Profile } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Briefcase, MapPin, ExternalLink, CircleCheck as CheckCircle2, Target, TrendingUp } from 'lucide-react';
import { calculateJobMatch, JobMatch, getMatchScoreColor, getMatchScoreBgColor, getMatchScoreLabel } from '@/lib/job-matcher';

export default function JobsPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [jobMatches, setJobMatches] = useState<JobMatch[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterLocation, setFilterLocation] = useState('');
  const [applying, setApplying] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [sortBy, setSortBy] = useState<'match' | 'recent'>('match');

  useEffect(() => {
    async function fetchData() {
      if (!user) return;

      const [jobsRes, appsRes, profileRes, resumesRes] = await Promise.all([
        supabase.from('jobs').select('*').order('created_at', { ascending: false }),
        supabase.from('applications').select('*').eq('user_id', user.id),
        supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
        supabase.from('resumes').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1),
      ]);

      const fetchedJobs = jobsRes.data || [];
      setJobs(fetchedJobs);
      setApplications(appsRes.data || []);

      const userSkills = profileRes.data?.skills || [];
      const latestResume = resumesRes.data?.[0];
      const resumeKeywords = latestResume?.matched_keywords || [];

      const matches = fetchedJobs.map(job =>
        calculateJobMatch(job, userSkills, resumeKeywords)
      );

      setJobMatches(matches);
      setLoading(false);
    }

    fetchData();
  }, [user]);

  const handleApply = async (jobId: string) => {
    if (!user) return;
    setApplying(jobId);
    setMessage('');

    const existingApp = applications.find((app) => app.job_id === jobId);

    if (existingApp) {
      setMessage('You have already applied to this job');
      setApplying(null);
      return;
    }

    const { error } = await supabase.from('applications').insert({
      user_id: user.id,
      job_id: jobId,
      status: 'Applied',
    });

    if (error) {
      setMessage('Error applying to job');
    } else {
      setMessage('Application submitted successfully!');
      const { data } = await supabase
        .from('applications')
        .select('*')
        .eq('user_id', user.id);
      setApplications(data || []);
      setTimeout(() => setMessage(''), 3000);
    }
    setApplying(null);
  };

  const filteredJobs = jobMatches.filter((job) => {
    const matchesSearch =
      job.job_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.company_name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesLocation = !filterLocation || job.location.includes(filterLocation);
    return matchesSearch && matchesLocation;
  });

  const sortedJobs = [...filteredJobs].sort((a, b) => {
    if (sortBy === 'match') {
      return b.matchScore - a.matchScore;
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  const hasApplied = (jobId: string) => applications.some((app) => app.job_id === jobId);

  if (loading) {
    return <div className="h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Job Matches</h1>
        <p className="text-slate-600 mt-2">Find and apply to positions that match your profile</p>
      </div>

      {message && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <p className="text-green-800">{message}</p>
        </div>
      )}

      <div className="grid md:grid-cols-4 gap-4">
        <Input
          placeholder="Search by job title or company..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <Input
          placeholder="Filter by location..."
          value={filterLocation}
          onChange={(e) => setFilterLocation(e.target.value)}
        />
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'match' | 'recent')}
          className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <option value="match">Best Match</option>
          <option value="recent">Most Recent</option>
        </select>
        <div className="text-sm text-slate-600 flex items-center">
          {sortedJobs.length} position(s) found
        </div>
      </div>

{sortedJobs.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Briefcase className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500">No jobs found matching your criteria. Try adjusting your search.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {sortedJobs.map((job) => {
            const applied = hasApplied(job.id);
            return (
              <Card
                key={job.id}
                className="hover:shadow-lg transition-shadow overflow-hidden relative"
              >
                <div className={`absolute top-0 left-0 w-1.5 h-full ${getMatchScoreBgColor(job.matchScore)}`} />
                <CardContent className="p-6 pl-8">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-start gap-3 mb-2">
                        <div>
                          <h3 className="text-xl font-bold text-slate-900">{job.job_title}</h3>
                          <p className="text-slate-600 font-medium">{job.company_name}</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <div className="text-right">
                        <div className={`text-3xl font-bold ${getMatchScoreColor(job.matchScore)}`}>
                          {job.matchScore}%
                        </div>
                        <Badge className={`${getMatchScoreBgColor(job.matchScore)} text-white text-xs`}>
                          {getMatchScoreLabel(job.matchScore)}
                        </Badge>
                      </div>
                      {applied && (
                        <Badge className="gap-1 bg-green-100 text-green-800">
                          <CheckCircle2 className="w-3 h-3" />
                          Applied
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-slate-600 mb-4">
                    <MapPin className="w-4 h-4" />
                    <span>{job.location}</span>
                  </div>

                  {job.description && (
                    <p className="text-slate-600 text-sm mb-4 line-clamp-2">
                      {job.description}
                    </p>
                  )}

                  <div className="grid md:grid-cols-2 gap-4 mb-4">
                    {job.matchedSkills.length > 0 && (
                      <div>
                        <p className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4 text-green-600" />
                          Your Skills ({job.matchedSkills.length})
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {job.matchedSkills.slice(0, 5).map((skill) => (
                            <Badge key={skill} className="bg-green-100 text-green-800">
                              {skill}
                            </Badge>
                          ))}
                          {job.matchedSkills.length > 5 && (
                            <Badge variant="outline" className="text-slate-600">
                              +{job.matchedSkills.length - 5} more
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}

                    {job.missingSkills.length > 0 && (
                      <div>
                        <p className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-1">
                          <Target className="w-4 h-4 text-orange-600" />
                          Skills to Learn ({job.missingSkills.length})
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {job.missingSkills.slice(0, 5).map((skill) => (
                            <Badge key={skill} variant="outline" className="border-orange-300 text-orange-700">
                              {skill}
                            </Badge>
                          ))}
                          {job.missingSkills.length > 5 && (
                            <Badge variant="outline" className="text-slate-600">
                              +{job.missingSkills.length - 5} more
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2 pt-4 border-t">
                    {!applied && (
                      <Button
                        onClick={() => handleApply(job.id)}
                        disabled={applying === job.id}
                        size="sm"
                      >
                        {applying === job.id ? 'Applying...' : 'Apply Now'}
                      </Button>
                    )}
                    <a
                      href={job.apply_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Button variant="outline" size="sm" className="gap-2">
                        <ExternalLink className="w-4 h-4" />
                        View Full Job
                      </Button>
                    </a>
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
