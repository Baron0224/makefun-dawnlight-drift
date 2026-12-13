// Tiny WebAudio bleeps, all synthesized: the cast's whoosh, the plip of the lure, a soft
// nibble tick, the bite's bright ding, reel clicks, the snap, and a small landing chord.
// No audio files, nothing loaded; sound starts on the first input, as browsers require.

export function createAudio() {
  let ctx = null;

  function ensure() {
    if (ctx === null) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = false;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx || null;
  }

  function tone(freq, seconds, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(amp).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  function noise(seconds, gain = 0.1, delay = 0) {
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * seconds), ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const amp = ac.createGain();
    amp.gain.value = gain;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    src.connect(filter).connect(amp).connect(ac.destination);
    src.start(t0);
  }

  /** Play one named sound; unknown names are silence. */
  function play(name) {
    if (name === 'cast') noise(0.22, 0.07);
    else if (name === 'splash') noise(0.18, 0.12);
    else if (name === 'nibble') tone(520, 0.07, 'sine', 0.05);
    else if (name === 'bite') { tone(880, 0.12, 'triangle', 0.16); tone(1318, 0.16, 'triangle', 0.14, null, 0.07); }
    else if (name === 'hook') tone(300, 0.18, 'sawtooth', 0.08, 520);
    else if (name === 'spook') tone(400, 0.2, 'sine', 0.08, 160);
    else if (name === 'run') noise(0.3, 0.06);
    else if (name === 'snap') { noise(0.1, 0.2); tone(1400, 0.08, 'square', 0.06, 300); }
    else if (name === 'land') { tone(523, 0.14, 'triangle', 0.14); tone(659, 0.14, 'triangle', 0.14, null, 0.09); tone(784, 0.22, 'triangle', 0.14, null, 0.18); }
    else if (name === 'sell') { tone(988, 0.09, 'square', 0.06); tone(1318, 0.14, 'square', 0.06, null, 0.06); }
    else if (name === 'buy') tone(740, 0.16, 'triangle', 0.12, 990);
  }

  return { play };
}
