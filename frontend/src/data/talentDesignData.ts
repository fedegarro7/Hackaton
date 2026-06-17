// Sample/demo data and design-system types ported from the Talent Match Figma design.
// Used by the talent / positions / match screens for the hackathon demo.

export type SkillLevel = 'básico' | 'intermedio' | 'avanzado';
export type TalentStatus = 'Disponible' | 'Asignado' | 'Inactivo';
export type Origin = 'Interno' | 'Externo';
export type Seniority = 'Junior' | 'Semi-Senior' | 'Senior' | 'Tech Lead';
export type PositionStatus = 'Abierta' | 'En proceso' | 'Cubierta';
export type ExternalSource = 'LinkedIn' | 'Referido' | 'Agencia';

export interface Skill {
  name: string;
  level: SkillLevel;
}

export interface TalentProfile {
  id: string;
  name: string;
  role: string;
  seniority: Seniority;
  origin: Origin;
  source?: ExternalSource;
  email: string;
  skills: Skill[];
  status: TalentStatus;
  initials: string;
  color: string;
}

export interface Position {
  id: string;
  title: string;
  area: string;
  seniority: Seniority;
  requiredSkills: string[];
  status: PositionStatus;
  projectManagerId?: string;
  assignedTalentId?: string;
  assignedTalentName?: string;
  assignedTalentRole?: string;
  candidateCount?: number;
  managerName?: string;
  managerEmail?: string;
}

export interface PositionCandidate {
  id: string;
  positionId: string;
  talentId: string;
  talent: TalentProfile;
  addedAt: string;
  addedByName?: string;
}

export interface CandidateMatch {
  talent: TalentProfile;
  score: number;
  coveredSkills: string[];
  missingSkills: string[];
  justification: string;
  risks: string[];
}

export const TALENT_DATA: TalentProfile[] = [
  {
    id: '1', name: 'María González', role: 'Frontend Developer', seniority: 'Senior',
    origin: 'Interno', email: 'maria.g@company.com',
    skills: [
      { name: 'React', level: 'avanzado' }, { name: 'TypeScript', level: 'avanzado' },
      { name: 'AWS', level: 'intermedio' }, { name: 'GraphQL', level: 'intermedio' },
      { name: 'Docker', level: 'básico' },
    ],
    status: 'Disponible', initials: 'MG', color: '#7C3AED',
  },
  {
    id: '2', name: 'Carlos Méndez', role: 'Backend Developer', seniority: 'Senior',
    origin: 'Interno', email: 'carlos.m@company.com',
    skills: [
      { name: '.NET', level: 'avanzado' }, { name: 'C#', level: 'avanzado' },
      { name: 'SQL', level: 'avanzado' }, { name: 'Azure', level: 'intermedio' },
      { name: 'Docker', level: 'básico' },
    ],
    status: 'Asignado', initials: 'CM', color: '#2563EB',
  },
  {
    id: '3', name: 'Laura Fernández', role: 'Full Stack Developer', seniority: 'Semi-Senior',
    origin: 'Externo', source: 'LinkedIn', email: 'laura.f@gmail.com',
    skills: [
      { name: 'React', level: 'intermedio' }, { name: 'Node.js', level: 'avanzado' },
      { name: 'PostgreSQL', level: 'intermedio' }, { name: 'AWS', level: 'básico' },
      { name: 'TypeScript', level: 'intermedio' },
    ],
    status: 'Disponible', initials: 'LF', color: '#059669',
  },
  {
    id: '4', name: 'Andrés Torres', role: 'Data Engineer', seniority: 'Senior',
    origin: 'Interno', email: 'andres.t@company.com',
    skills: [
      { name: 'Python', level: 'avanzado' }, { name: 'SQL', level: 'avanzado' },
      { name: 'AWS', level: 'avanzado' }, { name: 'Spark', level: 'intermedio' },
      { name: 'Airflow', level: 'básico' },
    ],
    status: 'Disponible', initials: 'AT', color: '#D97706',
  },
  {
    id: '5', name: 'Valentina Ríos', role: 'Frontend Developer', seniority: 'Semi-Senior',
    origin: 'Externo', source: 'Agencia', email: 'v.rios@freelance.com',
    skills: [
      { name: 'Angular', level: 'avanzado' }, { name: 'TypeScript', level: 'avanzado' },
      { name: '.NET', level: 'básico' }, { name: 'SQL', level: 'intermedio' },
      { name: 'Jest', level: 'intermedio' },
    ],
    status: 'Disponible', initials: 'VR', color: '#DC2626',
  },
  {
    id: '6', name: 'Pablo Sánchez', role: 'Tech Lead', seniority: 'Tech Lead',
    origin: 'Interno', email: 'pablo.s@company.com',
    skills: [
      { name: 'React', level: 'avanzado' }, { name: '.NET', level: 'avanzado' },
      { name: 'AWS', level: 'avanzado' }, { name: 'Docker', level: 'avanzado' },
      { name: 'Kubernetes', level: 'intermedio' },
    ],
    status: 'Asignado', initials: 'PS', color: '#6D5AE6',
  },
];

