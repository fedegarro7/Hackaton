import { AzureOpenAI } from 'openai';
import type { Talent, Position, CandidateMatch, Skill } from '../types';

const client = new AzureOpenAI({
  endpoint: process.env.AZURE_OPENAI_ENDPOINT!,
  apiKey: process.env.AZURE_OPENAI_KEY!,
  apiVersion: '2024-10-21',
});

const DEPLOYMENT = process.env.AZURE_OPENAI_DEPLOYMENT ?? 'gpt-4o';

export async function matchCandidatesToPosition(
  position: Position,
  candidates: Talent[]
): Promise<CandidateMatch[]> {
  const response = await client.chat.completions.create({
    model: DEPLOYMENT,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: 'You are a talent matching expert. Always respond with valid JSON.' },
      {
        role: 'user',
        content: `Match candidates to this position and return JSON:
{ "matches": [{ "candidateId": "string", "matchScore": 0-100, "coveredSkills": ["skill names"], "missingSkills": ["skill names"], "aiJustification": "2-3 sentences", "risks": ["risk description"] }] }

POSITION: ${JSON.stringify({ title: position.title, description: position.description, requiredSkills: position.requiredSkills })}
CANDIDATES: ${JSON.stringify(candidates.map(c => ({ id: c.id, name: c.name, origin: c.origin, seniority: c.seniority, skills: c.skills })))}`,
      },
    ],
  });

  const result = JSON.parse(response.choices[0].message.content ?? '{"matches":[]}');

  return (result.matches as Array<{
    candidateId: string; matchScore: number;
    coveredSkills: string[]; missingSkills: string[];
    aiJustification: string; risks: string[];
  }>)
    .map(m => {
      const candidate = candidates.find(c => c.id === m.candidateId)!;
      return {
        candidate,
        matchScore: m.matchScore,
        coveredSkills: candidate.skills.filter(s => m.coveredSkills.includes(s.name)),
        missingSkills: position.requiredSkills.filter(s => m.missingSkills.includes(s.name)),
        aiJustification: m.aiJustification,
        risks: m.risks,
      };
    })
    .filter(m => m.candidate)
    .sort((a, b) => b.matchScore - a.matchScore);
}

export async function ingestTalentFromText(text: string): Promise<Partial<Talent>> {
  const response = await client.chat.completions.create({
    model: DEPLOYMENT,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: 'You are an HR assistant. Extract structured talent data from CVs and LinkedIn profiles. Always respond with valid JSON.' },
      {
        role: 'user',
        content: `Extract talent info and return JSON:
{ "name": "string|null", "email": "string|null", "role": "string|null", "seniority": "junior|semi-senior|senior|lead|principal|null", "skills": [{"name": "string", "level": "basic|intermediate|advanced|expert"}], "summary": "2-3 sentence summary" }

TEXT: ${text}`,
      },
    ],
  });
  return JSON.parse(response.choices[0].message.content ?? '{}');
}

export async function analyzeJobDescription(description: string): Promise<{
  title: string; seniority: string; skills: Skill[]; summary: string;
}> {
  const response = await client.chat.completions.create({
    model: DEPLOYMENT,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: 'You are an HR analyst. Extract structured job requirements from natural language. Always respond with valid JSON.' },
      {
        role: 'user',
        content: `Extract job requirements and return JSON:
{ "title": "suggested title", "seniority": "junior|semi-senior|senior|lead|principal", "skills": [{"name": "string", "level": "basic|intermediate|advanced|expert"}], "summary": "2-3 sentence summary" }

DESCRIPTION: ${description}`,
      },
    ],
  });
  return JSON.parse(response.choices[0].message.content ?? '{}');
}

export async function conversationalSearch(
  query: string,
  talents: Talent[]
): Promise<{ results: Array<{ talent: Talent; relevance: string }> }> {
  const response = await client.chat.completions.create({
    model: DEPLOYMENT,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: 'You are a talent search assistant. Find relevant candidates based on natural language queries. Always respond with valid JSON.' },
      {
        role: 'user',
        content: `Find matching candidates and return JSON:
{ "results": [{ "talentId": "string", "relevance": "why this candidate matches" }] }

QUERY: ${query}
TALENTS: ${JSON.stringify(talents.map(t => ({ id: t.id, name: t.name, origin: t.origin, seniority: t.seniority, skills: t.skills, status: t.status })))}`,
      },
    ],
  });

  const result = JSON.parse(response.choices[0].message.content ?? '{"results":[]}');
  return {
    results: (result.results as Array<{ talentId: string; relevance: string }>)
      .map(r => ({ talent: talents.find(t => t.id === r.talentId)!, relevance: r.relevance }))
      .filter(r => r.talent),
  };
}
