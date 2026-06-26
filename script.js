const state = {
  buffers: {
    vocal: null,
    beat: null,
    mixRef: null,
    masterRef: null,
    mix: null,
    master: null,
  },
  analysis: {
    mix: null,
    mixRef: null,
    masterRef: null,
    master: null,
  },
  audioContext: null,
  source: null,
  hasUserAudio: false,
};

const els = {
  status: document.querySelector("#statusPill"),
  loadingScreen: document.querySelector("#loadingScreen"),
  demoSession: document.querySelector("#demoSessionStrip"),
  darkTheme: document.querySelector("#darkThemeBtn"),
  lightTheme: document.querySelector("#lightThemeBtn"),
  vocalFile: document.querySelector("#vocalFile"),
  beatFile: document.querySelector("#beatFile"),
  mixRefFile: document.querySelector("#mixRefFile"),
  masterRefFile: document.querySelector("#masterRefFile"),
  vocalName: document.querySelector("#vocalName"),
  beatName: document.querySelector("#beatName"),
  mixRefName: document.querySelector("#mixRefName"),
  masterRefName: document.querySelector("#masterRefName"),
  genre: document.querySelector("#genreSelect"),
  target: document.querySelector("#targetSelect"),
  mixStyle: document.querySelector("#mixStyleInput"),
  masterStyle: document.querySelector("#masterStyleInput"),
  vocalLevel: document.querySelector("#vocalLevel"),
  beatLevel: document.querySelector("#beatLevel"),
  vocalPolish: document.querySelector("#vocalPolish"),
  beatWarmth: document.querySelector("#beatWarmth"),
  masterEnergy: document.querySelector("#masterEnergy"),
  masterAir: document.querySelector("#masterAir"),
  mix: document.querySelector("#mixBtn"),
  analyzeMix: document.querySelector("#analyzeMixBtn"),
  master: document.querySelector("#masterBtn"),
  playVocal: document.querySelector("#playVocalBtn"),
  playBeat: document.querySelector("#playBeatBtn"),
  playMix: document.querySelector("#playMixBtn"),
  playMaster: document.querySelector("#playMasterBtn"),
  stop: document.querySelector("#stopBtn"),
  downloadMix: document.querySelector("#downloadMixLink"),
  downloadMaster: document.querySelector("#downloadMasterLink"),
  canvas: document.querySelector("#waveformCanvas"),
  peak: document.querySelector("#peakMetric"),
  lufs: document.querySelector("#lufsMetric"),
  crest: document.querySelector("#crestMetric"),
  stereo: document.querySelector("#stereoMetric"),
  mixNotes: document.querySelector("#mixNotesList"),
  masterChain: document.querySelector("#masterChainList"),
};

const profiles = {
  hiphop: { vocalPresence: 2.3, air: 1.4, beatLow: 1.6, glue: 2.4, width: "Keep the vocal centered and let the beat carry width around it." },
  rnb: { vocalPresence: 1.6, air: 1.1, beatLow: 1.1, glue: 2.0, width: "Smooth the vocal edge and leave room for low-mid warmth." },
  pop: { vocalPresence: 2.0, air: 2.0, beatLow: 0.8, glue: 2.7, width: "Put the vocal forward with bright polish and tight low end." },
  electronic: { vocalPresence: 1.2, air: 1.6, beatLow: 2.1, glue: 3.2, width: "Let the instrumental feel wide while the vocal stays readable." },
  rock: { vocalPresence: 1.5, air: 0.7, beatLow: 1.0, glue: 2.2, width: "Preserve midrange punch and avoid over-brightening the master." },
};

const outputPairs = [
  [els.vocalLevel, document.querySelector("#vocalLevelOut"), " dB"],
  [els.beatLevel, document.querySelector("#beatLevelOut"), " dB"],
  [els.vocalPolish, document.querySelector("#vocalPolishOut"), ""],
  [els.beatWarmth, document.querySelector("#beatWarmthOut"), ""],
  [els.masterEnergy, document.querySelector("#masterEnergyOut"), ""],
  [els.masterAir, document.querySelector("#masterAirOut"), ""],
];

