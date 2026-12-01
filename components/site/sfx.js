// Tiny synthesized sound effects for the kaiju game (Web Audio, no files to download).
// Kept quiet on purpose: the blast is a soft thump, not a bang.

let ctx = null;
let noiseBuffer = null;

// On/off switch, remembered in localStorage. Sound is on until the visitor turns it off.
const MUTE_KEY = "sfx-muted";
export const SFX_EVENT = "sfx-change";

export function isMuted() {
    try {
        return localStorage.getItem(MUTE_KEY) === "1";
    } catch {
        return false;
    }
}

export function setMuted(muted) {
    try {
        localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
    } catch {}
    if (muted && ctx?.state === "running") ctx.suspend().catch(() => {});
    window.dispatchEvent(new Event(SFX_EVENT));
}

function audio() {
    if (typeof window === "undefined" || isMuted()) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
}

function noise(ac) {
    if (noiseBuffer) return noiseBuffer;
    noiseBuffer = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return noiseBuffer;
}

// Volume envelope: quick attack, exponential fade
function envelope(ac, peak, attack, decay) {
    const gain = ac.createGain();
    const t = ac.currentTime;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    gain.connect(ac.destination);
    return gain;
}

// Charging: a soft hum whose pitch climbs to "full" after fullSec, then higher still towards ULTIMATE.
// Returns stop(), which fades it out.
export function startCharge(fullSec, ultimateSec) {
    const ac = audio();
    if (!ac) return () => {};
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.linearRampToValueAtTime(330, t + fullSec);
    osc.frequency.linearRampToValueAtTime(660, t + fullSec + ultimateSec);
    // A slight wobble so it sounds like it is powering up
    const lfo = ac.createOscillator();
    const lfoGain = ac.createGain();
    lfo.frequency.setValueAtTime(5, t);
    lfo.frequency.linearRampToValueAtTime(14, t + fullSec + ultimateSec);
    lfoGain.gain.value = 6;
    lfo.connect(lfoGain).connect(osc.frequency);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.035, t + 0.15);
    gain.gain.linearRampToValueAtTime(0.05, t + fullSec + ultimateSec);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    lfo.start(t);
    let stopped = false;
    return () => {
        if (stopped) return;
        stopped = true;
        const now = ac.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
        osc.stop(now + 0.15);
        lfo.stop(now + 0.15);
    };
}

// The kaiju's voice: a short growl when hit, a long falling roar at K.O., a rising roar when the next one appears
export function playRoar(kind = "hurt") {
    const ac = audio();
    if (!ac) return;
    const t = ac.currentTime;
    const shape = { hurt: [220, 130, 0.45], ko: [180, 60, 1.1], rise: [90, 200, 0.8] }[kind] || [220, 130, 0.45];
    const [from, to, length] = shape;
    const osc = ac.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    // Growl: fast wobble on the pitch
    const lfo = ac.createOscillator();
    const lfoGain = ac.createGain();
    lfo.frequency.value = 28;
    lfoGain.gain.value = 18;
    lfo.connect(lfoGain).connect(osc.frequency);
    const low = ac.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 900;
    osc.connect(low).connect(envelope(ac, 0.045, 0.05, length));
    osc.start(t);
    lfo.start(t);
    osc.stop(t + length + 0.1);
    lfo.stop(t + length + 0.1);
}

// Launch: a short rising whoosh, bigger rockets a little longer
export function playLaunch(level = "50") {
    const ac = audio();
    if (!ac) return;
    const length = level === "ultimate" ? 0.9 : level === "100" ? 0.6 : 0.45;
    const t = ac.currentTime;
    const src = ac.createBufferSource();
    src.buffer = noise(ac);
    const band = ac.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = 1.2;
    band.frequency.setValueAtTime(400, t);
    band.frequency.exponentialRampToValueAtTime(2600, t + length);
    src.connect(band).connect(envelope(ac, 0.05, 0.05, length));
    src.start(t);
    src.stop(t + length + 0.1);
}

// Impact: a low thump plus a muffled rumble of noise. ULTIMATE rumbles longer, still not loud.
export function playBlast(level = "50") {
    const ac = audio();
    if (!ac) return;
    const t = ac.currentTime;
    const peak = level === "ultimate" ? 0.16 : level === "100" ? 0.12 : 0.09;
    const tail = level === "ultimate" ? 2.2 : level === "100" ? 0.9 : 0.6;

    const thump = ac.createOscillator();
    thump.type = "sine";
    thump.frequency.setValueAtTime(120, t);
    thump.frequency.exponentialRampToValueAtTime(38, t + 0.35);
    thump.connect(envelope(ac, peak, 0.01, 0.45));
    thump.start(t);
    thump.stop(t + 0.5);

    const rumble = ac.createBufferSource();
    rumble.buffer = noise(ac);
    rumble.loop = true;
    const low = ac.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.setValueAtTime(900, t);
    low.frequency.exponentialRampToValueAtTime(120, t + tail);
    rumble.connect(low).connect(envelope(ac, peak * 0.7, 0.02, tail));
    rumble.start(t);
    rumble.stop(t + tail + 0.1);
}
