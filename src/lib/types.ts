export interface ResumeExperienceEntry {
  company: string;
  title: string;
  location?: string;
  startDate: string;
  endDate?: string;
  bullets: string[];
}

export interface ResumeEducationEntry {
  school: string;
  degree: string;
  field?: string;
  startDate?: string;
  endDate?: string;
}

export interface ResumeLinks {
  linkedin?: string;
  github?: string;
  portfolio?: string;
}

export interface TailoredResumeContent {
  fullName: string;
  email: string;
  phone?: string;
  location?: string;
  summary: string;
  skills: string[];
  experience: ResumeExperienceEntry[];
  education: ResumeEducationEntry[];
  links?: ResumeLinks;
}

export interface TailoredCoverLetterContent {
  fullName: string;
  email: string;
  phone?: string;
  date: string;
  company: string;
  jobTitle: string;
  body: string[];
}
