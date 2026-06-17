import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Mic } from 'lucide-react';

interface DemoStep {
  route: string;
  label: string;
  narration: string;
  pauseAfter?: number;
}

const DEMO_SCRIPT: DemoStep[] = [
  {
    route: '/ai-journey',
    label: 'Introduccion',
    narration:
      'Bienvenidos a WorGenAIs. Somos una plataforma de gestion de talento potenciada por inteligencia artificial, construida durante el Hackathon GenAI 2026. Les voy a mostrar en que consiste.',
    pauseAfter: 700,
  },
  {
    route: '/',
    label: 'Dashboard',
    narration:
      'El Dashboard da un resumen rapido: cuantos talentos estan disponibles y cuantas posiciones estan abiertas. Es el punto de partida para operar la plataforma.',
    pauseAfter: 900,
  },
  {
    route: '/talent',
    label: 'Talento',
    narration:
      'Aca esta el pool de talento. Podemos filtrar por skills, seniority, origen y disponibilidad. Lo mas interesante es la busqueda por lenguaje natural: describis el perfil que necesitas y la IA encuentra los mejores candidatos.',
    pauseAfter: 900,
  },
  {
    route: '/positions',
    label: 'Posiciones',
    narration:
      'Las posiciones abiertas de la organizacion. Cada una se describe en texto libre y la IA extrae los requisitos automaticamente. Desde aca tambien se lanza el matching inteligente con el pool de talento.',
    pauseAfter: 900,
  },
  {
    route: '/ai-journey',
    label: 'AI Journey',
    narration:
      'Y volvemos al AI Journey, donde documentamos el proceso de desarrollo asistido por IA: desde el analisis con Copilot, la planificacion, la implementacion autonoma, hasta los tests con Playwright. Gracias por la atencion.',
    pauseAfter: 500,
  },
];

interface Props {
  onStop: () => void;
}

export default function DemoPlayer({ onStop }: Props) {
  const navigate = useNavigate();
  const [stepIndex, setStepIndex] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [finished, setFinished] = useState(false);

  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  const onStopRef = useRef(onStop);
  onStopRef.current = onStop;

  useEffect(() => {
    let active = true;
    let watchdogTimer: ReturnType<typeof setTimeout> | null = null;

    function speak(idx: number) {
      if (!active) return;
      if (idx >= DEMO_SCRIPT.length) {
        setFinished(true);
        return;
      }

      const step = DEMO_SCRIPT[idx];
      setStepIndex(idx);
      setSpeaking(true);
      navigateRef.current(step.route);

      const utter = new SpeechSynthesisUtterance(step.narration);
      utter.lang = 'es-AR';
      utter.rate = 0.9;
      utter.pitch = 1.0;
      utter.volume = 1;

      let advanced = false;
      const advance = () => {
        if (advanced) return;
        advanced = true;
        if (watchdogTimer) { clearTimeout(watchdogTimer); watchdogTimer = null; }
        if (!active) return;
        setSpeaking(false);
        setTimeout(() => speak(idx + 1), step.pauseAfter ?? 700);
      };

      utter.onend = advance;
      utter.onerror = (e) => {
        const err = (e as SpeechSynthesisErrorEvent).error;
        if (err === 'interrupted' || err === 'canceled') return;
        advance();
      };

      const doSpeak = () => {
        if (!active) return;
        const voices = window.speechSynthesis.getVoices();
        const esVoice =
          voices.find(v => v.lang === 'es-AR') ??
          voices.find(v => v.lang === 'es-ES') ??
          voices.find(v => v.lang.startsWith('es')) ??
          null;
        if (esVoice) utter.voice = esVoice;
        window.speechSynthesis.speak(utter);
        const estimatedMs = Math.max(5000, step.narration.length * 65);
        watchdogTimer = setTimeout(advance, estimatedMs + 3000);
      };

      if (window.speechSynthesis.getVoices().length === 0) {
        let voicesReady = false;
        const handler = () => { voicesReady = true; doSpeak(); };
        window.speechSynthesis.addEventListener('voiceschanged', handler, { once: true });
        setTimeout(() => {
          if (!voicesReady && active) {
            window.speechSynthesis.removeEventListener('voiceschanged', handler);
            doSpeak();
          }
        }, 800);
      } else {
        doSpeak();
      }
    }

    speak(0);

    return () => {
      active = false;
      if (watchdogTimer) { clearTimeout(watchdogTimer); watchdogTimer = null; }
      window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    if (!finished) return;
    const t = setTimeout(() => onStopRef.current(), 1800);
    return () => clearTimeout(t);
  }, [finished]);

  const handleStop = () => {
    window.speechSynthesis.cancel();
    onStopRef.current();
  };

  const currentStep = DEMO_SCRIPT[stepIndex];

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 flex items-center gap-4 bg-gray-950 text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-gray-800 w-[440px] max-w-[94vw]"
    >
      <div
        className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 transition-colors duration-300 ${
          speaking ? 'bg-violet-600 animate-pulse' : 'bg-gray-700'
        }`}
      >
        <Mic size={15} />
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-[11px] text-gray-400 mb-0.5 uppercase tracking-wider font-medium">
          Demo en curso
        </p>
        <p className="text-sm font-semibold truncate">
          {finished ? 'Demo finalizada!' : currentStep?.label}
        </p>

        <div className="flex gap-1 mt-2">
          {DEMO_SCRIPT.map((_, i) => (
            <div
              key={i}
              className={`h-1 rounded-full transition-all duration-500 ${
                i < stepIndex
                  ? 'bg-violet-400 flex-1'
                  : i === stepIndex
                  ? 'bg-violet-500 flex-[2]'
                  : 'bg-gray-700 flex-1'
              }`}
            />
          ))}
        </div>
      </div>

      <button
        onClick={handleStop}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-medium transition-colors flex-shrink-0"
        aria-label="Detener demo"
      >
        <X size={13} />
        Detener
      </button>
    </div>
  );
}
