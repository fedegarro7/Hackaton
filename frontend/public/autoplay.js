/**
 * autoplay.js — Narración automática para la presentación Match myTalent.
 * Se activa solo cuando la URL contiene el parámetro ?autoplay=1
 * Usa la Web Speech API (es-AR) con subtítulos discretos en la parte inferior.
 * Duración estimada: ~4 min 50 seg (12 slides × ~24 seg promedio)
 */
(function () {
  'use strict';

  if (!new URLSearchParams(window.location.search).has('autoplay')) return;

  /*
   * ─── Narración por slide ──────────────────────────────────────────────────
   * Duración estimada: ~4 min 50 seg total (rate=0.88 ≈ 2.2 pal/seg)
   * Puntos obligatorios cubiertos:
   *   modo Ask · modo Plan · modo Agent · MCP Azure DevOps · MCP Figma ·
   *   MCP Playwright · instructions/copilot-instructions.md/chat mode/prompts ·
   *   AI Journey · Azure AI Foundry · grok-4.3 · WorGenAIs
   */
  const SLIDES = [
    {
      id: 'cover',
      label: 'Introducción',
      // ~70 palabras → ~32 seg
      text: 'Bienvenidos a Match myTalent, equipo WorGenAIs, Hackathon GenAI 2026. Para nosotros este hackathon no se trató de meterle IA a un producto. Se trató de cambiar cómo desarrollamos. La IA fue un partner en cada etapa del ciclo de vida: análisis, diseño, desarrollo y testing. Y lo hicimos con tres piezas: los modos de Copilot, los MCPs, y un set de instructions que le dio contexto real del proyecto.',
      pauseMs: 3200,
    },
    {
      id: 's1',
      label: 'El Problema',
      // ~40 palabras → ~18 seg
      text: 'El problema real no es encontrar perfiles, es decidir bien con información fragmentada. Talento invisible en silos, matching inconsistente por criterio subjetivo, y brechas que nadie detecta hasta que es demasiado tarde. El pool existe, pero no habla.',
      pauseMs: 2800,
    },
    {
      id: 's2',
      label: 'La Solución',
      // ~42 palabras → ~19 seg
      text: 'Match myTalent es una capa de inteligencia sobre el pool de talento. Ingesta automática de CVs, matching explicable con score real, búsqueda conversacional en lenguaje natural, y guías de entrevista únicas por candidato, todo potenciado por Azure AI Foundry.',
      pauseMs: 2800,
    },
    {
      id: 's3',
      label: 'Propuesta de Valor',
      // ~38 palabras → ~17 seg
      text: 'Tres ventajas concretas: visibilidad total del pool antes de salir a buscar afuera, recomendaciones objetivas con riesgos explicados, y velocidad real cerrando posiciones con decisiones fundamentadas en datos. El talento deja de ser invisible.',
      pauseMs: 2800,
    },
    {
      id: 's4',
      label: 'Flujo de Uso',
      // ~42 palabras → ~19 seg
      text: 'Cuatro pasos conectan datos con acción: se ingesta el talento desde texto libre, se comprende el puesto en lenguaje natural, se ejecuta el matching con score y gaps, y se actúa con una guía de entrevista personalizada por inteligencia artificial.',
      pauseMs: 2800,
    },
    {
      id: 's5',
      label: 'AI Matching',
      // ~43 palabras → ~20 seg
      text: 'El matching se vuelve visible y explicable. Cada candidato llega con su score de compatibilidad, las skills que cubre, los gaps críticos y las señales de riesgo. Todo generado por Azure AI Foundry con el modelo grok cuatro punto tres en tiempo real.',
      pauseMs: 2800,
    },
    {
      id: 's6',
      label: 'Búsqueda Conversacional',
      // ~38 palabras → ~17 seg
      text: 'La búsqueda conversacional permite encontrar talento describiendo lo que se necesita en lenguaje natural. La inteligencia artificial interpreta la consulta y devuelve perfiles relevantes con contexto y justificación, sin formularios ni filtros manuales.',
      pauseMs: 2800,
    },
    {
      id: 's6-agent',
      label: 'Asistente con IA',
      // ~43 palabras → ~20 seg
      text: 'El asistente flotante combina búsqueda y conversación en un flujo continuo. El recruiter consulta en lenguaje libre, explora resultados y genera una guía de entrevista personalizada sin salir de la plataforma, en tiempo real con grok cuatro punto tres.',
      pauseMs: 2800,
    },
    {
      id: 's7',
      label: 'AI en el SDLC',
      // ~80 palabras → ~36 seg  ← slide clave: instructions + Ask + Plan + Agent
      text: 'Le enseñamos el proyecto a la IA desde el día uno. Creamos un copilot-instructions.md con stack, arquitectura y convenciones, instructions por path para frontend y backend, un chat mode propio llamado Talent Match Dev, y prompt files reutilizables como nueva-feature y test-e2e. Resultado: la IA no propone código genérico, propone código que respeta nuestras decisiones. Luego el modo Ask para entender el dominio sin tocar código, el modo Plan para desglosar cada feature antes de programar, y el modo Agent para ejecutar: el agente escribía backend y frontend, con el MCP de Azure DevOps creaba la rama y abría el Pull Request. Todo el backlog se construyó así.',
      pauseMs: 3200,
    },
    {
      id: 's8',
      label: 'Evidencia del Proceso',
      // ~85 palabras → ~39 seg  ← slide clave: 3 MCPs + AI Journey
      text: 'Tres MCPs que cambiaron el flujo. Con el MCP de Azure DevOps gestionamos backlog, User Stories con criterios de aceptación, ramas y Pull Requests desde el agente. Con el MCP de Figma llevamos el diseño directo a componentes React: el diseño no quedó en una imagen, viajó a código. Y acá está lo que más nos diferencia: con el MCP de Playwright, la IA verificó su propio trabajo. Manejó el navegador, probó cada feature end-to-end contra la app real, capturó evidencia. No es confío en que compila: es ver la aplicación funcionando. Esos tests quedaron como suite de regresión. Toda esta evidencia está en nuestra página de AI Journey dentro del producto.',
      pauseMs: 3200,
    },
    {
      id: 's9',
      label: 'Resultados',
      // ~42 palabras → ~19 seg
      text: 'El impacto es medible: más velocidad cerrando posiciones con candidatos ya evaluados, más objetividad con scores y riesgos explicados, y mayor aprovechamiento del talento interno. La inteligencia artificial dejó de ser un feature para convertirse en partner del equipo.',
      pauseMs: 2800,
    },
    {
      id: 's10',
      label: 'Cierre',
      // ~52 palabras → ~24 seg  ← cierre con todos los puntos mencionados
      text: 'En resumen: modo Ask, Plan y Agent según la etapa. MCP de Azure DevOps, de Figma y de Playwright. Instructions que le dieron a la IA el contexto real del proyecto. Y un producto con inteligencia artificial embebida en runtime. El equipo WorGenAIs usó la IA en cada etapa del ciclo de vida, y claramente no necesitamos hablar para demostrarlo, nuestro producto habla por nosotros. Muchas gracias.',
      pauseMs: 4000,
    },
  ];

  /* ─── Subtítulo (pequeño, discreto, en la parte inferior) ──────────────── */
  const subtitle = document.createElement('div');
  Object.assign(subtitle.style, {
    position: 'fixed',
    top: '0',
    left: '0',
    right: '0',
    zIndex: '99999',
    background: 'rgba(10, 10, 20, 0.68)',
    backdropFilter: 'blur(6px)',
    WebkitBackdropFilter: 'blur(6px)',
    borderRadius: '0',
    padding: '8px 24px',
    maxWidth: '100%',
    width: '100%',
    boxSizing: 'border-box',
    textAlign: 'left',
    fontFamily: "'Segoe UI', system-ui, sans-serif",
    fontSize: '12px',
    lineHeight: '1.5',
    color: '#e2e8f0',
    pointerEvents: 'none',
    transition: 'opacity 0.35s ease',
    opacity: '0',
    boxShadow: '0 2px 12px rgba(0,0,0,0.4)',
    letterSpacing: '0.01em',
  });
  document.body.appendChild(subtitle);

  function showSubtitle(label, text) {
    subtitle.innerHTML =
      '<span style="color:#a78bfa;font-weight:600;margin-right:6px;">' +
      label +
      '</span>' +
      '<span style="color:#e2e8f0;">' +
      text +
      '</span>';
    subtitle.style.opacity = '1';
  }

  function hideSubtitle() {
    subtitle.style.opacity = '0';
  }

  /* ─── Web Speech API ─────────────────────────────────────────────────────── */
  function pickVoice() {
    const voices = speechSynthesis.getVoices();
    // Preferencia explícita por nombre (Microsoft Neural en Edge/Win11)
    const preferredNames = [
      'Microsoft Tomas Online (Natural) - Spanish (Argentina)',
      'Microsoft Tomas - Spanish (Argentina)',
      'Microsoft Tomas Online - Spanish (Argentina)',
      'Microsoft Valentina Online (Natural) - Spanish (Argentina)',
      'Microsoft Valentina - Spanish (Argentina)',
      'Google español de Estados Unidos', // Chrome fallback — es-US más neutro que es-ES
    ];
    for (const name of preferredNames) {
      const v = voices.find((v) => v.name === name);
      if (v) return v;
    }
    // Fallback por lang: es-AR → es-US → es-MX → es-ES → cualquier es-*
    const prefLangs = ['es-AR', 'es-US', 'es-MX', 'es-ES', 'es'];
    for (const lang of prefLangs) {
      const v = voices.find(
        (v) =>
          v.lang === lang ||
          v.lang.startsWith(lang) ||
          v.lang.replace('_', '-') === lang
      );
      if (v) return v;
    }
    return voices.find((v) => v.lang.startsWith('es')) || null;
  }

  function loadVoices() {
    return new Promise((resolve) => {
      const voices = speechSynthesis.getVoices();
      if (voices.length > 0) return resolve(voices);
      speechSynthesis.addEventListener('voiceschanged', () => resolve(speechSynthesis.getVoices()), {
        once: true,
      });
      // safety fallback if voiceschanged never fires
      setTimeout(() => resolve(speechSynthesis.getVoices()), 1500);
    });
  }

  /* ─── Fonética española para términos ingleses ───────────────────────────
   * El texto del subtítulo se muestra sin cambios.
   * Solo el texto que se envía a speechSynthesis pasa por phonetize().
   * ──────────────────────────────────────────────────────────────────────── */
  function phonetize(text) {
    return text
      // Siglas leídas letra por letra
      .replace(/\bAI\b/g, 'ei ai')
      .replace(/\bIA\b/g, 'i a')               // por si queda alguna
      .replace(/\bSDLC\b/g, 'es di el si')
      .replace(/\bMCP\b/g, 'em si pi')
      .replace(/\bPR\b/g, 'pi ar')
      .replace(/\bUI\b/g, 'iu ai')
      .replace(/\bCVs?\b/g, 'ce ves')
      // Palabras compuestas / marcas
      .replace(/\bGenAI\b/gi, 'Yén ei ai')
      .replace(/\bWorGenAIs?\b/gi, 'Wor Yén ei ais')
      .replace(/\bHackathon\b/gi, 'jákaton')
      .replace(/\bGitHub\b/gi, 'Guít jab')
      .replace(/\bPlaywright\b/gi, 'Pléi rait')
      .replace(/\bDevOps\b/gi, 'Dev ops')
      .replace(/\bPull Requests?\b/gi, 'pul rikuest')
      .replace(/\bPull Request\b/gi, 'pul rikuest')
      .replace(/\bCopilot\b/gi, 'Kóupailot')
      .replace(/\bFigma\b/gi, 'Figma')           // suena bien igual
      .replace(/\bAzure\b/gi, 'Éishur')
      .replace(/\bFoundry\b/gi, 'Fáundri')
      .replace(/\bgrok\b/gi, 'grok')             // suena bien igual
      .replace(/\bbacklog\b/gi, 'báklok')
      .replace(/\bbackend\b/gi, 'bákend')
      .replace(/\bfrontend\b/gi, 'fróntend')
      .replace(/\bscore\b/gi, 'escor')
      .replace(/\bskills?\b/gi, 'esquils')
      .replace(/\bmatching\b/gi, 'máching')
      .replace(/\brecruiter\b/gi, 'rekrúter')
      .replace(/\bpool\b/gi, 'pul')
      .replace(/\bsprint\b/gi, 'sprint')
      .replace(/\bfeature\b/gi, 'fíchur')
      .replace(/\bfeatures\b/gi, 'fíchurs')
      .replace(/\bprompt files?\b/gi, 'prompt fails')
      .replace(/\bchat mode\b/gi, 'chat mod')
      .replace(/\bruntime\b/gi, 'rántaim')
      .replace(/\bmyTalent\b/gi, 'mai tálent')
      .replace(/\bagent\b/gi, 'eidchent');
  }

  function speak(label, text) {
    return new Promise((resolve) => {
      showSubtitle(label, text);           // subtítulo con texto original
      speechSynthesis.cancel();

      const voice = pickVoice();
      const utt = new SpeechSynthesisUtterance(phonetize(text));  // audio fonético
      utt.lang = voice ? voice.lang : 'es-AR';
      utt.rate = 1.05;
      utt.pitch = 1.0;
      utt.volume = 1.0;
      if (voice) utt.voice = voice;

      // Chrome bug: keep-alive para tabs en background
      const keepAlive = setInterval(() => {
        if (!speechSynthesis.speaking) clearInterval(keepAlive);
        else { speechSynthesis.pause(); speechSynthesis.resume(); }
      }, 12000);

      utt.onend = () => { clearInterval(keepAlive); resolve(); };
      utt.onerror = () => { clearInterval(keepAlive); resolve(); };

      speechSynthesis.speak(utt);
    });
  }

  function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /* ─── Bucle principal ────────────────────────────────────────────────────── */
  async function run() {
    await loadVoices();
    await delay(1200); // pequeño respiro inicial

    for (const slide of SLIDES) {
      const el = document.getElementById(slide.id);

      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        await delay(700); // deja terminar el scroll
      }

      await speak(slide.label, slide.text);
      await delay(slide.pauseMs);
    }

    hideSubtitle();
    showBackButton();
  }

  /* ─── Botón "Volver a AI Journey" ────────────────────────────────────────── */
  function showBackButton() {
    const btn = document.createElement('button');
    btn.textContent = '← Volver a AI Journey';
    Object.assign(btn.style, {
      position: 'fixed',
      bottom: '28px',
      left: '50%',
      transform: 'translateX(-50%) scale(0.9)',
      zIndex: '99999',
      background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)',
      color: '#ffffff',
      border: 'none',
      borderRadius: '12px',
      padding: '12px 28px',
      fontSize: '15px',
      fontWeight: '600',
      fontFamily: "'Segoe UI', system-ui, sans-serif",
      cursor: 'pointer',
      boxShadow: '0 4px 20px rgba(109,90,230,0.5)',
      opacity: '0',
      transition: 'opacity 0.6s ease, transform 0.4s ease',
    });
    btn.addEventListener('mouseenter', () => {
      btn.style.opacity = '0.9';
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.opacity = '1';
    });
    btn.addEventListener('click', () => {
      // Vuelve a la app en la pestaña original si existe, sino abre
      const origin = window.location.origin; // e.g. http://localhost:5173
      window.open(origin + '/ai-journey', '_blank');
    });
    document.body.appendChild(btn);
    // fade-in con pequeño retraso para que se vea el efecto
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        btn.style.opacity = '1';
        btn.style.transform = 'translateX(-50%) scale(1)';
      });
    });
  }

  /* ─── Arranque ───────────────────────────────────────────────────────────── */
  if (document.readyState === 'complete') {
    run();
  } else {
    window.addEventListener('load', run, { once: true });
  }
})();
