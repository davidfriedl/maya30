// =============================================================================
// Maya Nr. 30 · Der Podcast zum Magazin
// Audio player + synchronized freeze-on-pause SVG world animation
// =============================================================================
const CONFIG = {
  title: 'Maya – der Podcast zum Magazin',
  artist: 'Nele & David',
  album: 'Maya Nr. 30 · 18.12.2026',
  streamUrl: './maya30_podcast.m4a?v=20261208b',
  downloadUrl: './maya30_podcast.m4a?v=20261208b',
  downloadFilename: 'Maya_Nr30_Podcast.m4a',
  chaptersUrl: './chapters.json?v=20261208',
  coverUrl: './cover.png?v=2',
  storageKey: 'maya30_podcast_pos_v2'
};

(() => {
  const sheet = document.getElementById('sheet');
  const audio = document.getElementById('audio');
  const btnPlay = document.getElementById('btn-play');
  const btnBack = document.getElementById('btn-back');
  const btnFwd = document.getElementById('btn-fwd');
  const btnSpeed = document.getElementById('btn-speed');
  const seek = document.getElementById('seek');
  const chapterTicksEl = document.getElementById('chapter-ticks');
  const tCur = document.getElementById('t-cur');
  const tTotal = document.getElementById('t-total');
  const resumeBar = document.getElementById('resume-bar');
  const resumeText = document.getElementById('resume-text');
  const resumeBtn = document.getElementById('resume-btn');
  const statusEl = document.getElementById('player-status');
  const btnDownload = document.getElementById('btn-download');

  // Collapsible Chapter Overview elements
  const chDrawer = document.getElementById('chapter-drawer');
  const chTrigger = document.getElementById('chapter-trigger');
  const chBadge = document.getElementById('ch-badge');
  const chKickerText = document.getElementById('ch-kicker-text');
  const chTrigTitle = document.getElementById('ch-trig-title');
  const chTrigTime = document.getElementById('ch-trig-time');
  const chTimeline = document.getElementById('chapter-timeline');

  // ===========================================================================
  // Interactive Living Cover Animator
  // Single monotonic animTime clock: runs ONLY while audio is playing, freezes
  // at the exact sub-pixel frame on pause, and resumes seamlessly on play.
  // ===========================================================================
  const scene = {
    cloud: document.getElementById('cloud-actor'),
    cloud2: document.getElementById('cloud-actor-2'),
    bee: document.getElementById('bee-actor'),
    beeWingBack: document.getElementById('bee-wing-back'),
    beeWingFront: document.getElementById('bee-wing-front'),
    gerStem1: document.getElementById('ger-stem-1'),
    gerStem2: document.getElementById('ger-stem-2'),
    gerStem3: document.getElementById('ger-stem-3'),
    gerLeaves: document.getElementById('ger-leaves'),
    waves: document.getElementById('waves-actor'),
    waveL1: document.getElementById('wave-l1'),
    waveL2: document.getElementById('wave-l2'),
    waveR1: document.getElementById('wave-r1'),
    waveR2: document.getElementById('wave-r2'),
    cat: document.getElementById('cat-actor'),
    catSit: document.getElementById('cat-sit'),
    catWalk: document.getElementById('cat-walk'),
    catSitTail: document.getElementById('cat-sit-tail'),
    catSitEyesOpen: document.getElementById('cat-sit-eyes-open'),
    catSitEyesBlink: document.getElementById('cat-sit-eyes-blink'),
    catWalkTail: document.getElementById('cat-walk-tail'),
    catWalkHead: document.getElementById('cat-walk-head'),
    catLegFL: document.getElementById('cat-leg-fl'),
    catLegFR: document.getElementById('cat-leg-fr'),
    catLegBL: document.getElementById('cat-leg-bl'),
    catLegBR: document.getElementById('cat-leg-br')
  };

  let animTime = 0;
  let rafId = null;
  let lastFrameTs = 0;

  // Cat choreography loop across the meadow (starts immediately on Play after 0.15s)
  // Spot A: x=122 (right, initial cover position)
  // Spot B: x=54  (left-center, in front of the mountains)
  // Spot C: x=88  (center-right)
  const CAT_LOOP = [
    { type: 'walk', dur: 5.4, x0: 122, x1: 54 },
    { type: 'sit',  dur: 4.6, x: 54 },
    { type: 'walk', dur: 3.1, x0: 54,  x1: 88 },
    { type: 'sit',  dur: 4.4, x: 88 },
    { type: 'walk', dur: 3.1, x0: 88,  x1: 122 },
    { type: 'sit',  dur: 4.6, x: 122 }
  ];
  const CAT_LOOP_DUR = CAT_LOOP.reduce((acc, seg) => acc + seg.dur, 0);

  function meadowY(x) {
    const u = (x - 54) / (122 - 54); // 0 at left spot, 1 at right spot
    return 146.8 + u * 2.2 - Math.sin(u * Math.PI) * 0.5;
  }

  function easeInOut(u) {
    return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  }

  function renderScene(t) {
    // 1. Clouds: drift slowly across the horizon at slightly different parallax speeds
    if (scene.cloud) {
      const cloudSpan = 191.0;
      const cloudDx = (((t * 3.1) + 51.5) % cloudSpan) - 51.5;
      const cloudDy = Math.sin(t * 0.42) * 0.65;
      scene.cloud.setAttribute('transform', `translate(${cloudDx.toFixed(2)} ${cloudDy.toFixed(2)})`);
    }
    if (scene.cloud2) {
      const cloud2Span = 184.7;
      const cloud2Dx = (((t * 2.15) + 131.9) % cloud2Span) - 131.9;
      const cloud2Dy = (Math.sin(t * 0.36 + 1.4) - Math.sin(1.4)) * 0.55;
      scene.cloud2.setAttribute('transform', `translate(${cloud2Dx.toFixed(2)} ${cloud2Dy.toFixed(2)})`);
    }

    // 2. Bee: flies nose-first across sky, exits left edge, returns seamlessly on right
    if (scene.bee) {
      const beeMinX = -26.0;
      const beeMaxX = 157.5;
      const beeSpan = beeMaxX - beeMinX;
      const rawOffset = (54.0 - beeMinX - t * 17.0) % beeSpan;
      const beeX = ((rawOffset + beeSpan) % beeSpan) + beeMinX;
      const beeY = 72.0 + Math.sin(t * 2.5) * 2.5 + Math.sin(t * 1.15) * 1.1;
      const beeRot = -5.0 + (Math.sin(t * 2.5 + 0.5) - Math.sin(0.5)) * 5.2;
      scene.bee.setAttribute('transform', `translate(${beeX.toFixed(2)} ${beeY.toFixed(2)}) rotate(${beeRot.toFixed(2)}) scale(0.56)`);

      const flap = Math.sin(t * 26.0) * 16.0;
      if (scene.beeWingBack) scene.beeWingBack.setAttribute('transform', `rotate(${(-flap).toFixed(1)} -1.2 -2)`);
      if (scene.beeWingFront) scene.beeWingFront.setAttribute('transform', `rotate(${flap.toFixed(1)} 2.4 -2)`);
    }

    // 3. Geraniums: pot stays planted; stems & foliage sway slowly in the mountain breeze
    if (scene.gerStem1) {
      const ramp = Math.min(1, t / 1.0);
      const gust = 0.65 + 0.35 * Math.sin(t * 0.55);
      const a1 = ramp * gust * (8.5 * Math.sin(t * 1.25) + 2.4 * Math.sin(t * 2.0 + 0.4));
      const a2 = ramp * gust * (10.2 * Math.sin(t * 1.15 - 0.55) + 2.8 * Math.sin(t * 1.85 + 1.1));
      const a3 = ramp * gust * (8.0 * Math.sin(t * 1.35 - 1.1) + 2.2 * Math.sin(t * 2.15 + 1.7));
      const aL = ramp * gust * (2.6 * Math.sin(t * 1.2 - 0.3));
      scene.gerStem1.setAttribute('transform', `rotate(${a1.toFixed(2)} 10.2 -5.5)`);
      scene.gerStem2.setAttribute('transform', `rotate(${a2.toFixed(2)} 18.7 -7.5)`);
      scene.gerStem3.setAttribute('transform', `rotate(${a3.toFixed(2)} 26.5 -5.5)`);
      if (scene.gerLeaves) scene.gerLeaves.setAttribute('transform', `rotate(${aL.toFixed(2)} 17 2)`);
    }

    // 4. Sound waves around the pink headphones
    if (scene.waves) {
      const waveVis = Math.min(1, t / 0.45);
      scene.waves.setAttribute('opacity', waveVis.toFixed(2));
      const w1 = 0.35 + 0.6 * (0.5 + 0.5 * Math.sin(t * 3.8));
      const w2 = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(t * 3.8 - 1.05));
      if (scene.waveL1) scene.waveL1.setAttribute('opacity', w1.toFixed(2));
      if (scene.waveR1) scene.waveR1.setAttribute('opacity', w1.toFixed(2));
      if (scene.waveL2) scene.waveL2.setAttribute('opacity', w2.toFixed(2));
      if (scene.waveR2) scene.waveR2.setAttribute('opacity', w2.toFixed(2));
    }

    // 5. Cat: starts sitting at x=122; gets up right away on Play, wanders & rests in a loop
    if (scene.cat) {
      const startDelay = 0.15;
      if (t < startDelay) {
        scene.catSit.setAttribute('display', '');
        scene.catWalk.setAttribute('display', 'none');
        scene.cat.setAttribute('transform', 'translate(122 149) scale(0.42 0.42)');
        if (scene.catSitTail) scene.catSitTail.setAttribute('transform', '');
        if (scene.catSitEyesOpen) scene.catSitEyesOpen.setAttribute('display', '');
        if (scene.catSitEyesBlink) scene.catSitEyesBlink.setAttribute('display', 'none');
      } else {
        let lt = (t - startDelay) % CAT_LOOP_DUR;
        let seg = CAT_LOOP[0];
        for (let i = 0; i < CAT_LOOP.length; i++) {
          if (lt < CAT_LOOP[i].dur) {
            seg = CAT_LOOP[i];
            break;
          }
          lt -= CAT_LOOP[i].dur;
        }

        if (seg.type === 'walk') {
          const p = easeInOut(lt / seg.dur);
          const x = seg.x0 + (seg.x1 - seg.x0) * p;
          const dir = seg.x1 < seg.x0 ? 1 : -1; // catWalk faces LEFT at +scaleX, RIGHT at -scaleX
          const stride = t * 7.4;
          const bob = -Math.abs(Math.sin(stride)) * 0.55;
          const y = meadowY(x) + bob;

          scene.catSit.setAttribute('display', 'none');
          scene.catWalk.setAttribute('display', '');
          scene.cat.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${(0.42 * dir).toFixed(3)} 0.42)`);

          const swing = Math.sin(stride) * 20.0;
          if (scene.catLegFR) scene.catLegFR.setAttribute('transform', `rotate(${swing.toFixed(1)} -5.5 -10.5)`);
          if (scene.catLegBL) scene.catLegBL.setAttribute('transform', `rotate(${(swing * 0.9).toFixed(1)} 7.2 -10.5)`);
          if (scene.catLegFL) scene.catLegFL.setAttribute('transform', `rotate(${(-swing).toFixed(1)} -6.8 -10.5)`);
          if (scene.catLegBR) scene.catLegBR.setAttribute('transform', `rotate(${(-swing * 0.9).toFixed(1)} 8.6 -10.5)`);
          if (scene.catWalkTail) scene.catWalkTail.setAttribute('transform', `rotate(${(Math.sin(t * 4.2) * 10.0).toFixed(1)} 10.5 -15.5)`);
          if (scene.catWalkHead) scene.catWalkHead.setAttribute('transform', `rotate(${(Math.sin(stride) * 2.5).toFixed(1)} -10 -19)`);
        } else {
          // Resting cozily at this spot
          const y = meadowY(seg.x);
          scene.catSit.setAttribute('display', '');
          scene.catWalk.setAttribute('display', 'none');
          scene.cat.setAttribute('transform', `translate(${seg.x.toFixed(2)} ${y.toFixed(2)}) scale(0.42 0.42)`);

          const tailWag = Math.sin(lt * 2.2) * 8.0;
          if (scene.catSitTail) scene.catSitTail.setAttribute('transform', `rotate(${tailWag.toFixed(1)} 8 -2)`);

          // Cozy blink midway through resting
          const blinking = (lt > 1.75 && lt < 1.93) || (lt > 3.55 && lt < 3.72);
          if (scene.catSitEyesOpen) scene.catSitEyesOpen.setAttribute('display', blinking ? 'none' : '');
          if (scene.catSitEyesBlink) scene.catSitEyesBlink.setAttribute('display', blinking ? '' : 'none');
        }
      }
    }
  }

  function tickScene(ts) {
    if (!lastFrameTs) lastFrameTs = ts;
    const dt = Math.min(0.05, Math.max(0, (ts - lastFrameTs) / 1000));
    lastFrameTs = ts;
    animTime += dt;
    renderScene(animTime);
    rafId = requestAnimationFrame(tickScene);
  }

  function startScene() {
    if (rafId !== null) return;
    lastFrameTs = 0;
    rafId = requestAnimationFrame(tickScene);
  }

  function freezeScene() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    lastFrameTs = 0;
  }

  // Render exact initial static pose at t=0
  renderScene(0);

  // ===========================================================================
  // Collapsible Chapter Timeline Controller
  // Accepts chapters.json in either { chapters: [...] } or [...] format,
  // with start times as seconds (1165) or "MM:SS" / "H:MM:SS" strings.
  // ===========================================================================
  let chapters = [];
  let lastActiveChapterIdx = -1;
  let renderedTickDuration = 0;
  let pendingSeekSec = null;

  function applyPendingSeek() {
    if (pendingSeekSec === null) return;
    if (audio.readyState < 1 || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
    const target = Math.min(pendingSeekSec, Math.max(0, audio.duration - 0.2));
    pendingSeekSec = null;
    try {
      audio.currentTime = target;
    } catch (_) {}
  }

  function parseTimestampSec(val) {
    if (typeof val === 'number' && Number.isFinite(val)) return Math.max(0, val);
    if (typeof val !== 'string') return 0;
    const parts = val.trim().split(':').map(Number);
    if (parts.some((n) => !Number.isFinite(n))) return 0;
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return Math.max(0, parts[0] || 0);
  }

  function normalizeChapters(rawData) {
    const list = Array.isArray(rawData) ? rawData : (Array.isArray(rawData?.chapters) ? rawData.chapters : []);
    return list
      .map((item, idx) => {
        const start = parseTimestampSec(item.start_sec ?? item.start ?? item.time ?? 0);
        const title = String(item.title || `Kapitel ${idx + 1}`).trim();
        const sub = item.sub != null ? String(item.sub).trim() : (item.speaker && item.speaker !== 'Kapitel' ? String(item.speaker).trim() : '');
        const num = item.num != null ? String(item.num) : String(idx + 1);
        const kicker = item.kicker ? String(item.kicker) : '';
        return { start, title, sub, num, kicker };
      })
      .sort((a, b) => a.start - b.start);
  }

  function getActiveChapterIdx(curSec) {
    if (!chapters.length) return -1;
    let idx = 0;
    for (let i = 0; i < chapters.length; i++) {
      if (curSec >= chapters[i].start - 0.05) idx = i;
      else break;
    }
    return idx;
  }

  function renderChapterTimeline() {
    if (!chDrawer || !chTimeline) return;
    if (!chapters.length) {
      chDrawer.hidden = true;
      if (chapterTicksEl) {
        chapterTicksEl.innerHTML = '';
        chapterTicksEl.classList.remove('visible');
      }
      return;
    }

    chDrawer.hidden = false;
    chTimeline.innerHTML = '';

    chapters.forEach((ch, idx) => {
      const li = document.createElement('li');
      li.className = 'chapter-item';
      li.dataset.chIdx = String(idx);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chapter-row';
      btn.addEventListener('click', () => jumpToChapter(idx));

      const node = document.createElement('span');
      node.className = 'tl-node';
      node.textContent = ch.num;

      const body = document.createElement('span');
      body.className = 'tl-body';

      const titleEl = document.createElement('span');
      titleEl.className = 'tl-title';
      titleEl.textContent = ch.title;
      body.appendChild(titleEl);

      if (ch.sub) {
        const subEl = document.createElement('span');
        subEl.className = 'tl-sub';
        subEl.textContent = ch.sub;
        body.appendChild(subEl);
      }

      const miniProg = document.createElement('span');
      miniProg.className = 'tl-mini-prog';
      const miniFill = document.createElement('span');
      miniFill.className = 'tl-mini-fill';
      miniProg.appendChild(miniFill);
      body.appendChild(miniProg);

      const timeEl = document.createElement('span');
      timeEl.className = 'tl-time';
      timeEl.textContent = fmtTime(ch.start);

      btn.append(node, body, timeEl);
      li.appendChild(btn);
      chTimeline.appendChild(li);
    });

    renderedTickDuration = 0;
    renderScrubberTicks(Number.isFinite(audio.duration) ? audio.duration : 0);
    updateChapterUI(audio.currentTime || 0, Number.isFinite(audio.duration) ? audio.duration : 0, false);
  }

  function renderScrubberTicks(dur) {
    if (!chapterTicksEl) return;
    if (!chapters.length || !(dur > 0)) {
      chapterTicksEl.innerHTML = '';
      chapterTicksEl.classList.remove('visible');
      return;
    }
    if (Math.abs(renderedTickDuration - dur) < 0.5) return;
    renderedTickDuration = dur;

    chapterTicksEl.innerHTML = '';
    let count = 0;
    chapters.forEach((ch, idx) => {
      if (idx === 0 || ch.start <= 0 || ch.start >= dur) return;
      const pct = (ch.start / dur) * 100;
      const tick = document.createElement('span');
      tick.className = 'chapter-tick';
      tick.dataset.tickIdx = String(idx);
      tick.style.left = `${pct.toFixed(2)}%`;
      chapterTicksEl.appendChild(tick);
      count++;
    });
    chapterTicksEl.classList.toggle('visible', count > 0);
  }

  function updateChapterUI(curSec, durSec, allowAutoScroll) {
    if (!chapters.length || !chDrawer || chDrawer.hidden) return;

    renderScrubberTicks(durSec);
    const activeIdx = getActiveChapterIdx(curSec);
    if (activeIdx < 0) return;

    const ch = chapters[activeIdx];
    const nextStart = activeIdx + 1 < chapters.length
      ? chapters[activeIdx + 1].start
      : (durSec > ch.start ? durSec : ch.start + 1);
    const span = Math.max(0.5, nextStart - ch.start);
    const chPct = Math.max(0, Math.min(100, ((curSec - ch.start) / span) * 100));

    if (chBadge) chBadge.textContent = ch.num;
    if (chKickerText) {
      const prefix = ch.kicker ? `${ch.kicker} · ` : '';
      chKickerText.textContent = `${prefix}Kapitel ${activeIdx + 1} / ${chapters.length}`;
    }
    if (chTrigTitle) chTrigTitle.textContent = ch.title;
    if (chTrigTime) chTrigTime.textContent = fmtTime(ch.start);

    if (chapterTicksEl) {
      chapterTicksEl.querySelectorAll('.chapter-tick').forEach((tk) => {
        const idx = Number(tk.dataset.tickIdx);
        tk.classList.toggle('passed', curSec >= chapters[idx].start - 0.05);
      });
    }

    const chapterChanged = activeIdx !== lastActiveChapterIdx;
    lastActiveChapterIdx = activeIdx;

    if (chTimeline) {
      chTimeline.querySelectorAll('.chapter-item').forEach((li) => {
        const idx = Number(li.dataset.chIdx);
        const isActive = idx === activeIdx;
        li.classList.toggle('is-past', idx < activeIdx);
        li.classList.toggle('is-active', isActive);
        const rowBtn = li.querySelector('.chapter-row');
        if (rowBtn) {
          if (isActive) rowBtn.setAttribute('aria-current', 'true');
          else rowBtn.removeAttribute('aria-current');
        }
        if (isActive) {
          const fill = li.querySelector('.tl-mini-fill');
          if (fill) fill.style.width = `${chPct.toFixed(1)}%`;
          if (allowAutoScroll && chapterChanged && chDrawer.classList.contains('is-open')) {
            li.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          }
        }
      });
    }
  }

  function jumpToChapter(idx) {
    const ch = chapters[idx];
    if (!ch) return;
    resumeBar.classList.remove('visible');
    lastActiveChapterIdx = -1;

    const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
    const target = dur > 0 ? Math.min(ch.start, Math.max(0, dur - 0.2)) : ch.start;

    if (audio.readyState >= 1 && dur > 0) {
      pendingSeekSec = null;
      audio.currentTime = target;
      if (Math.abs(audio.currentTime - target) > 0.5) {
        pendingSeekSec = target;
      }
      updateUI();
    } else {
      pendingSeekSec = target;
      tCur.textContent = fmtTime(target);
      updateChapterUI(target, dur, true);
    }

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise.then(() => {
        applyPendingSeek();
        updateUI();
      }).catch(() => {});
    }
  }

  if (chTrigger && chDrawer) {
    chTrigger.addEventListener('click', () => {
      const isOpen = chDrawer.classList.toggle('is-open');
      chTrigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      if (isOpen && chTimeline) {
        const activeEl = chTimeline.querySelector('.chapter-item.is-active');
        if (activeEl) {
          setTimeout(() => activeEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 140);
        }
      }
    });
  }

  async function loadChapters() {
    try {
      const res = await fetch(CONFIG.chaptersUrl, { cache: 'no-cache' });
      if (!res.ok) return;
      const data = await res.json();
      chapters = normalizeChapters(data);
      renderChapterTimeline();
    } catch (_) {
      // Silently keep chapter drawer hidden if chapters.json isn't present
    }
  }

  // ===========================================================================
  // Audio Player Controller
  // ===========================================================================
  const speeds = [1, 1.2, 1.5];
  let speedIdx = 0;
  let isDragging = false;
  let isAudioReady = false;
  const isDemoMode = new URLSearchParams(window.location.search).has('demo');

  function fmtTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '00:00';
    const total = Math.floor(sec);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const mm = String(m).padStart(2, '0');
    const ss = String(s).padStart(2, '0');
    return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
  }

  function setSliderPct(pct) {
    const clamped = Math.max(0, Math.min(100, pct));
    seek.style.setProperty('--pct', clamped.toFixed(2) + '%');
  }

  function showStatus(msg) {
    statusEl.textContent = msg;
    statusEl.classList.toggle('visible', Boolean(msg));
  }

  function createDemoWavUrl() {
    const sr = 24000;
    const dur = 24;
    const n = sr * dur;
    const samples = new Float32Array(n);
    const notes = [293.66, 369.99, 440.0, 587.33, 440.0, 392.0, 329.63, 293.66];
    notes.forEach((freq, idx) => {
      const start = Math.floor(idx * 2.8 * sr);
      const len = Math.floor(2.6 * sr);
      for (let i = 0; i < len && start + i < n; i++) {
        const t = i / sr;
        const env = (1 - Math.exp(-t * 120)) * Math.exp(-t * 1.8);
        samples[start + i] += 0.22 * env * (
          Math.sin(2 * Math.PI * freq * t) +
          0.3 * Math.sin(2 * Math.PI * freq * 2 * t)
        );
      }
    });
    const ab = new ArrayBuffer(44 + n * 2);
    const dv = new DataView(ab);
    const wr = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    wr(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); wr(8, 'WAVE'); wr(12, 'fmt ');
    dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
    dv.setUint32(24, sr, true); dv.setUint32(28, sr * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
    wr(36, 'data'); dv.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) {
      dv.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 32767, true);
    }
    return URL.createObjectURL(new Blob([ab], { type: 'audio/wav' }));
  }

  function setupMediaSession() {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: CONFIG.title,
      artist: CONFIG.artist,
      album: CONFIG.album,
      artwork: [
        { src: new URL(CONFIG.coverUrl, window.location.href).href, sizes: '512x512', type: 'image/png' }
      ]
    });
    navigator.mediaSession.setActionHandler('play', () => audio.play().catch(() => {}));
    navigator.mediaSession.setActionHandler('pause', () => audio.pause());
    navigator.mediaSession.setActionHandler('seekbackward', () => {
      audio.currentTime = Math.max(0, audio.currentTime - 15);
    });
    navigator.mediaSession.setActionHandler('seekforward', () => {
      audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 15);
    });
    navigator.mediaSession.setActionHandler('seekto', (details) => {
      if (details.seekTime != null && Number.isFinite(audio.duration)) {
        audio.currentTime = details.seekTime;
      }
    });
  }

  function updateUI() {
    const cur = audio.currentTime || 0;
    const dur = Number.isFinite(audio.duration) ? audio.duration : 0;

    if (!isDragging) {
      const pct = dur > 0 ? (cur / dur) * 100 : 0;
      seek.value = Math.round(pct * 10);
      setSliderPct(pct);
      tCur.textContent = fmtTime(cur);
      updateChapterUI(cur, dur, true);
    }
    tTotal.textContent = dur > 0 ? fmtTime(dur) : '--:--';

    if (cur > 5 && dur > 0 && !isDemoMode) {
      try { localStorage.setItem(CONFIG.storageKey, String(Math.floor(cur))); } catch (_) {}
    }

    if ('mediaSession' in navigator && dur > 0 && navigator.mediaSession.setPositionState) {
      try {
        navigator.mediaSession.setPositionState({
          duration: dur,
          playbackRate: audio.playbackRate,
          position: Math.min(cur, dur)
        });
      } catch (_) {}
    }
  }

  if (isDemoMode) {
    const demoUrl = createDemoWavUrl();
    audio.src = demoUrl;
    btnDownload.href = demoUrl;
    btnDownload.setAttribute('download', 'Maya_Nr30_Demo.wav');
    showStatus('Vorschau-Modus (?demo) — echte Folge folgt am 18. Dezember');
  } else {
    audio.src = CONFIG.streamUrl;
    btnDownload.href = CONFIG.downloadUrl;
    btnDownload.setAttribute('download', CONFIG.downloadFilename);
  }

  loadChapters();

  audio.addEventListener('loadedmetadata', () => {
    isAudioReady = true;
    if (!isDemoMode) showStatus('');
    btnDownload.classList.remove('is-disabled');
    setupMediaSession();
    applyPendingSeek();
    updateUI();

    if (!isDemoMode && pendingSeekSec === null) {
      try {
        const saved = parseFloat(localStorage.getItem(CONFIG.storageKey) || '0');
        if (saved > 15 && audio.duration && saved < audio.duration - 20) {
          resumeText.textContent = `Weiterhören ab ${fmtTime(saved)}?`;
          resumeBar.classList.add('visible');
          resumeBtn.onclick = () => {
            audio.currentTime = saved;
            resumeBar.classList.remove('visible');
            audio.play().catch(() => {});
          };
        }
      } catch (_) {}
    }
  });

  audio.addEventListener('canplay', () => {
    applyPendingSeek();
    updateUI();
  });

  audio.addEventListener('seeked', updateUI);

  audio.addEventListener('error', () => {
    isAudioReady = false;
    tTotal.textContent = '--:--';
    showStatus('Die Folge wird gerade noch geschnitten — ab 18. Dezember hier hörbar.');
  });

  audio.addEventListener('play', () => {
    sheet.classList.add('is-playing');
    btnPlay.setAttribute('aria-label', 'Pause');
    resumeBar.classList.remove('visible');
    startScene();
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
  });

  audio.addEventListener('pause', () => {
    sheet.classList.remove('is-playing');
    btnPlay.setAttribute('aria-label', 'Abspielen');
    freezeScene();
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
  });

  audio.addEventListener('ended', () => {
    sheet.classList.remove('is-playing');
    freezeScene();
    try { localStorage.removeItem(CONFIG.storageKey); } catch (_) {}
  });

  audio.addEventListener('timeupdate', updateUI);

  btnPlay.addEventListener('click', () => {
    if (!isAudioReady && !isDemoMode) {
      audio.load();
    }
    if (audio.paused) {
      audio.play().catch(() => {
        showStatus('Die Folge wird gerade noch geschnitten — ab 18. Dezember hier hörbar.');
      });
    } else {
      audio.pause();
    }
  });

  btnBack.addEventListener('click', () => {
    if (!Number.isFinite(audio.duration)) return;
    audio.currentTime = Math.max(0, audio.currentTime - 15);
    updateUI();
  });

  btnFwd.addEventListener('click', () => {
    if (!Number.isFinite(audio.duration)) return;
    audio.currentTime = Math.min(audio.duration, audio.currentTime + 15);
    updateUI();
  });

  btnSpeed.addEventListener('click', () => {
    speedIdx = (speedIdx + 1) % speeds.length;
    const rate = speeds[speedIdx];
    audio.playbackRate = rate;
    btnSpeed.textContent = `${rate}×`;
    btnSpeed.setAttribute('aria-label', `Geschwindigkeit ${rate}x`);
  });

  seek.addEventListener('input', () => {
    isDragging = true;
    const pct = parseFloat(seek.value) / 10;
    setSliderPct(pct);
    if (Number.isFinite(audio.duration)) {
      const previewSec = (pct / 100) * audio.duration;
      tCur.textContent = fmtTime(previewSec);
      updateChapterUI(previewSec, audio.duration, false);
    }
  });

  seek.addEventListener('change', () => {
    if (Number.isFinite(audio.duration)) {
      audio.currentTime = (parseFloat(seek.value) / 1000) * audio.duration;
    }
    isDragging = false;
    updateUI();
  });

  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'BUTTON' || e.target.tagName === 'A') return;
    if (e.code === 'Space') {
      e.preventDefault();
      btnPlay.click();
    } else if (e.code === 'ArrowLeft') {
      btnBack.click();
    } else if (e.code === 'ArrowRight') {
      btnFwd.click();
    }
  });
})();
