'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Briefcase, FileText, ChartBar as BarChart3, CircleCheck as CheckCircle2, ArrowRight } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      router.push('/dashboard');
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-slate-900 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (user) {
    return null;
  }
  const features = [
    {
      icon: FileText,
      title: 'ATS Resume Analyzer',
      description: 'Get instant feedback on your resume with our ATS scoring system. Know exactly what recruiters see.',
    },
    {
      icon: Briefcase,
      title: 'Smart Job Matching',
      description: 'Find jobs that match your skills and preferences. We calculate compatibility scores for every position.',
    },
    {
      icon: BarChart3,
      title: 'Application Tracker',
      description: 'Keep track of all your applications in one place. Never lose sight of your job search progress.',
    },
  ];

  const benefits = [
    'Optimize your resume for ATS systems',
    'Discover relevant job opportunities',
    'Track application status in real-time',
    'Get keyword recommendations',
    'Increase interview callbacks',
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-slate-50">
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-slate-900">
              <Briefcase className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl">AI Job Copilot</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/auth/login">
              <Button variant="ghost">Sign In</Button>
            </Link>
            <Link href="/auth/signup">
              <Button>Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      <section className="max-w-7xl mx-auto px-6 py-20 md:py-32">
        <div className="text-center space-y-6 max-w-3xl mx-auto">
          <h1 className="text-5xl md:text-6xl font-bold text-slate-900 leading-tight">
            Land Your Dream Job with{' '}
            <span className="bg-gradient-to-r from-slate-900 to-slate-600 bg-clip-text text-transparent">
              AI-Powered
            </span>{' '}
            Assistance
          </h1>
          <p className="text-xl text-slate-600 leading-relaxed">
            Optimize your resume for ATS systems, find perfectly matched job opportunities,
            and track your applications all in one intelligent platform.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
            <Link href="/auth/signup">
              <Button size="lg" className="text-lg px-8">
                Start Free Trial
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
            <Link href="/auth/login">
              <Button size="lg" variant="outline" className="text-lg px-8">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-slate-900 mb-4">Powerful Features</h2>
          <p className="text-lg text-slate-600">Everything you need to succeed in your job search</p>
        </div>
        <div className="grid md:grid-cols-3 gap-8">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="bg-white p-8 rounded-xl border border-slate-200 hover:shadow-lg transition-shadow"
            >
              <div className="p-3 rounded-lg bg-slate-900 w-fit mb-4">
                <feature.icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">{feature.title}</h3>
              <p className="text-slate-600 leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className="bg-slate-900 rounded-2xl p-12 md:p-16 text-center text-white">
          <h2 className="text-4xl font-bold mb-6">Why Choose AI Job Copilot?</h2>
          <p className="text-xl text-slate-300 mb-8 max-w-2xl mx-auto">
            Join thousands of job seekers who have improved their application success rate
          </p>
          <div className="grid md:grid-cols-2 gap-4 max-w-2xl mx-auto text-left">
            {benefits.map((benefit) => (
              <div key={benefit} className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-green-400 flex-shrink-0 mt-0.5" />
                <span className="text-slate-100">{benefit}</span>
              </div>
            ))}
          </div>
          <Link href="/auth/signup" className="inline-block mt-8">
            <Button size="lg" variant="secondary" className="text-lg px-8">
              Get Started Now
            </Button>
          </Link>
        </div>
      </section>

      <footer className="border-t bg-white mt-20">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Briefcase className="w-5 h-5" />
              <span className="font-bold">AI Job Copilot</span>
            </div>
            <p className="text-sm text-slate-600">
              2024 AI Job Copilot. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
