export type Seniority = 'junior' | 'semi-senior' | 'senior' | 'lead' | 'principal';
export type SkillLevel = 'basic' | 'intermediate' | 'advanced' | 'expert';
export type TalentStatus = 'available' | 'assigned' | 'inactive';
export type PositionStatus = 'open' | 'in-progress' | 'covered';

export interface Skill {
  name: string;
  level: SkillLevel;
}

export interface Talent {
  id: string;
  name: string;
  email: string;
  origin: 'internal' | 'external';
  role?: string;
  seniority?: Seniority;
  source?: string;
  skills: Skill[];
  status: TalentStatus;
  summary?: string;
  createdAt: string;
}

export interface Position {
  id: string;
  title: string;
  description: string;
  requiredSkills: Skill[];
  status: PositionStatus;
  projectManagerId: string;
  assignedTalentId?: string;
  createdAt: string;
}

export interface PositionCandidate {
  id: string;
  positionId: string;
  talentId: string;
  talent: Talent;
  addedAt: string;
  addedBy: string;
  addedByName?: string;
}

export interface CandidateMatch {
  candidate: Talent;
  matchScore: number;
  coveredSkills: Skill[];
  missingSkills: Skill[];
  aiJustification: string;
  risks: string[];
}
