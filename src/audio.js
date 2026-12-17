// Microphone recording, decoding and playback.

import { silenceDetector, rms } from './silence.js';

let ctx = null;
let stream = null;
let recording = false;

/** True while her recording (or yours) is playing or the microphone is recording. Feedback sounds stay quiet then. */
export function busy() {
  return recording || !!(current && !current.paused) || !!currentSource;
}

export function audioContext() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function micSupported() {
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
}

async function getStream() {
  if (stream && stream.getAudioTracks().some((t) => t.readyState === 'live')) return stream;
  stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
  });
  return stream;
}

/** Release the microphone (removes the recording indicator). */
export function releaseMic() {
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null;
}

function pickMime() {
  // webm/opus where supported (Chrome, Android); Safari and iPhone fall back to mp4/AAC.
  const options = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  for (const m of options) if (window.MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) return m;
  return '';
}

/**
 * Start recording. Returns { stop(): Promise<{ blob, pcm }>, level(): number 0..1, cancel() }.
 * pcm is the raw microphone signal ({ samples, sampleRate }), captured in parallel so pitch
 * analysis never depends on the browser being able to decode a compressed recording.
 * Stops by itself after maxSeconds, and (0.6.0) once the speaker has finished: pass
 * autoStop: { silenceMs, ... } (see silence.js), or autoStop: false to keep recording until tapped.
 */
export async function startRecording({ maxSeconds = 15, onAutoStop, autoStop = {} } = {}) {
  const s = await getStream();
  const mime = pickMime();
  const rec = new MediaRecorder(s, mime ? { mimeType: mime } : undefined);
  const chunks = [];
  rec.ondataavailable = (e) => e.data && e.data.size && chunks.push(e.data);
  const done = new Promise((resolve) => {
    rec.onstop = () => resolve(new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' }));
  });

  // Level meter.
  const ac = audioContext();
  const src = ac.createMediaStreamSource(s);
  const analyser = ac.createAnalyser();
  analyser.fftSize = 1024;
  src.connect(analyser);
  const buf = new Float32Array(analyser.fftSize);
  // Raw capture. ScriptProcessorNode is deprecated but is the one option that works on every
  // browser we target, including older iPhones; the work it does is a plain copy.
  const pcmChunks = [];
  const proc = ac.createScriptProcessor(4096, 1, 1);
  const mute = ac.createGain();
  mute.gain.value = 0;
  // Runs off the audio clock, so it keeps working when the screen dims (unlike animation frames).
  const detector = autoStop ? silenceDetector(autoStop) : null;
  let autoStopped = false;
  proc.onaudioprocess = (e) => {
    const block = new Float32Array(e.inputBuffer.getChannelData(0));
    pcmChunks.push(block);
    if (!detector || autoStopped || rec.state !== 'recording') return;
    if (detector.push(rms(block), (block.length / ac.sampleRate) * 1000) === 'stop') {
      autoStopped = true;
      onAutoStop ? onAutoStop() : rec.stop();
    }
  };
  src.connect(proc);
  proc.connect(mute);
  mute.connect(ac.destination);
  const pcm = () => {
    const total = pcmChunks.reduce((n, c) => n + c.length, 0);
    const samples = new Float32Array(total);
    let o = 0;
    for (const c of pcmChunks) {
      samples.set(c, o);
      o += c.length;
    }
    return { samples, sampleRate: ac.sampleRate };
  };

  rec.start();
  recording = true;
  const timer = setTimeout(() => {
    if (rec.state === 'recording' && !autoStopped) {
      autoStopped = true;
      onAutoStop ? onAutoStop() : rec.stop();
    }
  }, maxSeconds * 1000);

  const cleanup = () => {
    recording = false;
    clearTimeout(timer);
    proc.onaudioprocess = null;
    for (const node of [src, proc, mute]) {
      try {
        node.disconnect();
      } catch {
        /* already disconnected */
      }
    }
  };
  return {
    async stop() {
      if (rec.state === 'recording') rec.stop();
      const blob = await done;
      cleanup();
      return { blob, pcm: pcm() };
    },
    cancel() {
      if (rec.state === 'recording') rec.stop();
      cleanup();
    },
    level() {
      analyser.getFloatTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      return Math.min(1, Math.sqrt(sum / buf.length) * 6);
    },
  };
}

/** Decode a recording into mono samples for pitch analysis. */
export async function decode(blob) {
  const ac = audioContext();
  const data = await blob.arrayBuffer();
  const audio = await new Promise((resolve, reject) => {
    // Safari still prefers the callback form.
    const p = ac.decodeAudioData(data, resolve, reject);
    if (p && p.then) p.then(resolve, reject);
  });
  const ch0 = audio.getChannelData(0);
  return { samples: ch0, sampleRate: audio.sampleRate, duration: audio.duration };
}

let current = null;

/** Play a Blob at a speed; pitch is preserved by the browser when slowed. Resolves when finished. */
export function play(blob, rate = 1) {
  stop();
  const url = URL.createObjectURL(blob);
  const el = new Audio(url);
  el.preservesPitch = true;
  el.mozPreservesPitch = true;
  el.webkitPreservesPitch = true;
  el.defaultPlaybackRate = rate;
  el.playbackRate = rate;
  current = el;
  window.dispatchEvent(new Event('cz-playback'));
  return new Promise((resolve) => {
    const end = () => {
      URL.revokeObjectURL(url);
      if (current === el) current = null;
      resolve();
    };
    el.onended = end;
    el.onerror = end;
    el.play().catch(end);
  });
}

export function stop() {
  if (current) {
    current.pause();
    current = null;
  }
  if (currentSource) {
    try {
      currentSource.stop();
    } catch {
      /* already stopped */
    }
    currentSource = null;
  }
}

let currentSource = null;

/** Play part of a raw recording ({ samples, sampleRate }) from t0 to t1 seconds. */
export function playPart(audioData, t0, t1) {
  stop();
  const ac = audioContext();
  const from = Math.max(0, Math.floor(t0 * audioData.sampleRate));
  const to = Math.min(audioData.samples.length, Math.ceil(t1 * audioData.sampleRate));
  if (to - from < 10) return Promise.resolve();
  const buf = ac.createBuffer(1, to - from, audioData.sampleRate);
  const ch = buf.getChannelData(0);
  ch.set(audioData.samples.subarray(from, to));
  // Short fades so the cut doesn't click.
  const fade = Math.min(Math.floor(audioData.sampleRate * 0.01), ch.length >> 2);
  for (let i = 0; i < fade; i++) {
    ch[i] *= i / fade;
    ch[ch.length - 1 - i] *= i / fade;
  }
  const src = ac.createBufferSource();
  src.buffer = buf;
  src.connect(ac.destination);
  currentSource = src;
  return new Promise((resolve) => {
    src.onended = () => {
      if (currentSource === src) currentSource = null;
      resolve();
    };
    src.start();
  });
}
