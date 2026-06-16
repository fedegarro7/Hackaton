import OpenAI, { AzureOpenAI } from 'openai';
import type { Talent, Position, CandidateMatch, Skill } from '../types';

const isFoundry = process.env.AI_PROVIDER === 'foundry';

const client: OpenAI = isFoundry
  ? new OpenAI({
      baseURL: process.env.AZURE_FOUNDRY_ENDPOINT!,
      apiKey: process.env.AZURE_FOUNDRY_KEY!,
    })
  : new AzureOpenAI({
      endpoint: process.env.AZURE_OPENAI_ENDPOINT!,
      apiKey: process.env.AZURE_OPENAI_KEY!,
      apiVersion: '2024-10-21',
    });

const DEPLOYMENT = isFoundry
  ? (process.env.AZURE_FOUNDRY_DEPLOYMENT ?? 'grok-4.3')
  : (process.env.AZURE_OPENAI_DEPLOYMENT ?? 'gpt-4o');

export async function matchCandidatesToPosition(
  position: Position,
  candidates: Talent[]
): Promise<CandidateMatch[]> {
  const response = await client.chat.completions.create({
    model: DEPLOYMENT,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: 'Eres un experto en matching de talento IT. Responde siempre en español con JSON válido.' },
      {
        role: 'user',
        content: `Analizá los candidatos y devolvé un ranking con justificaciones profesionales en español.

Devolvé SOLO este JSON (sin markdown):
{ "matches": [{ "candidateId": "string", "matchScore": 0-100, "coveredSkills": ["nombre de skills cubiertas"], "missingSkills": ["nombre de skills faltantes"], "aiJustification": "2-3 oraciones en español mencionando al candidato por nombre, sus fortalezas específicas y por qué es adecuado o no para el rol", "risks": ["riesgo específico y concreto en español, máx 15 palabras por riesgo"] }] }

Reglas:
- matchScore: 0-100 basado en cobertura de skills, seniority y origen
- aiJustification: mencionar el nombre del candidato, sus skills relevantes y nivel. Ser específico y contextual
- risks: solo si hay riesgos reales (seniority bajo, skills faltantes críticas, etc.). Array vacío si no hay riesgos
- Ordenar de mayor a menor score

POSICIÓN: ${JSON.stringify({ title: position.title, description: position.description, requiredSkills: position.requiredSkills })}
CANDIDATOS: ${JSON.stringify(candidates.map(c => ({ id: c.id, name: c.name, origin: c.origin, seniority: c.seniority, skills: c.skills })))}`,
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
      { role: 'system', content: 'Eres un asistente de RRHH. Extraé datos estructurados de CVs y perfiles LinkedIn. Responde siempre en español con JSON válido.' },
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
      { role: 'system', content: 'Eres un analista de RRHH. Extraé requisitos estructurados de posiciones en lenguaje natural. Responde siempre en español con JSON válido.' },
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
      { role: 'system', content: 'Eres un asistente de búsqueda de talento. Encontrá candidatos relevantes basándote en consultas en lenguaje natural. Responde siempre en español con JSON válido.' },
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