drawDemoWaveform();
wireInputs();
updateSliderLabels();
startLoadingSequence();

function startLoadingSequence() {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const delay = prefersReducedMotion ? 700 : 4000;
  window.setTimeout(() => {
    document.body.classList.remove("is-loading");
    window.setTimeout(() => {
      els.loadingScreen.hidden = true;
    }, 700);
  }, delay);
}

function wireInputs() {
  els.darkTheme.addEventListener("click", () => setTheme("dark-pro"));
  els.lightTheme.addEventListener("click", () => setTheme("titanium"));
  els.vocalFile.addEventListener("change", (event) => loadAudio("vocal", event.target.files[0], els.vocalName));
  els.beatFile.addEventListener("change", (event) => loadAudio("beat", event.target.files[0], els.beatName));
  els.mixRefFile.addEventListener("change", (event) => loadAudio("mixRef", event.target.files[0], els.mixRefName));
  els.masterRefFile.addEventListener("change", (event) => loadAudio("masterRef", event.target.files[0], els.masterRefName));

  outputPairs.forEach(([input]) => {
    input.addEventListener("input", () => {
      updateSliderLabels();
      if (state.buffers.mix) updateMixNotes();
      if (state.buffers.master) updateMasterNotes();
    });
  });

  [els.genre, els.target, els.mixStyle, els.masterStyle].forEach((input) => {
    input.addEventListener("input", () => {
      if (state.buffers.mix) updateMixNotes();
      if (state.buffers.master) updateMasterNotes();
    });
  });

  els.mix.addEventListener("click", buildMix);
  els.analyzeMix.addEventListener("click", analyzeCurrentMix);
  els.master.addEventListener("click", buildMaster);
  els.playVocal.addEventListener("click", () => playBuffer(state.buffers.vocal, "vocal"));
  els.playBeat.addEventListener("click", () => playBuffer(state.buffers.beat, "beat"));
  els.playMix.addEventListener("click", () => playBuffer(state.buffers.mix, "mix"));
  els.playMaster.addEventListener("click", () => playBuffer(state.buffers.master, "master"));
  els.stop.addEventListener("click", stopPlayback);
}

function setTheme(theme) {
  document.body.dataset.theme = theme;
  els.darkTheme.classList.toggle("active", theme === "dark-pro");
  els.lightTheme.classList.toggle("active", theme === "titanium");

  if (state.buffers.master) drawWaveform(state.buffers.master, "Phase 2 master");
  else if (state.buffers.mix) drawWaveform(state.buffers.mix, "Phase 1 mix");
  else if (state.hasUserAudio) drawEmptyWaveform();
  else drawDemoWaveform();
}

async function loadAudio(kind, file, label) {
  if (!file) return;
  stopPlayback();
  clearDemoSession();
  setStatus(`Loading ${label.textContent.toLowerCase()}...`);

  try {
    const arrayBuffer = await file.arrayBuffer();
    const context = getAudioContext();
    const buffer = await context.decodeAudioData(arrayBuffer.slice(0));
    state.buffers[kind] = buffer;

    if (kind === "mixRef" || kind === "masterRef") {
      state.analysis[kind] = analyzeBuffer(buffer);
    }

    label.textContent = file.name;
    resetLaterStages(kind);
    refreshAvailability();
    setStatus(`${file.name} loaded`);
    if (kind === "vocal" || kind === "beat") updateMixNotes();
  } catch (error) {
    console.error(error);
    setStatus("Could not read audio");
    setList(els.mixNotes, ["That audio file could not be decoded by this browser. Try WAV, MP3, M4A, FLAC, or OGG."]);
  }
}

function clearDemoSession() {
  if (state.hasUserAudio) return;
  state.hasUserAudio = true;
  els.demoSession?.classList?.add("hidden");
  clearMetrics();
  setList(els.mixNotes, ["Upload both a vocal stem and beat stem to build the Phase 1 mix."]);
  setList(els.masterChain, ["Build the Phase 1 mix first.", "Then choose a target and render the Phase 2 master."]);
}

