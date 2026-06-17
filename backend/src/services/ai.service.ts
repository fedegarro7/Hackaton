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

// --- Agente con tool-calling (function calling) -------------------------------

export interface AgentToolset {
  buscar_talentos: (args: { skill?: string; seniority?: string; estado?: string; origen?: string }) => unknown;
  estadisticas_pool: () => unknown;
  resolver_posicion: (titulo: string) => { id: string; title: string } | null;
  resolver_talento: (nombre: string) => { id: string; name: string } | null;
}

const AGENT_TOOLS: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'buscar_talentos',
      description: 'Busca talentos en el pool filtrando por skill, seniority, estado y/u origen. Devuelve la lista de talentos que coinciden.',
      parameters: {
        type: 'object',
        properties: {
          skill: { type: 'string', description: 'Skill requerida, ej: React, Java, AWS' },
          seniority: { type: 'string', enum: ['junior', 'semi-senior', 'senior', 'lead', 'principal'] },
          estado: { type: 'string', enum: ['disponible', 'asignado', 'inactivo'] },
          origen: { type: 'string', enum: ['interno', 'externo'] },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'estadisticas_pool',
      description: 'Devuelve estadísticas agregadas del pool: cantidad de talentos por estado y posiciones abiertas.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'abrir_busqueda',
      description: 'Abre la pantalla de Talento y ejecuta una búsqueda de candidatos en lenguaje natural. Usar cuando el usuario pide "buscar", "armar una búsqueda", "mostrame" o "encontrá" candidatos.',
      parameters: {
        type: 'object',
        properties: {
          consulta: { type: 'string', description: 'Consulta de búsqueda en lenguaje natural, ej: "dev .NET Core senior con SQL Server y Oracle disponible"' },
        },
        required: ['consulta'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'navegar',
      description: 'Navega a una sección de la app. Usar cuando el usuario pide "ir a", "mostrame", "llevame a" una sección.',
      parameters: {
        type: 'object',
        properties: {
          seccion: { type: 'string', enum: ['dashboard', 'talento', 'posiciones', 'ai-journey'] },
        },
        required: ['seccion'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'crear_talento',
      description: 'Abre el formulario para registrar un nuevo talento. Usar cuando el usuario pide "agregar/cargar/crear talento o candidato".',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'crear_posicion',
      description: 'Abre el formulario de nueva posición y, si el usuario describió el rol, lo pre-completa (título, skills y descripción) analizándolo con IA. Usar cuando pide "crear/armar una posición o vacante".',
      parameters: {
        type: 'object',
        properties: {
          descripcion: {
            type: 'string',
            description: 'Descripción del rol en lenguaje natural si el usuario la dio, ej: "posición para un dev .NET Core senior con SQL Server y Oracle". Vacío si no especificó detalles.',
          },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'ejecutar_match',
      description: 'Abre el match de IA de una posición y ejecuta la búsqueda de candidatos. Usar cuando el usuario pide "hacer/correr el match" de una posición por su título.',
      parameters: {
        type: 'object',
        properties: {
          posicion: { type: 'string', description: 'Título (o parte) de la posición, ej: "Senior React Developer"' },
        },
        required: ['posicion'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'abrir_perfil',
      description: 'Abre el perfil/detalle de un talento por su nombre. Usar cuando el usuario pide "abrí/mostrame el perfil de <nombre>".',
      parameters: {
        type: 'object',
        properties: {
          nombre: { type: 'string', description: 'Nombre (o parte) del talento, ej: "Juan Pérez"' },
        },
        required: ['nombre'],
      },
    },
  },
];

export interface AgentAction {
  type: 'abrir_busqueda' | 'navegar' | 'crear_talento' | 'crear_posicion' | 'ejecutar_match' | 'abrir_perfil';
  params: Record<string, unknown>;
}

/**
 * Agente conversacional que decide qué herramientas (read-only) ejecutar para
 * responder. Devuelve la respuesta final en lenguaje natural + la traza de tools usadas.
 */
export async function runAssistantAgent(
  query: string,
  exec: AgentToolset
): Promise<{ answer: string; toolsUsed: Array<{ name: string; args: unknown }>; action: AgentAction | null }> {
  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    {
      role: 'system',
      content:
        'Eres un asistente de talento IT que puede CONSULTAR datos y ACTUAR sobre la app (navegar, abrir formularios, ejecutar búsquedas y matches). ' +
        'Elegí la herramienta según la intención: abrir_busqueda (buscar/mostrar candidatos), navegar (ir a una sección), crear_talento, crear_posicion, ejecutar_match (correr el match de una posición), abrir_perfil (ver un talento). ' +
        'Para preguntas de datos puntuales usá buscar_talentos o estadisticas_pool. No inventes talentos. ' +
        'Tras actuar, confirmá brevemente lo que hiciste. Respondé en español, claro y conciso. Máximo 3 oraciones.',
    },
    { role: 'user', content: query },
  ];

  const toolsUsed: Array<{ name: string; args: unknown }> = [];
  let action: AgentAction | null = null;

  for (let step = 0; step < 5; step++) {
    const response = await client.chat.completions.create({
      model: DEPLOYMENT,
      messages,
      tools: AGENT_TOOLS,
      tool_choice: 'auto',
    });

    const msg = response.choices[0].message;

    if (msg.tool_calls && msg.tool_calls.length > 0) {
      messages.push(msg);
      for (const call of msg.tool_calls) {
        if (call.type !== 'function') continue;
        const args = JSON.parse(call.function.arguments || '{}');
        toolsUsed.push({ name: call.function.name, args });

        let result: unknown;
        switch (call.function.name) {
          case 'abrir_busqueda':
            action = { type: 'abrir_busqueda', params: args };
            result = { status: 'ok', mensaje: 'La búsqueda se abrirá en la pantalla de Talento.' };
            break;
          case 'navegar':
            action = { type: 'navegar', params: args };
            result = { status: 'ok', mensaje: `Navegando a ${args.seccion}.` };
            break;
          case 'crear_talento':
            action = { type: 'crear_talento', params: {} };
            result = { status: 'ok', mensaje: 'Abriendo el formulario de nuevo talento.' };
            break;
          case 'crear_posicion':
            action = { type: 'crear_posicion', params: { descripcion: args.descripcion ?? '' } };
            result = { status: 'ok', mensaje: 'Abriendo el formulario de nueva posición' + (args.descripcion ? ' y pre-completándolo con IA.' : '.') };
            break;
          case 'ejecutar_match': {
            const pos = exec.resolver_posicion(String(args.posicion ?? ''));
            if (pos) {
              action = { type: 'ejecutar_match', params: { positionId: pos.id, title: pos.title } };
              result = { encontrada: true, title: pos.title };
            } else {
              result = { encontrada: false, mensaje: 'No encontré esa posición.' };
            }
            break;
          }
          case 'abrir_perfil': {
            const tal = exec.resolver_talento(String(args.nombre ?? ''));
            if (tal) {
              action = { type: 'abrir_perfil', params: { talentId: tal.id, name: tal.name } };
              result = { encontrado: true, name: tal.name };
            } else {
              result = { encontrado: false, mensaje: 'No encontré ese talento.' };
            }
            break;
          }
          case 'buscar_talentos':
            result = exec.buscar_talentos(args);
            break;
          default:
            result = exec.estadisticas_pool();
        }
        messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(result) });
      }
      continue;
    }

    return { answer: msg.content ?? '', toolsUsed, action };
  }

  return { answer: 'No pude completar la consulta con las herramientas disponibles.', toolsUsed, action };
}

export async function streamAssistantResponse(query: string, talents: Talent[]) {
  return client.chat.completions.create({
    model: DEPLOYMENT,
    stream: true,
    messages: [
      {
        role: 'system',
        content: 'Eres un asistente de talento IT conversacional y cercano. Respondés en español, de forma clara y útil, recomendando candidatos del pool cuando corresponde. Mencioná a las personas por su nombre y explicá brevemente por qué encajan. No inventes candidatos que no estén en la lista.',
      },
      {
        role: 'user',
        content: `Consulta del usuario: "${query}"

Pool de talento disponible: ${JSON.stringify(talents.map(t => ({ name: t.name, role: t.role, seniority: t.seniority, status: t.status, origin: t.origin, skills: t.skills.map(s => s.name) })))}

Respondé en lenguaje natural (sin JSON, sin markdown de listas con asteriscos). Si hay candidatos relevantes, mencioná 2-3 por nombre con una frase de por qué. Si no hay coincidencias, decilo amablemente y sugerí cómo reformular la búsqueda. Máximo 4 oraciones.`,
      },
    ],
  });
}

export async function detectBiasInDescription(description: string): Promise<{
  inclusivityScore: number;
  issues: Array<{ term: string; type: string; suggestion: string; explanation: string }>;
  rewrite: string;
}> {
  const response = await client.chat.completions.create({
    model: DEPLOYMENT,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: 'Eres un experto en diversidad, equidad e inclusión (DEI) y en redacción inclusiva de ofertas laborales. Detectás lenguaje sesgado o excluyente. Responde siempre en español con JSON válido.',
      },
      {
        role: 'user',
        content: `Analizá la siguiente descripción de posición y detectá lenguaje sesgado o excluyente. Devolvé SOLO este JSON:
{
  "inclusivityScore": 0-100,
  "issues": [{ "term": "palabra o frase problemática del texto", "type": "género|edad|cultural|capacitista|exigencia excluyente|otro", "suggestion": "alternativa inclusiva concreta", "explanation": "por qué puede excluir o sesgar (1 oración)" }],
  "rewrite": "versión completa reescrita de la descripción, más inclusiva y neutral, manteniendo el sentido técnico"
}

Reglas:
- inclusivityScore: 100 = totalmente inclusiva, 0 = muy excluyente
- issues: detectá sesgos de género (ej: "se busca un desarrollador"), edad ("joven", "nativo digital"), exigencias excluyentes innecesarias, lenguaje capacitista, jerga cultural. Si no hay problemas, array vacío.
- rewrite: siempre devolvé una versión mejorada (aunque sea menor). Mantené el contenido técnico real.
- Todo en español.

DESCRIPCIÓN: ${description}`,
      },
    ],
  });

  const result = JSON.parse(response.choices[0].message.content ?? '{}');
  return {
    inclusivityScore: result.inclusivityScore ?? 100,
    issues: result.issues ?? [],
    rewrite: result.rewrite ?? description,
  };
}

export async function generatePoolInsights(
  talents: Talent[],
  positions: Position[]
): Promise<{
  summary: string;
  skillGaps: Array<{ skill: string; severity: 'alta' | 'media' | 'baja'; detail: string }>;
  recommendations: Array<{ title: string; detail: string }>;
  strengths: string[];
}> {
  const response = await client.chat.completions.create({
    model: DEPLOYMENT,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: 'Eres un consultor estratégico de gestión de talento IT. Analizás un pool de talento frente a la demanda de posiciones abiertas y das insights accionables. Responde siempre en español con JSON válido.',
      },
      {
        role: 'user',
        content: `Analizá el pool de talento frente a las posiciones abiertas y devolvé SOLO este JSON:
{
  "summary": "1-2 oraciones de resumen ejecutivo sobre la salud del pool y su capacidad de cubrir la demanda actual",
  "skillGaps": [{ "skill": "nombre de skill", "severity": "alta|media|baja", "detail": "por qué es un gap, mencionando demanda vs disponibilidad (1 oración)" }],
  "recommendations": [{ "title": "acción concreta", "detail": "justificación breve (1-2 oraciones)" }],
  "strengths": ["fortaleza concreta del pool (frase corta)"]
}

Reglas:
- skillGaps: skills requeridas por posiciones abiertas con poca o nula cobertura en el pool disponible. severity según criticidad y cantidad de posiciones afectadas. Máx 5.
- recommendations: 3-4 recomendaciones estratégicas (contratar, capacitar, reasignar). Concretas y accionables.
- strengths: 2-3 fortalezas reales del pool (skills abundantes, seniority, etc.)
- Si no hay posiciones abiertas, enfocá el análisis en la composición y fortalezas del pool.
- Todo en español, tono profesional y ejecutivo.

POOL DE TALENTO (${talents.length}): ${JSON.stringify(talents.map(t => ({ name: t.name, seniority: t.seniority, status: t.status, origin: t.origin, skills: t.skills })))}
POSICIONES ABIERTAS (${positions.length}): ${JSON.stringify(positions.map(p => ({ title: p.title, requiredSkills: p.requiredSkills })))}`,
      },
    ],
  });

  const result = JSON.parse(response.choices[0].message.content ?? '{}');
  return {
    summary: result.summary ?? '',
    skillGaps: result.skillGaps ?? [],
    recommendations: result.recommendations ?? [],
    strengths: result.strengths ?? [],
  };
}

