'use client';

import { useEffect, useState } from 'react';
import { supabase, Resume } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-context';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Upload, FileText, CircleCheck as CheckCircle2, CircleAlert as AlertCircle, TrendingUp, Target } from 'lucide-react';

export default function ResumePage() {
  const { user } = useAuth();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedResume, setSelectedResume] = useState<Resume | null>(null);

  useEffect(() => {
    async function fetchResumes() {
      if (!user) return;

      const { data } = await supabase
        .from('resumes')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      setResumes(data || []);
      setLoading(false);
    }

    fetchResumes();
  }, [user]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === 'application/pdf') {
      setSelectedFile(file);
      setMessage('');
    } else {
      setMessage('Please select a PDF file');
    }
  };

  const handleUpload = async () => {
    if (!user || !selectedFile) return;
    setUploading(true);
    setMessage('');

    try {
      const fileName = `${user.id}-${Date.now()}.pdf`;

      const { error: uploadError } = await supabase.storage
        .from('resumes')
        .upload(fileName, selectedFile);

      if (uploadError) {
        setMessage('Error uploading resume');
        setUploading(false);
        return;
      }

      const { data: urlData } = supabase.storage.from('resumes').getPublicUrl(fileName);

      const { data: resumeData, error: dbError } = await supabase
        .from('resumes')
        .insert({
          user_id: user.id,
          file_url: urlData.publicUrl,
          file_name: selectedFile.name,
        })
        .select()
        .single();

      if (dbError || !resumeData) {
        setMessage('Error saving resume');
        setUploading(false);
        return;
      }

      const apiUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/extract-pdf-text`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fileUrl: urlData.publicUrl,
          resumeId: resumeData.id,
        }),
      });

      if (!response.ok) {
        setMessage('Error analyzing resume');
        setUploading(false);
        return;
      }

      setMessage('Resume uploaded and analyzed successfully!');
      setSelectedFile(null);
      const input = document.getElementById('file-input') as HTMLInputElement;
      if (input) input.value = '';

      const { data } = await supabase
        .from('resumes')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      setResumes(data || []);
    } catch (error) {
      setMessage('Error processing resume');
    } finally {
      setUploading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-orange-600';
    return 'text-red-600';
  };

  const getScoreBgColor = (score: number) => {
    if (score >= 80) return 'bg-green-500';
    if (score >= 60) return 'bg-orange-500';
    return 'bg-red-500';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 80) return 'Excellent';
    if (score >= 70) return 'Good';
    if (score >= 60) return 'Fair';
    return 'Needs Improvement';
  };

  if (loading) {
    return <div className="h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Resume Analyzer</h1>
        <p className="text-slate-600 mt-2">Upload your resume for ATS analysis and optimization tips</p>
      </div>

      {message && (
        <Alert className={message.includes('Error') ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'}>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Upload Resume</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center hover:border-slate-400 transition-colors">
            <Upload className="w-12 h-12 text-slate-400 mx-auto mb-4" />
            <p className="text-sm text-slate-600 mb-4">Drag and drop your PDF resume here, or click to select</p>
            <input
              id="file-input"
              type="file"
              accept=".pdf"
              onChange={handleFileSelect}
              className="hidden"
            />
            <label htmlFor="file-input">
              <Button variant="outline" asChild>
                <span>Select PDF File</span>
              </Button>
            </label>
            {selectedFile && (
              <p className="text-sm text-slate-600 mt-4">
                Selected: <span className="font-medium">{selectedFile.name}</span>
              </p>
            )}
          </div>
          <Button
            onClick={handleUpload}
            disabled={!selectedFile || uploading}
            className="w-full"
            size="lg"
          >
            {uploading ? 'Analyzing...' : 'Analyze Resume'}
          </Button>
        </CardContent>
      </Card>

      {resumes.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>Your Resumes</CardTitle>
              <CardDescription>Click to view detailed analysis</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {resumes.map((resume) => (
                <button
                  key={resume.id}
                  onClick={() => setSelectedResume(resume)}
                  className={`w-full text-left border rounded-lg p-4 transition-all hover:border-slate-400 ${
                    selectedResume?.id === resume.id ? 'border-slate-900 bg-slate-50' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-white border border-slate-200">
                      <FileText className="w-5 h-5 text-slate-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-900 truncate text-sm">{resume.file_name}</p>
                      <p className="text-xs text-slate-500 mt-1">
                        {new Date(resume.created_at).toLocaleDateString()}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className={`text-lg font-bold ${getScoreColor(resume.ats_score)}`}>
                          {resume.ats_score}
                        </span>
                        <span className="text-xs text-slate-500">/ 100</span>
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </CardContent>
          </Card>

          {selectedResume ? (
            <Card className="lg:col-span-2">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle>{selectedResume.file_name}</CardTitle>
                    <CardDescription>Detailed ATS Analysis</CardDescription>
                  </div>
                  <a
                    href={selectedResume.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button variant="outline" size="sm">
                      View PDF
                    </Button>
                  </a>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl p-6 border border-slate-200">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-sm font-medium text-slate-600">ATS Score</p>
                      <p className={`text-4xl font-bold ${getScoreColor(selectedResume.ats_score)}`}>
                        {selectedResume.ats_score}
                      </p>
                    </div>
                    <div className="text-right">
                      <Badge className={`${getScoreBgColor(selectedResume.ats_score)} text-white`}>
                        {getScoreLabel(selectedResume.ats_score)}
                      </Badge>
                    </div>
                  </div>
                  <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${getScoreBgColor(selectedResume.ats_score)}`}
                      style={{ width: `${selectedResume.ats_score}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-600 mt-3">
                    {selectedResume.ats_score >= 80
                      ? 'Your resume is well-optimized for ATS systems!'
                      : selectedResume.ats_score >= 60
                      ? 'Your resume is decent but could be improved.'
                      : 'Consider adding more relevant keywords to improve your score.'}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Card>
                    <CardContent className="pt-6">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="p-2 rounded-lg bg-green-100">
                          <CheckCircle2 className="w-5 h-5 text-green-600" />
                        </div>
                        <div>
                          <p className="text-2xl font-bold text-slate-900">{selectedResume.matched_keywords.length}</p>
                          <p className="text-xs text-slate-600">Matched Keywords</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="pt-6">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="p-2 rounded-lg bg-orange-100">
                          <Target className="w-5 h-5 text-orange-600" />
                        </div>
                        <div>
                          <p className="text-2xl font-bold text-slate-900">{selectedResume.missing_keywords.length}</p>
                          <p className="text-xs text-slate-600">Missing Keywords</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {selectedResume.matched_keywords.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                      <h3 className="font-semibold text-slate-900">Matched Keywords</h3>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {selectedResume.matched_keywords.map((keyword) => (
                        <Badge key={keyword} className="bg-green-100 text-green-800 hover:bg-green-200">
                          {keyword}
                        </Badge>
                      ))}
                    </div>
                    <p className="text-xs text-slate-600 mt-2">
                      These skills and keywords were found in your resume and are valuable for ATS systems.
                    </p>
                  </div>
                )}

                {selectedResume.missing_keywords.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <AlertCircle className="w-5 h-5 text-orange-600" />
                      <h3 className="font-semibold text-slate-900">Suggested Keywords</h3>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {selectedResume.missing_keywords.map((keyword) => (
                        <Badge key={keyword} variant="outline" className="border-orange-300 text-orange-700 hover:bg-orange-50">
                          {keyword}
                        </Badge>
                      ))}
                    </div>
                    <p className="text-xs text-slate-600 mt-2">
                      Consider adding these relevant keywords if they match your experience.
                    </p>
                  </div>
                )}

                {selectedResume.extracted_text && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <TrendingUp className="w-5 h-5 text-slate-600" />
                      <h3 className="font-semibold text-slate-900">Extracted Text Preview</h3>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 max-h-48 overflow-y-auto">
                      <p className="text-sm text-slate-700 whitespace-pre-wrap">
                        {selectedResume.extracted_text.substring(0, 500)}
                        {selectedResume.extracted_text.length > 500 && '...'}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card className="lg:col-span-2">
              <CardContent className="py-24 text-center">
                <Target className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500">Select a resume to view detailed analysis</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {resumes.length === 0 && !message && (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500">No resumes uploaded yet. Start by uploading your first resume!</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