function resetLaterStages(kind) {
  if (kind === "vocal" || kind === "beat") {
    state.buffers.mix = null;
    state.buffers.master = null;
    state.analysis.mix = null;
    state.analysis.master = null;
    revokeDownload(els.downloadMix);
    revokeDownload(els.downloadMaster);
    clearMetrics();
    drawEmptyWaveform();
  }

  if (kind === "mixRef") updateMixNotes();
  if (kind === "masterRef") updateMasterNotes();
}

async function buildMix() {
  if (!state.buffers.vocal || !state.buffers.beat) return;
  stopPlayback();
  setStatus("Building Phase 1 mix...");

  const rendered = await renderMixBuffer();
  state.buffers.mix = rendered;
  state.analysis.mix = analyzeBuffer(rendered);
  updateMetrics(state.analysis.mix);
  updateMixNotes();
  drawWaveform(rendered, "Phase 1 mix");
  makeDownload(els.downloadMix, rendered);
  refreshAvailability();
  setStatus("Mix ready");
}

async function renderMixBuffer() {
  const vocal = state.buffers.vocal;
  const beat = state.buffers.beat;
  const sampleRate = vocal.sampleRate || beat.sampleRate || 44100;
  const duration = Math.max(vocal.duration, beat.duration);
  const channels = Math.max(vocal.numberOfChannels, beat.numberOfChannels, 2);
  const offline = new OfflineAudioContext(channels, Math.ceil(duration * sampleRate), sampleRate);

  const vocalSource = offline.createBufferSource();
  const beatSource = offline.createBufferSource();
  vocalSource.buffer = vocal;
  beatSource.buffer = beat;

  const profile = profiles[els.genre.value];
  const vocalGain = offline.createGain();
  const beatGain = offline.createGain();
  const vocalHp = offline.createBiquadFilter();
  const vocalPresence = offline.createBiquadFilter();
  const vocalAir = offline.createBiquadFilter();
  const vocalComp = offline.createDynamicsCompressor();
  const beatLow = offline.createBiquadFilter();
  const beatPocket = offline.createBiquadFilter();
  const mixBus = offline.createGain();
  const mixComp = offline.createDynamicsCompressor();

  const polish = Number(els.vocalPolish.value) / 100;
  const warmth = Number(els.beatWarmth.value) / 100;

  vocalGain.gain.value = dbToAmplitude(Number(els.vocalLevel.value));
  beatGain.gain.value = dbToAmplitude(Number(els.beatLevel.value));
  vocalHp.type = "highpass";
  vocalHp.frequency.value = 75 + polish * 35;
  vocalHp.Q.value = 0.7;
  vocalPresence.type = "peaking";
  vocalPresence.frequency.value = 3200;
  vocalPresence.Q.value = 0.85;
  vocalPresence.gain.value = profile.vocalPresence + polish * 2.4;
  vocalAir.type = "highshelf";
  vocalAir.frequency.value = 9300;
  vocalAir.gain.value = profile.air + polish * 2;
  vocalComp.threshold.value = -24 + polish * 5;
  vocalComp.knee.value = 18;
  vocalComp.ratio.value = 2.2 + polish;
  vocalComp.attack.value = 0.012;
  vocalComp.release.value = 0.16;

  beatLow.type = "lowshelf";
  beatLow.frequency.value = 105;
  beatLow.gain.value = profile.beatLow + warmth * 2.4;
  beatPocket.type = "peaking";
  beatPocket.frequency.value = 2600;
  beatPocket.Q.value = 1;
  beatPocket.gain.value = -1.8 - polish * 1.5;

  mixBus.gain.value = 0.86;
  mixComp.threshold.value = -18;
  mixComp.knee.value = 22;
  mixComp.ratio.value = 1.8;
  mixComp.attack.value = 0.026;
  mixComp.release.value = 0.2;

  vocalSource.connect(vocalGain).connect(vocalHp).connect(vocalPresence).connect(vocalAir).connect(vocalComp).connect(mixBus);
  beatSource.connect(beatGain).connect(beatLow).connect(beatPocket).connect(mixBus);
  mixBus.connect(mixComp).connect(offline.destination);

  vocalSource.start();
  beatSource.start();
  return offline.startRendering();
}

