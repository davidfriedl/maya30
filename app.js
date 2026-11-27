// =============================================================================
// Maya Nr. 30 · Der Podcast zum Magazin
// Audio configuration — once your episode is mastered, place maya30_podcast.m4a
// in this repo and attach maya30_podcast_320kbps.mp3 to GitHub Release "v1".
// =============================================================================
const CONFIG = {
  title: 'Maya – der Podcast zum Magazin',
  artist: 'Nele & David',
  album: 'Maya Nr. 30 · 18.12.2026',
  streamUrl: './maya30_podcast.m4a',
  downloadUrl: 'https://github.com/davidfriedl/maya30/releases/download/v1/maya30_podcast_320kbps.mp3',
  downloadFilename: 'Maya_Nr30_Podcast.mp3',
  coverUrl: './cover.png',
  storageKey: 'maya30_podcast_pos_v1'
};

(() => {
  const sheet = document.getElementById('sheet');
  const audio = document.getElementById('audio');
  const btnPlay = document.getElementById('btn-play');
  const btnBack = document.getElementById('btn-back');
  const btnFwd = document.getElementById('btn-fwd');
  const btnSpeed = document.getElementById('btn-speed');
  const seek = document.getElementById('seek');
  const tCur = document.getElementById('t-cur');
  const tTotal = document.getElementById('t-total');
  const resumeBar = document.getElementById('resume-bar');
  const resumeText = document.getElementById('resume-text');
  const resumeBtn = document.getElementById('resume-btn');
  const statusEl = document.getElementById('player-status');
  const btnDownload = document.getElementById('btn-download');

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

  // Optional ?demo query parameter generates an in-browser acoustic preview
  // so you can test all player controls on your phone before uploading audio.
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

  // Initialize source & download link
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

  audio.addEventListener('loadedmetadata', () => {
    isAudioReady = true;
    if (!isDemoMode) showStatus('');
    btnDownload.classList.remove('is-disabled');
    setupMediaSession();
    updateUI();

    if (!isDemoMode) {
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

  audio.addEventListener('error', () => {
    isAudioReady = false;
    tTotal.textContent = '--:--';
    showStatus('Die Folge wird gerade noch geschnitten — ab 18. Dezember hier hörbar.');
  });

  audio.addEventListener('play', () => {
    sheet.classList.add('is-playing');
    btnPlay.setAttribute('aria-label', 'Pause');
    resumeBar.classList.remove('visible');
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
  });

  audio.addEventListener('pause', () => {
    sheet.classList.remove('is-playing');
    btnPlay.setAttribute('aria-label', 'Abspielen');
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
  });

  audio.addEventListener('ended', () => {
    sheet.classList.remove('is-playing');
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
      tCur.textContent = fmtTime((pct / 100) * audio.duration);
    }
  });

  seek.addEventListener('change', () => {
    if (Number.isFinite(audio.duration)) {
      audio.currentTime = (parseFloat(seek.value) / 1000) * audio.duration;
    }
    isDragging = false;
    updateUI();
  });

  // Keyboard shortcuts on desktop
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
