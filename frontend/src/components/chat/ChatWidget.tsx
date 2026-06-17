import { useState, useRef, useEffect, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { streamAssistant, runAgent } from '../../services/search.service';
import type { Talent } from '../../types';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import Icon from '../shared/Icon';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  results?: Talent[];
  tools?: Array<{ name: string; args: Record<string, unknown> }>;
}

const WELCOME: Message = {
  id: 'welcome',
  role: 'assistant',
  text: '¡Hola! Soy tu asistente de talento. En modo 💬 Conversacional te respondo sobre candidatos; en modo ⚡ Agente ejecuto acciones en la app (buscar, crear, correr un match, abrir un perfil).',
};

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [loading, setLoading] = useState(false);
  const [agentMode, setAgentMode] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const trapRef = useFocusTrap(open);
  useEscapeKey(open, () => setOpen(false));

  useEffect(() => {
    if (open) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      inputRef.current?.focus();
    }
  }, [messages, open]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const text = query.trim();
    if (!text || loading) return;

    const userMsg: Message = { id: crypto.randomUUID(), role: 'user', text };
    const assistantId = crypto.randomUUID();
    setMessages(prev => [...prev, userMsg, { id: assistantId, role: 'assistant', text: '' }]);
    setQuery('');
    setLoading(true);

    // Modo Agente: grok-4.3 decide qué herramientas ejecutar (tool-calling).
    if (agentMode) {
      try {
        const result = await runAgent(text);
        setMessages(prev =>
          prev.map(m => (m.id === assistantId ? { ...m, text: result.answer, tools: result.toolsUsed } : m))
        );
        // El agente decidió una acción sobre la app: la ejecutamos.
        if (result.action) {
          const { type, params } = result.action;
          setTimeout(() => {
            setOpen(false);
            switch (type) {
              case 'abrir_busqueda':
                navigate(`/talent?ai=${encodeURIComponent(String(params.consulta ?? text))}`);
                break;
              case 'navegar': {
                const rutas: Record<string, string> = {
                  dashboard: '/', talento: '/talent', posiciones: '/positions', 'ai-journey': '/ai-journey',
                };
                navigate(rutas[String(params.seccion)] ?? '/');
                break;
              }
              case 'crear_talento':
                navigate('/talent?nuevo=1');
                break;
              case 'crear_posicion': {
                const desc = String(params.descripcion ?? '').trim();
                navigate(desc ? `/positions?nueva=1&desc=${encodeURIComponent(desc)}` : '/positions?nueva=1');
                break;
              }
              case 'ejecutar_match':
                navigate(`/positions/${params.positionId}/match`, { state: { autoSearch: true } });
                break;
              case 'abrir_perfil':
                navigate(`/talent/${params.talentId}`);
                break;
            }
          }, 1400);
        }
      } catch {
        setMessages(prev =>
          prev.map(m => (m.id === assistantId ? { ...m, text: 'El agente no pudo procesar la consulta. Intentá de nuevo.' } : m))
        );
      } finally {
        setLoading(false);
      }
      return;
    }

    // Modo normal: respuesta en streaming + cards clickeables en paralelo.
    const resultsPromise = api
      .post<{ results: Array<{ talent: Talent; relevance: string }> }>('/api/search/conversational', { query: text })
      .then(r => (r.data.results ?? []).map(res => res.talent))
      .catch(() => [] as Talent[]);

    try {
      await streamAssistant(text, chunk => {
        setMessages(prev => prev.map(m => (m.id === assistantId ? { ...m, text: m.text + chunk } : m)));
      });
    } catch {
      setMessages(prev =>
        prev.map(m =>
          m.id === assistantId && !m.text
            ? { ...m, text: 'Hubo un error al procesar tu consulta. Intentá de nuevo en unos momentos.' }
            : m
        )
      );
    }

    const talents = await resultsPromise;
    if (talents.length > 0) {
      setMessages(prev => prev.map(m => (m.id === assistantId ? { ...m, results: talents } : m)));
    }
    setLoading(false);
  }

  return (
    <>
      {/* Chat panel */}
      {open && (
        <div
          ref={trapRef}
          role="dialog"
          aria-modal="true"
          aria-label="Chat del asistente de talento"
          className="fixed bottom-20 right-4 z-40 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden max-h-[70vh]"
        >
          {/* Chat header */}
          <div className="flex items-center justify-between px-4 py-3 bg-blue-600 text-white flex-shrink-0">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-400 flex-shrink-0" aria-hidden="true" />
              <span className="font-semibold text-sm">Asistente de Talento</span>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label="Cerrar chat"
              className="p-1 rounded hover:bg-blue-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-300"
            >
              <Icon name="x" className="w-4 h-4" />
            </button>
          </div>

          {/* Mode toggle */}
          <div className="flex items-center gap-1 px-3 py-2 bg-gray-50 border-b border-gray-100 flex-shrink-0">
            <button
              onClick={() => setAgentMode(false)}
              disabled={loading}
              className={`flex-1 text-xs font-medium py-1.5 rounded-lg transition-colors disabled:opacity-50 ${
                !agentMode ? 'bg-white text-blue-700 shadow-sm border border-gray-200' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              💬 Conversacional
            </button>
            <button
              onClick={() => setAgentMode(true)}
              disabled={loading}
              className={`flex-1 text-xs font-medium py-1.5 rounded-lg transition-colors disabled:opacity-50 ${
                agentMode ? 'bg-white text-violet-700 shadow-sm border border-violet-200' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              ⚡ Agente
            </button>
          </div>

          {/* Mode hint */}
          <div className="px-3 py-2 bg-gray-50 border-b border-gray-100 flex-shrink-0">
            {agentMode ? (
              <p className="text-[11px] text-gray-500 leading-snug">
                <span className="font-medium text-violet-700">Pedile acciones:</span> "buscá devs .NET senior",
                "creá una posición", "corré el match de Senior React Developer", "abrí el perfil de Juan Pérez", "andá a posiciones".
              </p>
            ) : (
              <p className="text-[11px] text-gray-500 leading-snug">
                <span className="font-medium text-blue-700">Preguntá por candidatos:</span> "¿quién sabe React senior?",
                "necesito un backend lead con Python". Te responde y sugiere perfiles.
              </p>
            )}
          </div>

          {/* Messages area */}
          <div
            className="flex-1 overflow-y-auto p-3 space-y-3 bg-gray-50"
            aria-live="polite"
            aria-atomic="false"
          >
            {messages.map(msg => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={[
                    'max-w-[85%] rounded-2xl px-3 py-2 text-sm',
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white rounded-br-sm'
                      : 'bg-white text-gray-800 shadow-sm border border-gray-100 rounded-bl-sm',
                  ].join(' ')}
                >
                  {msg.role === 'assistant' && msg.text === '' && loading ? (
                    <div className="flex gap-2 items-center py-0.5" aria-label="El asistente está trabajando" role="status">
                      <div className="flex gap-1 items-center" aria-hidden="true">
                        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                      <span className="text-xs text-gray-400">
                        {agentMode ? 'el agente está trabajando…' : 'grok-4.3 está pensando…'}
                      </span>
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  )}
                  {msg.tools && msg.tools.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1" aria-label="Herramientas que usó el agente">
                      {msg.tools.map((t, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-violet-50 text-violet-700 border border-violet-200"
                        >
                          🔧 {t.name}
                          {Object.keys(t.args ?? {}).length > 0 && (
                            <span className="text-violet-400">
                              {Object.entries(t.args).map(([k, v]) => `${k}: ${v}`).join(', ')}
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                  )}
                  {msg.results && (
                    <ul className="mt-2 space-y-1" aria-label="Resultados de búsqueda">
                      {msg.results.slice(0, 5).map(t => (
                        <li key={t.id}>
                          <Link
                            to={`/talent/${t.id}`}
                            onClick={() => setOpen(false)}
                            className="block text-xs bg-blue-50 border border-blue-100 rounded-lg px-2 py-1.5 hover:bg-blue-100 transition-colors"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-semibold text-blue-700">{t.name}</span>
                              <span className={`text-xs font-medium px-1.5 py-0.5 rounded ${t.origin === 'internal' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                                {t.origin === 'internal' ? 'Interno' : 'Externo'}
                              </span>
                            </div>
                            {t.seniority && (
                              <span className="text-gray-600">{t.seniority}</span>
                            )}
                            {t.skills.length > 0 && (
                              <>
                                <br />
                                <span className="text-gray-500">
                                  {t.skills.slice(0, 3).map(s => s.name).join(', ')}
                                </span>
                              </>
                            )}
                          </Link>
                        </li>
                      ))}
                      {msg.results.length > 5 && (
                        <li className="text-xs text-gray-500 text-center py-1">
                          +{msg.results.length - 5} más
                        </li>
                      )}
                    </ul>
                  )}
                </div>
              </div>
            ))}

            <div ref={messagesEndRef} />
          </div>

          {/* Input area */}
          <form
            onSubmit={handleSubmit}
            className="flex gap-2 p-3 border-t border-gray-100 bg-white flex-shrink-0"
          >
            <label htmlFor="chat-input" className="sr-only">Consulta al asistente</label>
            <input
              id="chat-input"
              ref={inputRef}
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={agentMode ? 'Ej: "buscá devs .NET senior" o "andá a posiciones"' : '¿Quién sabe React senior?'}
              disabled={loading}
              className="flex-1 text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={loading || !query.trim()}
              aria-label="Enviar mensaje"
              className="p-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 transition-colors flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <Icon name="send" className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating action button */}
      <button
        onClick={() => setOpen(prev => !prev)}
        aria-label={open ? 'Cerrar asistente' : 'Abrir asistente de talento'}
        aria-expanded={open}
        className={[
          'fixed bottom-4 right-4 z-40 w-14 h-14 rounded-full shadow-lg',
          'flex items-center justify-center text-white',
          'transition-all duration-200 hover:scale-110',
          'focus:outline-none focus:ring-4 focus:ring-blue-300',
          open ? 'bg-gray-700 hover:bg-gray-800' : 'bg-blue-600 hover:bg-blue-700',
        ].join(' ')}
      >
        <Icon name={open ? 'x' : 'chat'} className="w-6 h-6" />
      </button>
    </>
  );
}