function analyzeCurrentMix() {
  if (!state.buffers.mix) return;
  state.analysis.mix = analyzeBuffer(state.buffers.mix);
  updateMetrics(state.analysis.mix);
  updateMixNotes();
  setStatus("Mix analysis updated");
}

async function buildMaster() {
  if (!state.buffers.mix || !state.analysis.mix) return;
  stopPlayback();
  setStatus("Building Phase 2 master...");

  const rendered = await renderMasterBuffer();
  state.buffers.master = rendered;
  state.analysis.master = analyzeBuffer(rendered);
  updateMetrics(state.analysis.master);
  updateMasterNotes();
  drawWaveform(rendered, "Phase 2 master");
  makeDownload(els.downloadMaster, rendered);
  refreshAvailability();
  setStatus("Master ready");
}

async function renderMasterBuffer() {
  const mix = state.buffers.mix;
  const offline = new OfflineAudioContext(mix.numberOfChannels, mix.length, mix.sampleRate);
  const source = offline.createBufferSource();
  source.buffer = mix;

  const analysis = state.analysis.mix;
  const profile = profiles[els.genre.value];
  const target = Number(els.target.value);
  const energy = Number(els.masterEnergy.value) / 100;
  const airAmount = Number(els.masterAir.value) / 100;
  const reference = state.analysis.masterRef;

  const gain = offline.createGain();
  const highPass = offline.createBiquadFilter();
  const lowShelf = offline.createBiquadFilter();
  const presence = offline.createBiquadFilter();
  const air = offline.createBiquadFilter();
  const compressor = offline.createDynamicsCompressor();
  const limiter = offline.createDynamicsCompressor();
  const ceiling = offline.createGain();

  const refLowAdjust = reference ? (reference.spectrum.low - analysis.spectrum.low) * 5 : 0;
  const refHighAdjust = reference ? (reference.spectrum.high - analysis.spectrum.high) * 7 : 0;
  const gainNeeded = target - analysis.lufs - 1.1;

  gain.gain.value = dbToAmplitude(Math.max(-5, Math.min(10, gainNeeded)));
  highPass.type = "highpass";
  highPass.frequency.value = 26;
  highPass.Q.value = 0.72;
  lowShelf.type = "lowshelf";
  lowShelf.frequency.value = 105;
  lowShelf.gain.value = refLowAdjust + (energy - 0.5) * 2;
  presence.type = "peaking";
  presence.frequency.value = 3600;
  presence.Q.value = 0.8;
  presence.gain.value = profile.vocalPresence * 0.35;
  air.type = "highshelf";
  air.frequency.value = 9800;
  air.gain.value = refHighAdjust + airAmount * 2.4;
  compressor.threshold.value = -20 + energy * 5;
  compressor.knee.value = 18;
  compressor.ratio.value = 1.6 + energy * 1.1;
  compressor.attack.value = 0.026;
  compressor.release.value = 0.18;
  limiter.threshold.value = -1.2;
  limiter.knee.value = 0;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.075;
  ceiling.gain.value = 0.98;

  source
    .connect(gain)
    .connect(highPass)
    .connect(lowShelf)
    .connect(presence)
    .connect(air)
    .connect(compressor)
    .connect(limiter)
    .connect(ceiling)
    .connect(offline.destination);

  source.start();
  return offline.startRendering();
}

