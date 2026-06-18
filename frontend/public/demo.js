/**
 * demo.js — Narración automática que recorre la UI de Match myTalent.
 * Se activa cuando la URL contiene el parámetro ?demo=1.
 * Misma voz, mismo sistema de subtítulos y misma velocidad que autoplay.js.
 * Duración objetivo: ~4 min 30 seg.
 *
 * Flujo:
 *   1 · Dashboard + Hook de apertura
 *   2 · Insights estratégicos (grok-4.3)
 *   3 · Pool de Talento (filtros + búsqueda por voz)
 *   4 · Búsqueda conversacional con IA
 *   5 · Perfil del talento + guía de entrevista
 *   6 · Posiciones — crear con lenguaje natural
 *   7 · Detector de sesgo (Responsible AI)
 *   8 · AI Match — el corazón de la plataforma
 *   9 · Asistente agéntico — function calling en vivo
 *  10 · AI Journey — cierre con valor de negocio
 */
(function () {
  'use strict';

  if (!new URLSearchParams(window.location.search).has('demo')) return;

  /* ─── Subtítulo (top bar, igual que autoplay.js) ─────────────────────────── */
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

  /* ─── Voz (idéntica a autoplay.js) ──────────────────────────────────────── */
  function pickVoice() {
    const voices = speechSynthesis.getVoices();
    const preferredNames = [
      'Microsoft Tomas Online (Natural) - Spanish (Argentina)',
      'Microsoft Tomas - Spanish (Argentina)',
      'Microsoft Tomas Online - Spanish (Argentina)',
      'Microsoft Valentina Online (Natural) - Spanish (Argentina)',
      'Microsoft Valentina - Spanish (Argentina)',
      'Google español de Estados Unidos',
    ];
    for (const name of preferredNames) {
      const v = voices.find((v) => v.name === name);
      if (v) return v;
    }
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
      speechSynthesis.addEventListener(
        'voiceschanged',
        () => resolve(speechSynthesis.getVoices()),
        { once: true }
      );
      setTimeout(() => resolve(speechSynthesis.getVoices()), 1500);
    });
  }

  /* ─── Fonética española para términos ingleses ───────────────────────────── */
  function phonetize(text) {
    return text
      .replace(/\bAI\b/g, 'ei ai')
      .replace(/\bIA\b/g, 'i a')
      .replace(/\bSDLC\b/g, 'es di el si')
      .replace(/\bUI\b/g, 'iu ai')
      .replace(/\bCVs?\b/g, 'ce ves')
      .replace(/\bPDF\b/g, 'pe de efe')
      .replace(/\bgrok-4\.3\b/gi, 'grok cuatro punto tres')
      .replace(/\bgrok\b/gi, 'grok')
      .replace(/\b\.NET\b/g, 'dotnet')
      .replace(/\bSQL Server\b/gi, 'Ese kiu el server')
      .replace(/\bSQL\b/g, 'ese kiu el')
      .replace(/\bAzure\b/gi, 'Éishur')
      .replace(/\bFoundry\b/gi, 'Fáundri')
      .replace(/\bWorGenAIs?\b/gi, 'Wor Yén ei ais')
      .replace(/\bGenAI\b/gi, 'Yén ei ai')
      .replace(/\bHackathon\b/gi, 'jákaton')
      .replace(/\bPlaywright\b/gi, 'Pléi rait')
      .replace(/\bDevOps\b/gi, 'Dev ops')
      .replace(/\bFigma\b/gi, 'Figma')
      .replace(/\bCopilot\b/gi, 'Kóupailot')
      .replace(/\bGitHub\b/gi, 'Guít jab')
      .replace(/\bbacklog\b/gi, 'báklok')
      .replace(/\bbackend\b/gi, 'bákend')
      .replace(/\bfrontend\b/gi, 'fróntend')
      .replace(/\bscore\b/gi, 'escor')
      .replace(/\bscores\b/gi, 'escors')
      .replace(/\bskills?\b/gi, 'esquils')
      .replace(/\bmatching\b/gi, 'máching')
      .replace(/\brecruiter\b/gi, 'rekrúter')
      .replace(/\brecruiting\b/gi, 'rekrúting')
      .replace(/\bpool\b/gi, 'pul')
      .replace(/\bfeatures?\b/gi, 'fíchurs')
      .replace(/\bruntime\b/gi, 'rántaim')
      .replace(/\bmyTalent\b/gi, 'mai tálent')
      .replace(/\bfunction.?calling\b/gi, 'fánkchon kóling')
      .replace(/\bsenior\b/gi, 'sénior')
      .replace(/\bseniority\b/gi, 'senioriti')
      .replace(/\bprompt\b/gi, 'prómt');
  }

  function speak(label, text) {
    return new Promise((resolve) => {
      showSubtitle(label, text);
      speechSynthesis.cancel();

      const voice = pickVoice();
      const utt = new SpeechSynthesisUtterance(phonetize(text));
      utt.lang = voice ? voice.lang : 'es-AR';
      utt.rate = 1.15;
      utt.pitch = 1.0;
      utt.volume = 1.0;
      if (voice) utt.voice = voice;

      const keepAlive = setInterval(() => {
        if (!speechSynthesis.speaking) clearInterval(keepAlive);
        else {
          speechSynthesis.pause();
          speechSynthesis.resume();
        }
      }, 12000);

      utt.onend = () => {
        clearInterval(keepAlive);
        resolve();
      };
      utt.onerror = () => {
        clearInterval(keepAlive);
        resolve();
      };

      speechSynthesis.speak(utt);
    });
  }

  function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /* ─── Navegación SPA (React Router v6 BrowserRouter) ────────────────────── */
  function navigateTo(path) {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }));
  }

  /* ─── Esperar elemento en el DOM ─────────────────────────────────────────── */
  function waitFor(selector, timeout) {
    timeout = timeout || 12000;
    return new Promise(function (resolve, reject) {
      var el = document.querySelector(selector);
      if (el) return resolve(el);
      var interval = setInterval(function () {
        var found = document.querySelector(selector);
        if (found) {
          clearInterval(interval);
          clearTimeout(bail);
          resolve(found);
        }
      }, 250);
      var bail = setTimeout(function () {
        clearInterval(interval);
        reject(new Error('waitFor timeout: ' + selector));
      }, timeout);
    });
  }

  /* ─── Buscar y hacer click en botón por texto ────────────────────────────── */
  async function clickButtonByText(text, timeout) {
    timeout = timeout || 8000;
    var start = Date.now();
    while (Date.now() - start < timeout) {
      var btn = Array.from(document.querySelectorAll('button')).find(function (b) {
        return !b.disabled && b.textContent.includes(text);
      });
      if (btn) {
        btn.click();
        return true;
      }
      await delay(300);
    }
    return false;
  }

  /* ─── Setear valor en input controlado por React ─────────────────────────── */
  function setReactValue(el, value) {
    var proto =
      el.tagName === 'TEXTAREA'
        ? window.HTMLTextAreaElement.prototype
        : window.HTMLInputElement.prototype;
    var nativeSetter = Object.getOwnPropertyDescriptor(proto, 'value').set;
    nativeSetter.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /* ─── API helpers ────────────────────────────────────────────────────────── */
  async function apiFetch(path) {
    try {
      var token = localStorage.getItem('token');
      var res = await fetch(path, {
        headers: { Authorization: 'Bearer ' + token },
      });
      return await res.json();
    } catch (_) {
      return null;
    }
  }

  /* ─── Botón "Volver a AI Journey" al finalizar ───────────────────────────── */
  function showBackButton() {
    var btn = document.createElement('button');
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
    btn.addEventListener('click', function () {
      window.location.href = window.location.origin + '/ai-journey';
    });
    document.body.appendChild(btn);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        btn.style.opacity = '1';
        btn.style.transform = 'translateX(-50%) scale(1)';
      });
    });
  }

  /* ─── Demo principal ─────────────────────────────────────────────────────── */
  async function run() {
    await loadVoices();
    await delay(1000); // respiro inicial

    // Verificar autenticación
    if (!localStorage.getItem('token')) {
      showSubtitle('Demo', 'Iniciá sesión en la aplicación antes de lanzar la demo.');
      return;
    }

    // Pre-fetch de IDs en paralelo (no bloquea el inicio de la narración)
    var prefetchPromise = Promise.all([
      apiFetch('/api/positions?status=open').then(function (d) {
        var arr = d && (d.data || d);
        return Array.isArray(arr) ? (arr[0] ? arr[0].id : null) : null;
      }),
      apiFetch('/api/talents?status=available').then(function (d) {
        var arr = d && (d.data || d);
        return Array.isArray(arr) ? (arr[0] ? arr[0].id : null) : null;
      }),
    ]);

    /* ── 1 · Dashboard — Hook de apertura ──────────────────────────────────── */
    navigateTo('/');
    await waitFor('[data-testid="talent-card"]', 8000).catch(function () {});
    await delay(600);
    await speak(
      '1 · Dashboard',
      'Lo que están por ver lo narra un agente de inteligencia artificial. ' +
        'Y no es casualidad: Match myTalent es una plataforma donde la IA no es un agregado, ' +
        'atraviesa todo el ciclo de reclutamiento — de la ingesta del CV al match, ' +
        'de la posición a la decisión final. ' +
        'Arrancamos en el dashboard: pool de talento, posiciones abiertas e insights estratégicos. ' +
        'Generamos los insights ahora mismo.'
    );
    await delay(400);

    /* ── 2 · Insights estratégicos del pool ─────────────────────────────────── */
    await clickButtonByText('Generar insights');
    await delay(400);
    await speak(
      '2 · Insights — grok-4.3',
      'grok-4.3 vía Azure AI Foundry analiza el pool frente a la demanda actual. ' +
        'Detecta gaps de skills con severidad, identifica las fortalezas del equipo ' +
        'y recomienda acciones concretas de contratación. ' +
        'No un reporte más — datos que se convierten en decisiones de negocio. ' +
        'Mientras el modelo procesa, recorramos el resto de la plataforma.'
    );
    await delay(700);

    /* ── 3 · Pool de Talento ────────────────────────────────────────────────── */
    navigateTo('/talent');
    await waitFor('[data-testid="talent-page-title"]', 8000).catch(function () {});
    await delay(600);
    await speak(
      '3 · Talento',
      'El pool: perfiles internos y externos con skills, seniority y disponibilidad. ' +
        'Hay filtros clásicos, pero la potencia real está en la búsqueda en lenguaje natural. ' +
        'Describís quién necesitás en español y la IA interpreta la consulta. ' +
        'Incluso por voz: activás el micrófono y hablás directamente. ' +
        '"Senior de React disponible." ' +
        'Sin formularios, sin filtros manuales. ' +
        'Y para cargar talento nuevo: pegás un CV o subís un PDF ' +
        'y grok-4.3 extrae nombre, skills y seniority automáticamente. ' +
        'El pool crece sin trabajo manual.'
    );
    await delay(500);

    /* ── 4 · Búsqueda conversacional (via URL param → useEffect de TalentPage) */
    navigateTo('/talent?ai=senior%20de%20React%20disponible');
    await delay(400);
    await speak(
      '4 · Búsqueda IA',
      'La búsqueda está corriendo en este momento. ' +
        'grok-4.3 interpreta la consulta, recorre el pool y devuelve los perfiles relevantes ' +
        'con su justificación de relevancia. ' +
        'Vamos al detalle de uno de esos perfiles.'
    );
    await delay(1600);

    /* ── 5 · Detalle del talento + guía de entrevista ───────────────────────── */
    var ids = await prefetchPromise;
    var positionId = ids[0];
    var talentId = ids[1];

    if (talentId) {
      navigateTo('/talent/' + talentId);
      await waitFor('.rounded-2xl', 6000).catch(function () {});
      await delay(700);
    }
    await speak(
      '5 · Perfil del talento',
      'El perfil muestra skills con nivel de expertise, seniority, origen y disponibilidad. ' +
        'Y con un solo click, la inteligencia artificial genera una guía de entrevista personalizada: ' +
        'preguntas específicas por área de conocimiento, señales de alerta a detectar ' +
        'y áreas de mejora propuestas para este candidato en particular. ' +
        'No un cuestionario genérico — una guía diseñada exclusivamente para esta persona.'
    );
    await delay(700);

    /* ── 6 · Posiciones — Crear con lenguaje natural ────────────────────────── */
    var aiDesc =
      'Necesito un senior de .NET con SQL Server para liderar la migración a Azure de nuestra plataforma core';
    navigateTo('/positions?nueva=1&desc=' + encodeURIComponent(aiDesc));
    await waitFor('[data-testid="positions-page-title"]', 8000).catch(function () {});
    await delay(800);
    await speak(
      '6 · Posiciones',
      'En posiciones, crear una vacante no requiere completar un formulario a mano. ' +
        'Describimos el rol en lenguaje natural: ' +
        '"Necesito un senior de .NET con SQL Server para liderar la migración a Azure." ' +
        'La IA extrae el título, las skills requeridas y arma la descripción estructurada. ' +
        'Y acá entra un diferencial de madurez que nos distingue: el detector de sesgo.'
    );
    await delay(800);

    /* ── 7 · Detector de sesgo — Responsible AI ─────────────────────────────── */
    await clickButtonByText('Revisar sesgo').catch(function () {});
    await speak(
      '7 · Responsible AI — Sesgo',
      'Responsible AI en acción. ' +
        'El detector de sesgo analiza la descripción del puesto, ' +
        'detecta lenguaje excluyente, propone reemplazos inclusivos con explicación ' +
        'y asigna un score de inclusividad al texto. ' +
        'grok-4.3 cuida que el proceso de selección sea justo desde el punto de partida. ' +
        'Esto es lo que diferencia una plataforma de recruiting seria ' +
        'de un simple buscador de palabras clave.'
    );
    await delay(900);

    /* ── 8 · AI Match — el corazón ──────────────────────────────────────────── */
    if (positionId) {
      navigateTo('/positions/' + positionId + '/match');
      await waitFor('[data-testid="match-page-title"]', 8000).catch(function () {});
      await delay(700);
      await clickButtonByText('Buscar candidatos').catch(function () {});
    }
    await speak(
      '8 · AI Match',
      'El corazón de la plataforma: AI Match. ' +
        'grok-4.3 evalúa todo el pool disponible y rankea candidatos para esta posición. ' +
        'Cada candidato llega con su score de compatibilidad, ' +
        'la justificación detallada de por qué califica, ' +
        'los gaps críticos que faltan cubrir y las señales de riesgo a considerar. ' +
        'No es una caja negra — es un match completamente explicable. ' +
        'El recruiter entiende exactamente por qué cada candidato entra o no. ' +
        'Al confirmar el candidato ideal, la posición queda cubierta automáticamente.'
    );
    await delay(1200);

    /* ── 9 · Asistente agéntico — el momento estrella ───────────────────────── */
    // Abrir el chat widget FAB
    var fab = document.querySelector('button[aria-label="Abrir asistente de talento"]');
    if (fab) fab.click();
    await delay(700);

    // Cambiar a modo Agente
    await clickButtonByText('Agente', 3000).catch(function () {});
    await delay(400);

    // Escribir el comando en el input del chat
    var chatInput = document.querySelector('#chat-input');
    if (chatInput) {
      setReactValue(chatInput, 'creá una posición para un .NET senior con SQL Server');
    }
    await delay(300);

    // Iniciar narración sin await — enviar el chat mientras se habla
    var narrationPromise = speak(
      '9 · Asistente agéntico',
      'Y esto es lo que más nos enorgullece: el asistente agéntico. ' +
        'No solo responde consultas — ejecuta acciones reales dentro de la aplicación. ' +
        'Le pedimos: "creá una posición para un .NET senior con SQL Server". ' +
        'Miren lo que pasa: el agente identifica la acción, ' +
        'navega a posiciones, abre el formulario y lo precompleta con la descripción. ' +
        'La app se mueve sola. ' +
        'Esto es function calling real con grok-4.3 vía Azure AI Foundry. ' +
        'Un agente de inteligencia artificial narrando una plataforma ' +
        'controlada por otro agente de inteligencia artificial.'
    );

    // Enviar el mensaje ~4 segundos después de que arrancó la narración
    await delay(4300);
    var submitBtn = document.querySelector('button[aria-label="Enviar mensaje"]');
    if (submitBtn && chatInput && chatInput.value.trim()) {
      submitBtn.click();
    }

    // Esperar que termine la narración del segmento 9
    await narrationPromise;
    await delay(2500);

    /* ── 10 · AI Journey — Cierre ────────────────────────────────────────────── */
    navigateTo('/ai-journey');
    await waitFor('[data-testid="ai-journey-title"]', 8000).catch(function () {});
    await delay(600);
    await speak(
      '10 · AI Journey — Cierre',
      'La IA no quedó solo en el producto final. ' +
        'La usamos en todo el SDLC: backlog con Azure DevOps, diseño desde Figma, ' +
        'componentes React generados desde el diseño, ' +
        'testing end-to-end con Playwright — y esta misma narración. ' +
        'Toda la evidencia está documentada acá, en AI Journey. ' +
        'Match myTalent convierte talento en decisiones de negocio. ' +
        'Equipo WorGenAIs, Hackathon GenAI 2026. Muchas gracias.'
    );
    await delay(1800);

    hideSubtitle();
    showBackButton();
  }

  /* ─── Arranque ───────────────────────────────────────────────────────────── */
  if (document.readyState === 'complete') {
    run();
  } else {
    window.addEventListener('load', run, { once: true });
  }
})();