export async function generateInterviewGuide(talent: Talent): Promise<{
  questions: Array<{ category: string; question: string; why: string }>;
  improvements: Array<{ area: string; recommendation: string }>;
}> {
  const response = await client.chat.completions.create({
    model: DEPLOYMENT,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: 'Eres un experto en entrevistas técnicas IT. Generás guías de entrevista personalizadas en español. Responde siempre en español con JSON válido.',
      },
      {
        role: 'user',
        content: `Generá una guía de entrevista para el siguiente perfil. Devolvé SOLO este JSON:
{
  "questions": [
    { "category": "Técnica|Soft Skills|Experiencia|Resolución de problemas", "question": "pregunta concreta", "why": "por qué esta pregunta es clave para este perfil (1 oración)" }
  ],
  "improvements": [
    { "area": "nombre del área a mejorar", "recommendation": "recomendación concreta y accionable (1-2 oraciones)" }
  ]
}

Reglas:
- Entre 5 y 7 preguntas, variadas por categoría, adaptadas al nivel ${talent.seniority} y al rol ${talent.role ?? 'desarrollador'}
- Las preguntas deben mencionar skills específicas del candidato o gaps detectados
- Entre 3 y 4 áreas de mejora concretas y relevantes
- Todo en español, tono profesional

PERFIL:
- Nombre: ${talent.name}
- Rol: ${talent.role ?? 'No especificado'}
- Seniority: ${talent.seniority ?? 'No especificado'}
- Skills: ${JSON.stringify(talent.skills)}`,
      },
    ],
  });

  const result = JSON.parse(response.choices[0].message.content ?? '{"questions":[],"improvements":[]}');
  return {
    questions: result.questions ?? [],
    improvements: result.improvements ?? [],
  };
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