function updateMixNotes() {
  const notes = [];
  const hasStems = state.buffers.vocal && state.buffers.beat;
  const profile = profiles[els.genre.value];

  if (!hasStems) {
    setList(els.mixNotes, ["Upload both a vocal stem and beat stem to build the Phase 1 mix."]);
    return;
  }

  notes.push(`Vocal is set ${formatSigned(els.vocalLevel.value)} dB and beat is set ${formatSigned(els.beatLevel.value)} dB.`);
  notes.push(profile.width);
  notes.push(`Vocal polish is shaping cleanup, compression, presence, and air at ${els.vocalPolish.value}/100.`);
  notes.push(`Beat warmth is shaping low-end weight and a vocal pocket at ${els.beatWarmth.value}/100.`);

  if (state.analysis.mixRef) {
    notes.push(`Mix reference loaded: aim toward ${state.analysis.mixRef.lufs.toFixed(1)} LUFS with ${describeSpectrum(state.analysis.mixRef.spectrum)} tonal balance.`);
  }

  if (els.mixStyle.value.trim()) {
    notes.push(`Style note: ${els.mixStyle.value.trim()}`);
  }

  if (state.analysis.mix) {
    notes.push(`Current mix reads ${state.analysis.mix.lufs.toFixed(1)} LUFS with ${state.analysis.mix.crest.toFixed(1)} dB dynamics.`);
  }

  setList(els.mixNotes, notes);
}

function updateMasterNotes() {
  const chain = [];
  const mixAnalysis = state.analysis.mix;

  if (!mixAnalysis) {
    setList(els.masterChain, ["Build the Phase 1 mix first.", "Then choose a target and render the Phase 2 master."]);
    return;
  }

  const target = Number(els.target.value);
  const gainNeeded = target - mixAnalysis.lufs;
  chain.push(`Gain stage ${gainNeeded >= 0 ? "+" : ""}${gainNeeded.toFixed(1)} dB toward ${target} LUFS.`);
  chain.push("Clean sub rumble before master bus compression.");
  chain.push(`Master energy at ${els.masterEnergy.value}/100 controls density and limiter drive.`);
  chain.push(`Air at ${els.masterAir.value}/100 shapes the final top-end lift.`);

  if (state.analysis.masterRef) {
    chain.push(`Master reference loaded: match toward ${state.analysis.masterRef.lufs.toFixed(1)} LUFS and ${describeSpectrum(state.analysis.masterRef.spectrum)} tonal balance.`);
  }

  if (els.masterStyle.value.trim()) {
    chain.push(`Master style note: ${els.masterStyle.value.trim()}`);
  }

  chain.push("Limiter ceiling is set near -1.0 dB for streaming-safe export.");
  setList(els.masterChain, chain);
}

function analyzeBuffer(buffer) {
  const left = buffer.getChannelData(0);
  const right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : left;
  const length = left.length;
  const stride = Math.max(1, Math.floor(length / 900000));
  let sumSquares = 0;
  let peak = 0;
  let correlationTop = 0;
  let leftSquares = 0;
  let rightSquares = 0;

  for (let i = 0; i < length; i += stride) {
    const mono = (left[i] + right[i]) * 0.5;
    sumSquares += mono * mono;
    peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
    correlationTop += left[i] * right[i];
    leftSquares += left[i] * left[i];
    rightSquares += right[i] * right[i];
  }

  const sampleCount = Math.ceil(length / stride);
  const rms = Math.sqrt(sumSquares / sampleCount) || 0.000001;
  const rmsDb = amplitudeToDb(rms);
  const peakDb = amplitudeToDb(peak || 0.000001);
  const lufs = rmsDb - 0.7;
  const crest = peakDb - rmsDb;
  const correlation = correlationTop / (Math.sqrt(leftSquares * rightSquares) || 1);

  return {
    peakDb,
    rmsDb,
    lufs,
    crest,
    correlation,
    spectrum: roughSpectrum(left, right, buffer.sampleRate),
  };
}

function roughSpectrum(left, right, sampleRate) {
  const bands = { low: 0, mid: 0, high: 0 };
  const windowSize = 2048;
  const spacing = Math.max(windowSize, Math.floor(left.length / 24));

  for (let start = 0; start + windowSize < left.length; start += spacing) {
    for (let k = 1; k < 160; k += 2) {
      let real = 0;
      let imag = 0;
      for (let n = 0; n < windowSize; n += 4) {
        const sample = ((left[start + n] || 0) + (right[start + n] || 0)) * 0.5;
        const angle = (2 * Math.PI * k * n) / windowSize;
        real += sample * Math.cos(angle);
        imag -= sample * Math.sin(angle);
      }
      const hz = (k * sampleRate) / windowSize;
      const energy = Math.sqrt(real * real + imag * imag);
      if (hz < 180) bands.low += energy;
      else if (hz < 4200) bands.mid += energy;
      else bands.high += energy;
    }
  }

  const total = bands.low + bands.mid + bands.high || 1;
  return {
    low: bands.low / total,
    mid: bands.mid / total,
    high: bands.high / total,
  };
}