export const POSITIONS_DATA: Position[] = [
  {
    id: '1', title: 'Senior Frontend Developer', area: 'Producto Digital',
    seniority: 'Senior', requiredSkills: ['React', 'TypeScript', 'AWS', 'GraphQL'],
    status: 'Abierta',
  },
  {
    id: '2', title: '.NET Backend Engineer', area: 'Sistemas Core',
    seniority: 'Senior', requiredSkills: ['.NET', 'C#', 'SQL', 'Azure'],
    status: 'En proceso',
  },
  {
    id: '3', title: 'Data Engineer', area: 'Analytics',
    seniority: 'Senior', requiredSkills: ['Python', 'SQL', 'AWS', 'Spark'],
    status: 'Cubierta',
  },
  {
    id: '4', title: 'Full Stack Developer', area: 'E-commerce',
    seniority: 'Semi-Senior', requiredSkills: ['React', 'Node.js', 'PostgreSQL', 'TypeScript'],
    status: 'Abierta',
  },
];

export const MATCH_DATA: CandidateMatch[] = [
  {
    talent: TALENT_DATA[0],
    score: 94,
    coveredSkills: ['React', 'TypeScript', 'AWS', 'GraphQL'],
    missingSkills: [],
    justification:
      'María cubre el 100% de las skills requeridas con nivel avanzado en las tecnologías core. Su experiencia en proyectos de alta escala y manejo de estado complejo la posiciona como la candidata ideal para esta posición.',
    risks: [],
  },
  {
    talent: TALENT_DATA[5],
    score: 78,
    coveredSkills: ['React', 'AWS'],
    missingSkills: ['TypeScript', 'GraphQL'],
    justification:
      'Pablo tiene sólida experiencia en React y AWS a nivel avanzado. Si bien le faltan TypeScript y GraphQL formalmente, su rol como Tech Lead sugiere capacidad de incorporar estas tecnologías rápidamente dado el contexto.',
    risks: [
      'Actualmente asignado a otro proyecto (disponibilidad estimada: 2 meses)',
      'Nivel seniority superior al buscado puede generar expectativas de compensación',
    ],
  },
  {
    talent: TALENT_DATA[2],
    score: 63,
    coveredSkills: ['React', 'TypeScript', 'AWS'],
    missingSkills: ['GraphQL'],
    justification:
      'Laura domina 3 de las 4 skills requeridas y su perfil full stack aporta valor adicional al equipo. Su experiencia en React a nivel intermedio requeriría un período de desarrollo para alcanzar el nivel senior esperado por la posición.',
    risks: [
      'Seniority Semi-Senior vs. Senior requerido',
      'React nivel intermedio — requiere plan de desarrollo',
    ],
  },
  {
    talent: TALENT_DATA[4],
    score: 38,
    coveredSkills: ['TypeScript'],
    missingSkills: ['React', 'AWS', 'GraphQL'],
    justification:
      'Valentina tiene TypeScript avanzado como punto a favor, pero su especialización en Angular y la ausencia de React y AWS representan una brecha significativa. Requeriría capacitación intensiva de al menos 3 meses antes de ser productiva en esta posición.',
    risks: [
      'Angular-first, sin experiencia documentada en React',
      'Sin experiencia en cloud (AWS o similar)',
      'GraphQL ausente del perfil técnico',
    ],
  },
];
