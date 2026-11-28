/* RAOUF & FERIEL — GLITTER REVEAL EXPERIENCE V3 */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const opening = $('opening');
  const invitation = $('invitation');
  const micButton = $('micButton');
  const micButtonText = $('micButtonText');
  const micStatus = $('micStatus');
  const micLevel = $('micLevel');
  const tapButton = $('tapButton');
  const replayButton = $('replayButton');
  const glitterCanvas = $('glitterCanvas');
  const celebrationCanvas = $('celebrationCanvas');
  const ambientCanvas = $('ambientCanvas');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const EVENT = {
    title: 'Mariage de Raouf & Feriel',
    start: '2026-12-24T15:00:00+01:00',
    end: '2026-12-24T20:00:00+01:00',
    venue: 'Salle de Dîner El Mouncef',
    address: 'M3V4+JQ4, N1, Gué de Constantine, Alger, Algérie',
    map: 'https://maps.app.goo.gl/e3GsgKrofQWpWDhR7'
  };

  let revealed = false;
  let audioContext = null;
  let microphoneStream = null;
  let analyser = null;
  let micFrame = 0;
  let loudSince = 0;
  let noiseSamples = [];
  let noiseFloor = 0.025;
  let glitterFrame = 0;
  let ambientFrame = 0;
  let celebrationFrame = 0;
  let glitterParticles = [];
  let ambientParticles = [];
  let celebrationParticles = [];

  function fitCanvas(canvas, ctx) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.65);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { width: rect.width, height: rect.height };
  }

  function makeGlitter() {
    const ctx = glitterCanvas.getContext('2d');
    const { width, height } = fitCanvas(glitterCanvas, ctx);
    const count = Math.min(390, Math.max(220, Math.round(width * height / 1450)));
    glitterParticles = Array.from({ length: count }, (_, i) => {
      const large = i % 9 === 0;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: large ? 1.5 + Math.random() * 2.5 : .35 + Math.random() * 1.35,
        phase: Math.random() * Math.PI * 2,
        speed: .45 + Math.random() * 1.55,
        drift: (Math.random() - .5) * .16,
        alpha: .22 + Math.random() * .72,
        large,
        hue: Math.random() > .84 ? 350 : (Math.random() > .45 ? 42 : 28)
      };
    });
  }

  function drawStar(ctx, x, y, r, alpha, rotation = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.globalAlpha = alpha;
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 5);
    glow.addColorStop(0, 'rgba(255,249,224,.95)');
    glow.addColorStop(.15, 'rgba(255,224,167,.7)');
    glow.addColorStop(1, 'rgba(255,184,120,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, r * 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,239,202,.95)';
    ctx.lineWidth = Math.max(.45, r * .25);
    ctx.beginPath(); ctx.moveTo(-r * 2.8, 0); ctx.lineTo(r * 2.8, 0); ctx.moveTo(0, -r * 2.8); ctx.lineTo(0, r * 2.8); ctx.stroke();
    ctx.restore();
  }

  function animateGlitter() {
    const ctx = glitterCanvas.getContext('2d');
    const rect = glitterCanvas.getBoundingClientRect();
    const width = rect.width; const height = rect.height;
    ctx.clearRect(0, 0, width, height);
    const t = performance.now() * .001;
    for (const p of glitterParticles) {
      p.y += p.speed * .12;
      p.x += p.drift;
      if (p.y > height + 5) { p.y = -5; p.x = Math.random() * width; }
      if (p.x < -5) p.x = width + 5;
      if (p.x > width + 5) p.x = -5;
      const pulse = .28 + .72 * ((Math.sin(t * (1.05 + p.speed * .45) + p.phase) + 1) / 2);
      ctx.save();
      ctx.globalAlpha = p.alpha * pulse;
      ctx.fillStyle = p.hue === 350 ? '#ffb3c1' : (p.hue === 42 ? '#fff0bd' : '#f4c27d');
      ctx.shadowColor = p.hue === 350 ? '#ff8ca7' : '#ffe4a5';
      ctx.shadowBlur = p.large ? 13 : 5;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (p.large ? .8 + pulse * .55 : 1), 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (p.large && pulse > .82) drawStar(ctx, p.x, p.y, p.r * 1.55, (pulse - .82) * 4.5, p.phase);
    }
    // Fine falling glitter curtains create the dense sparkling veil from the reference.
    for (let i = 0; i < 16; i++) {
      const x = (i * width / 16 + Math.sin(t * .38 + i) * 15) % width;
      const y = (t * (19 + (i % 5) * 7) + i * 83) % (height + 80) - 40;
      const h = 18 + (i % 4) * 13;
      const grad = ctx.createLinearGradient(x, y - h, x, y + h);
      grad.addColorStop(0, 'rgba(255,218,151,0)');
      grad.addColorStop(.5, 'rgba(255,220,164,.22)');
      grad.addColorStop(1, 'rgba(255,218,151,0)');
      ctx.strokeStyle = grad; ctx.lineWidth = i % 3 === 0 ? 1.25 : .6;
      ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + Math.sin(t + i) * 2, y + h); ctx.stroke();
    }
    glitterFrame = requestAnimationFrame(animateGlitter);
  }

  function makeAmbient() {
    if (!ambientCanvas) return;
    const ctx = ambientCanvas.getContext('2d');
    const { width, height } = fitCanvas(ambientCanvas, ctx);
    ambientParticles = Array.from({ length: 45 }, () => ({
      x: Math.random() * width, y: Math.random() * height,
      r: 1 + Math.random() * 2.4, phase: Math.random() * 6.28,
      speed: .12 + Math.random() * .28, drift: (Math.random() - .5) * .16
    }));
  }

  function animateAmbient() {
    if (!ambientCanvas || invitation.hidden) return;
    const ctx = ambientCanvas.getContext('2d');
    const rect = ambientCanvas.getBoundingClientRect();
    const w = rect.width; const h = rect.height; const t = performance.now() * .001;
    ctx.clearRect(0, 0, w, h);
    for (const p of ambientParticles) {
      p.y -= p.speed; p.x += p.drift;
      if (p.y < -8) { p.y = h + 8; p.x = Math.random() * w; }
      const a = .16 + ((Math.sin(t + p.phase) + 1) / 2) * .22;
      ctx.fillStyle = `rgba(185,139,82,${a})`;
      ctx.shadowBlur = 9; ctx.shadowColor = 'rgba(200,157,103,.4)';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ambientFrame = requestAnimationFrame(animateAmbient);
  }

  function burstCelebration() {
    const ctx = celebrationCanvas.getContext('2d');
    const { width, height } = fitCanvas(celebrationCanvas, ctx);
    celebrationParticles = [];
    const origins = [ [width * .18, height * .29], [width * .82, height * .3], [width * .5, height * .12] ];
    origins.forEach(([x, y], burstIndex) => {
      for (let i = 0; i < 82; i++) {
        const angle = Math.random() * Math.PI * 2;
        const velocity = 1.1 + Math.random() * 4.8;
        celebrationParticles.push({ x, y, vx: Math.cos(angle) * velocity, vy: Math.sin(angle) * velocity, life: 1, decay: .008 + Math.random() * .012, size: .9 + Math.random() * 2.2, hue: Math.random() > .25 ? 42 : 350, spin: Math.random() * 6.28, type: burstIndex });
      }
    });
    cancelAnimationFrame(celebrationFrame);
    function frame() {
      ctx.clearRect(0, 0, width, height);
      celebrationParticles = celebrationParticles.filter(p => p.life > 0);
      for (const p of celebrationParticles) {
        p.x += p.vx; p.y += p.vy; p.vy += .018; p.vx *= .992; p.life -= p.decay; p.spin += .06;
        ctx.save(); ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y); ctx.rotate(p.spin);
        ctx.fillStyle = p.hue === 42 ? '#f6d18d' : '#e9a0b0';
        ctx.shadowBlur = 10; ctx.shadowColor = ctx.fillStyle;
        ctx.fillRect(-p.size / 2, -p.size * 2, p.size, p.size * 4);
        ctx.restore();
      }
      if (celebrationParticles.length) celebrationFrame = requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, width, height);
    }
    frame();
  }

  function stopMicrophone() {
    if (micFrame) cancelAnimationFrame(micFrame);
    micFrame = 0;
    if (microphoneStream) microphoneStream.getTracks().forEach(track => track.stop());
    microphoneStream = null; analyser = null;
    if (audioContext && audioContext.state !== 'closed') audioContext.close().catch(() => {});
    audioContext = null;
    if (micLevel) micLevel.style.width = '0%';
  }

  function revealInvitation() {
    if (revealed) return;
    revealed = true;
    stopMicrophone();
    opening.classList.add('is-opening');
    invitation.hidden = false;
    window.setTimeout(() => {
      opening.hidden = true;
      requestAnimationFrame(() => invitation.classList.add('visible'));
      makeAmbient();
      if (!reduceMotion) animateAmbient();
      observeSections();
      burstCelebration();
      updateCountdown();
    }, 450);
  }

  async function enableMicrophone() {
    if (!navigator.mediaDevices?.getUserMedia) {
      micStatus.textContent = 'Le microphone n’est pas disponible dans ce navigateur. Utilisez le bouton de révélation. · الميكروفون غير متاح، اضغطوا للكشف.';
      return;
    }
    micButton.disabled = true;
    micButtonText.textContent = 'Préparation du microphone…';
    micStatus.textContent = 'Autorisez le microphone, puis soufflez doucement vers les paillettes. · اسمحوا بالميكروفون ثم انفخوا بلطف.';
    try {
      microphoneStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) throw new Error('AudioContext unavailable');
      audioContext = new AudioContextClass();
      await audioContext.resume();
      const source = audioContext.createMediaStreamSource(microphoneStream);
      analyser = audioContext.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      const data = new Uint8Array(analyser.fftSize);
      const startedAt = performance.now();
      noiseSamples = []; loudSince = 0;
      micButtonText.textContent = 'Soufflez maintenant…';
      micStatus.textContent = 'Écoute locale uniquement. Le son n’est ni enregistré ni envoyé. · لا يتم تسجيل الصوت.';
      const listen = () => {
        if (!analyser || revealed) return;
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) { const v = (data[i] - 128) / 128; sum += v * v; }
        const rms = Math.sqrt(sum / data.length);
        if (performance.now() - startedAt < 1100) noiseSamples.push(rms);
        else if (noiseSamples.length) { noiseFloor = noiseSamples.reduce((a, b) => a + b, 0) / noiseSamples.length; noiseSamples = []; }
        const threshold = Math.min(.22, Math.max(.065, noiseFloor * 2.05));
        if (micLevel) micLevel.style.width = `${Math.min(100, rms * 480)}%`;
        if (rms > threshold && performance.now() - startedAt > 900) {
          if (!loudSince) loudSince = performance.now();
          if (performance.now() - loudSince > 190) { revealInvitation(); return; }
        } else loudSince = 0;
        micFrame = requestAnimationFrame(listen);
      };
      listen();
    } catch (error) {
      stopMicrophone();
      micButton.disabled = false;
      micButtonText.textContent = 'Réessayer le microphone';
      micStatus.textContent = 'Autorisation microphone indisponible. Vous pouvez simplement toucher le bouton de révélation. · يمكنكم الضغط للكشف عن الدعوة.';
    }
  }

  function observeSections() {
    const items = document.querySelectorAll('.reveal-on-scroll');
    if (!('IntersectionObserver' in window) || reduceMotion) {
      items.forEach(item => item.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); obs.unobserve(entry.target); }
      });
    }, { threshold: .12, rootMargin: '0px 0px -35px 0px' });
    items.forEach(item => observer.observe(item));
  }

  function updateCountdown() {
    const target = new Date(EVENT.start).getTime();
    const now = Date.now();
    let remaining = target - now;
    if (remaining <= 0) {
      $('days').textContent = '00'; $('hours').textContent = '00'; $('minutes').textContent = '00'; $('seconds').textContent = '00';
      $('countdownNote').textContent = 'La journée que nous attendions est arrivée. · حلّ اليوم المنتظر';
      return;
    }
    const day = 86400000, hour = 3600000, minute = 60000;
    const days = Math.floor(remaining / day); remaining %= day;
    const hours = Math.floor(remaining / hour); remaining %= hour;
    const minutes = Math.floor(remaining / minute); remaining %= minute;
    const seconds = Math.floor(remaining / 1000);
    $('days').textContent = String(days).padStart(2, '0');
    $('hours').textContent = String(hours).padStart(2, '0');
    $('minutes').textContent = String(minutes).padStart(2, '0');
    $('seconds').textContent = String(seconds).padStart(2, '0');
  }

  function downloadCalendar() {
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Raouf and Feriel//Wedding Invitation//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VEVENT', 'UID:raouf-feriel-wedding-20261224@invitation',
      'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''),
      'DTSTART;TZID=Africa/Algiers:20261224T150000', 'DTEND;TZID=Africa/Algiers:20261224T200000',
      'SUMMARY:Mariage de Raouf & Feriel',
      'LOCATION:Salle de Dîner El Mouncef, M3V4+JQ4, N1, Gué de Constantine, Alger, Algérie',
      'DESCRIPTION:Nous serons heureux de vous retrouver. Itinéraire: https://maps.app.goo.gl/e3GsgKrofQWpWDhR7',
      'URL:https://maps.app.goo.gl/e3GsgKrofQWpWDhR7', 'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'Mariage-Raouf-Feriel-24-12-2026.ics';
    document.body.appendChild(a); a.click(); a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function replay() {
    stopMicrophone();
    cancelAnimationFrame(ambientFrame);
    cancelAnimationFrame(celebrationFrame);
    revealed = false;
    invitation.classList.remove('visible');
    invitation.hidden = true;
    opening.hidden = false;
    opening.classList.remove('is-opening');
    micButton.disabled = false;
    micButtonText.textContent = 'Activer le souffle';
    micStatus.textContent = 'Le son est analysé sur votre téléphone, sans enregistrement. · لا يتم تسجيل الصوت أو إرساله.';
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  // Initialize the canvases only once the layout is measurable.
  function init() {
    const ctx = glitterCanvas.getContext('2d');
    fitCanvas(glitterCanvas, ctx);
    makeGlitter();
    if (!reduceMotion) animateGlitter();
    $('calendarButton').addEventListener('click', downloadCalendar);
    micButton.addEventListener('click', enableMicrophone);
    tapButton.addEventListener('click', revealInvitation);
    replayButton.addEventListener('click', replay);
    updateCountdown();
    window.setInterval(() => { if (revealed) updateCountdown(); }, 1000);
    window.addEventListener('resize', () => {
      makeGlitter();
      if (!invitation.hidden) makeAmbient();
    }, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { cancelAnimationFrame(glitterFrame); cancelAnimationFrame(ambientFrame); }
      else if (!revealed && !reduceMotion) animateGlitter();
      else if (revealed && !reduceMotion) animateAmbient();
    });
  }
  init();
})();