function playBuffer(buffer, label) {
  if (!buffer) return;
  stopPlayback();
  const source = getAudioContext().createBufferSource();
  source.buffer = buffer;
  source.connect(getAudioContext().destination);
  source.onended = () => {
    if (state.source === source) {
      state.source = null;
      setStatus("Playback stopped");
    }
  };
  state.source = source;
  source.start();
  setStatus(`Playing ${label}`);
}

function stopPlayback() {
  if (state.source) {
    try {
      state.source.stop();
    } catch (error) {
      console.warn(error);
    }
  }
  state.source = null;
}

function refreshAvailability() {
  const hasVocal = Boolean(state.buffers.vocal);
  const hasBeat = Boolean(state.buffers.beat);
  const hasMix = Boolean(state.buffers.mix);
  const hasMaster = Boolean(state.buffers.master);

  els.mix.disabled = !(hasVocal && hasBeat);
  els.analyzeMix.disabled = !hasMix;
  els.master.disabled = !hasMix;
  els.playVocal.disabled = !hasVocal;
  els.playBeat.disabled = !hasBeat;
  els.playMix.disabled = !hasMix;
  els.playMaster.disabled = !hasMaster;
  els.stop.disabled = !(hasVocal || hasBeat || hasMix || hasMaster);
}

function updateMetrics(analysis) {
  els.peak.textContent = `${analysis.peakDb.toFixed(1)} dB`;
  els.lufs.textContent = `${analysis.lufs.toFixed(1)} LUFS`;
  els.crest.textContent = `${analysis.crest.toFixed(1)} dB`;
  els.stereo.textContent = analysis.correlation > 0.92 ? "Narrow" : analysis.correlation < 0.18 ? "Wide" : "Balanced";
}

function clearMetrics() {
  els.peak.textContent = "--";
  els.lufs.textContent = "--";
  els.crest.textContent = "--";
  els.stereo.textContent = "--";
}

function drawWaveform(buffer, label) {
  const canvas = els.canvas;
  const ctx = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;
  const data = buffer.getChannelData(0);
  const step = Math.ceil(data.length / width);
  const center = height / 2;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = cssVar("--canvas");
  ctx.fillRect(0, 0, width, height);
  drawGrid(ctx, width, height);

  const gradient = ctx.createLinearGradient(0, 0, width, 0);
  gradient.addColorStop(0, cssVar("--accent-2"));
  gradient.addColorStop(0.52, "#e9efe8");
  gradient.addColorStop(1, cssVar("--accent"));
  ctx.strokeStyle = gradient;
  ctx.lineWidth = 2;
  ctx.beginPath();

  for (let x = 0; x < width; x++) {
    let min = 1;
    let max = -1;
    const start = x * step;
    for (let i = 0; i < step; i++) {
      const value = data[start + i] || 0;
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
    ctx.moveTo(x, center + min * center * 0.86);
    ctx.lineTo(x, center + max * center * 0.86);
  }
  ctx.stroke();

  ctx.fillStyle = "rgba(255,255,255,0.74)";
  ctx.font = "700 22px Inter, sans-serif";
  ctx.fillText(label, 26, 42);
}

function drawEmptyWaveform() {
  const ctx = els.canvas.getContext("2d");
  ctx.fillStyle = cssVar("--canvas");
  ctx.fillRect(0, 0, els.canvas.width, els.canvas.height);
  drawGrid(ctx, els.canvas.width, els.canvas.height);
  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.font = "700 24px Inter, sans-serif";
  ctx.fillText("Upload vocal and beat stems", 30, 54);
}

function drawDemoWaveform() {
  const ctx = els.canvas.getContext("2d");
  const width = els.canvas.width;
  const height = els.canvas.height;
  const center = height / 2;

  ctx.fillStyle = cssVar("--canvas");
  ctx.fillRect(0, 0, width, height);
  drawGrid(ctx, width, height);

  const lanes = [
    { y: center - 74, amp: 52, color: cssVar("--accent-2"), label: "Vocal demo" },
    { y: center + 54, amp: 76, color: cssVar("--accent"), label: "Beat demo" },
  ];

  lanes.forEach((lane, laneIndex) => {
    ctx.strokeStyle = lane.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x < width; x += 3) {
      const t = x / width;
      const pulse = Math.sin(t * Math.PI * (24 + laneIndex * 7)) * Math.sin(t * Math.PI * 4);
      const transient = Math.sin(t * Math.PI * (84 + laneIndex * 12)) * 0.32;
      const y = lane.y + (pulse + transient) * lane.amp * (0.35 + t * 0.45);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.font = "700 18px Inter, sans-serif";
    ctx.fillText(lane.label, 28, lane.y - lane.amp - 10);
  });

  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.font = "800 24px Inter, sans-serif";
  ctx.fillText("Demo session loaded", 28, 42);
}

function drawGrid(ctx, width, height) {
  ctx.strokeStyle = cssVar("--canvas-grid");
  ctx.lineWidth = 1;
  for (let x = 0; x <= width; x += width / 12) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y += height / 4) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
}

