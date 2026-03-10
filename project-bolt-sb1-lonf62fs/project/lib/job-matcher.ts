import { Job, Resume } from './supabase';

export interface JobMatch extends Job {
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
}

export function calculateJobMatch(
  job: Job,
  userSkills: string[],
  resumeKeywords: string[]
): JobMatch {
  const combined = [...userSkills, ...resumeKeywords];
  const uniqueKeywords = Array.from(new Set(combined));
  const allUserKeywords = uniqueKeywords.map(k => k.toLowerCase().trim());

  const jobSkills = job.required_skills.map(s => s.toLowerCase().trim());
  const jobDescription = job.description.toLowerCase();

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  jobSkills.forEach(skill => {
    const isMatched = allUserKeywords.some(userKeyword => {
      return userKeyword.includes(skill) || skill.includes(userKeyword);
    });

    if (isMatched) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  });

  const descriptionMatches = allUserKeywords.filter(keyword => {
    return jobDescription.includes(keyword);
  }).length;

  const skillMatchPercentage = jobSkills.length > 0
    ? (matchedSkills.length / jobSkills.length) * 70
    : 0;

  const descriptionBonus = Math.min((descriptionMatches / Math.max(allUserKeywords.length, 1)) * 30, 30);

  const matchScore = Math.min(Math.round(skillMatchPercentage + descriptionBonus), 100);

  return {
    ...job,
    matchScore,
    matchedSkills,
    missingSkills,
  };
}

export function getMatchScoreColor(score: number): string {
  if (score >= 80) return 'text-green-600';
  if (score >= 60) return 'text-blue-600';
  if (score >= 40) return 'text-orange-600';
  return 'text-slate-600';
}

export function getMatchScoreBgColor(score: number): string {
  if (score >= 80) return 'bg-green-500';
  if (score >= 60) return 'bg-blue-500';
  if (score >= 40) return 'bg-orange-500';
  return 'bg-slate-500';
}

export function getMatchScoreLabel(score: number): string {
  if (score >= 80) return 'Excellent Match';
  if (score >= 60) return 'Good Match';
  if (score >= 40) return 'Fair Match';
  return 'Low Match';
}