function makeDownload(link, buffer) {
  revokeDownload(link);
  const wav = audioBufferToWav(buffer);
  const blob = new Blob([wav], { type: "audio/wav" });
  link.href = URL.createObjectURL(blob);
  link.classList.remove("disabled");
  link.setAttribute("aria-disabled", "false");
}

function revokeDownload(link) {
  if (link.href && link.href.startsWith("blob:")) URL.revokeObjectURL(link.href);
  link.removeAttribute("href");
  link.classList.add("disabled");
  link.setAttribute("aria-disabled", "true");
}

function audioBufferToWav(buffer) {
  const channels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const length = buffer.length * channels * 2;
  const output = new ArrayBuffer(44 + length);
  const view = new DataView(output);
  const channelData = [];
  let offset = 44;

  writeString(view, 0, "RIFF");
  view.setUint32(4, 36 + length, true);
  writeString(view, 8, "WAVE");
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * channels * 2, true);
  view.setUint16(32, channels * 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, "data");
  view.setUint32(40, length, true);

  for (let channel = 0; channel < channels; channel++) {
    channelData.push(buffer.getChannelData(channel));
  }

  for (let i = 0; i < buffer.length; i++) {
    for (let channel = 0; channel < channels; channel++) {
      const sample = Math.max(-1, Math.min(1, channelData[channel][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return output;
}

function writeString(view, offset, string) {
  for (let i = 0; i < string.length; i++) view.setUint8(offset + i, string.charCodeAt(i));
}

function updateSliderLabels() {
  outputPairs.forEach(([input, output, suffix]) => {
    output.textContent = `${input.value}${suffix}`;
  });
}

function setList(node, items) {
  node.innerHTML = "";
  items.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    node.append(li);
  });
}

function setStatus(text) {
  els.status.textContent = text;
}

function getAudioContext() {
  if (!state.audioContext) state.audioContext = new AudioContext();
  return state.audioContext;
}

function cssVar(name) {
  return getComputedStyle(document.body).getPropertyValue(name).trim();
}

function amplitudeToDb(value) {
  return 20 * Math.log10(Math.max(value, 0.000001));
}

function dbToAmplitude(db) {
  return 10 ** (Number(db) / 20);
}

function formatSigned(value) {
  return Number(value) > 0 ? `+${value}` : `${value}`;
}

function describeSpectrum(spectrum) {
  if (spectrum.low > 0.45) return "low-heavy";
  if (spectrum.high > 0.15) return "bright";
  if (spectrum.mid > 0.72) return "mid-forward";
  return "balanced";
}
