/* ============================================================================
 * CROSSFLOW — 2D Traffic Control Game
 * Clean, zero-dependency HTML5 Canvas engine with modular maps,
 * arc-length Bezier path following, OBB collision detection, pedestrian
 * crossings, Day/Dusk/Night lighting, and procedural Web Audio SFX.
 * ============================================================================ */

(() => {
  "use strict";

  const WORLD_W = 1000;
  const WORLD_H = 700;
  const STORAGE_KEY = "crossflow_save_v1";

  /* --------------------------------------------------------------------------
   * THEMES (Day, Dusk, Night)
   * -------------------------------------------------------------------------- */
  const THEMES = {
    day: {
      grass: "#c6dab5",
      grassStripe: "#bdd2ab",
      park: "#b3cd9f",
      sidewalk: "#ece6db",
      curb: "#cfc8ba",
      asphalt: "#3f454f",
      asphaltShade: "#373c45",
      junctionBox: "#434954",
      marking: "#f4f1ea",
      yellowLine: "#f0be3d",
      crosswalk: "#f5f2ec",
      stopLine: "#faf7f2",
      shadow: "rgba(32, 42, 28, 0.22)",
      buildingShadow: "rgba(34, 44, 30, 0.26)",
      buildings: [
        { roof: "#e9dfd1", wall: "#d3c6b4", accent: "#c47d5e" },
        { roof: "#dde5e8", wall: "#becad0", accent: "#5b8fa8" },
        { roof: "#ebe2d0", wall: "#d6cab3", accent: "#7ea172" },
        { roof: "#e3dce6", wall: "#c7bccd", accent: "#9a7ba8" },
        { roof: "#f0e6d8", wall: "#d7cbb9", accent: "#d49c57" },
      ],
      trees: ["#6e9e5c", "#5d8c4d", "#7eac66", "#83ab5e"],
      treeTrunk: "#6e5540",
      water: "#73b8d4",
      waterRim: "#e8e2d7",
      bench: "#b0845a",
      ambientOverlay: null,
      headlights: false,
      windowsLit: false,
      lampGlow: false,
    },
    dusk: {
      grass: "#69715e",
      grassStripe: "#616856",
      park: "#58624f",
      sidewalk: "#9c8f87",
      curb: "#786c66",
      asphalt: "#32333e",
      asphaltShade: "#2b2c36",
      junctionBox: "#383945",
      marking: "#efe3d0",
      yellowLine: "#f2ae3b",
      crosswalk: "#e9dcc9",
      stopLine: "#f5ead8",
      shadow: "rgba(22, 16, 28, 0.34)",
      buildingShadow: "rgba(20, 14, 28, 0.38)",
      buildings: [
        { roof: "#9c7e74", wall: "#7c6159", accent: "#d98256" },
        { roof: "#7e8591", wall: "#616875", accent: "#d9a268" },
        { roof: "#9b8c78", wall: "#7a6d5c", accent: "#8c9c70" },
        { roof: "#8b7a8c", wall: "#6b5d6c", accent: "#d98a7c" },
        { roof: "#a38c76", wall: "#826e5c", accent: "#e5b067" },
      ],
      trees: ["#4d694b", "#415940", "#5b734f", "#647049"],
      treeTrunk: "#4f3b2e",
      water: "#527c99",
      waterRim: "#8f837c",
      bench: "#73543d",
      ambientOverlay: "rgba(245, 145, 75, 0.09)",
      headlights: true,
      windowsLit: true,
      lampGlow: true,
    },
    night: {
      grass: "#1e2e2b",
      grassStripe: "#1b2926",
      park: "#182624",
      sidewalk: "#3a4350",
      curb: "#2a313c",
      asphalt: "#1e242e",
      asphaltShade: "#181d26",
      junctionBox: "#232a36",
      marking: "#d4dbe5",
      yellowLine: "#ebb63f",
      crosswalk: "#cbd3de",
      stopLine: "#dce3ec",
      shadow: "rgba(4, 8, 16, 0.5)",
      buildingShadow: "rgba(4, 8, 16, 0.55)",
      buildings: [
        { roof: "#36404f", wall: "#262f3b", accent: "#4d7aa8" },
        { roof: "#3a3d4d", wall: "#292c39", accent: "#d49a54" },
        { roof: "#314147", wall: "#223036", accent: "#509e8f" },
        { roof: "#3c394a", wall: "#2b2836", accent: "#8c6ca8" },
        { roof: "#38414d", wall: "#28303a", accent: "#c97963" },
      ],
      trees: ["#264234", "#1f382b", "#2d4d3a", "#2a4530"],
      treeTrunk: "#2b221a",
      water: "#1c4a66",
      waterRim: "#3d4857",
      bench: "#4d3e32",
      ambientOverlay: "rgba(10, 22, 46, 0.14)",
      headlights: true,
      windowsLit: true,
      lampGlow: true,
    },
  };

  /* --------------------------------------------------------------------------
   * VEHICLE TYPES
   * -------------------------------------------------------------------------- */
  const VEHICLE_PALETTES = {
    sedan: ["#d95d4b", "#487eb0", "#e6b84c", "#5fa382", "#e8e3d9", "#7b8fa3", "#c97a63", "#5c7ca8"],
    suv: ["#3d6e70", "#8c5c4a", "#52657a", "#b89c6a", "#dcd9d2", "#5d7a5e"],
    sport: ["#e63946", "#f59e0b", "#0ea5e9", "#f43f5e", "#10b981", "#f97316"],
    bus: ["#e5a93c", "#4b82b8", "#d96b43", "#4c9678"],
    truck: ["#d8dce3", "#5a728a", "#c47a4b", "#4f7a65", "#a85c5c"],
    ambulance: ["#fafaf7"],
  };

  const VEHICLE_SPECS = {
    sedan: { length: 38, width: 19, maxSpeed: 132, accel: 135, decel: 250, score: 10, patience: 18, weight: 0.44 },
    suv: { length: 44, width: 21, maxSpeed: 118, accel: 112, decel: 225, score: 15, patience: 19, weight: 0.22 },
    sport: { length: 39, width: 19, maxSpeed: 162, accel: 175, decel: 280, score: 20, patience: 15, weight: 0.13 },
    bus: { length: 64, width: 23, maxSpeed: 96, accel: 78, decel: 185, score: 25, patience: 17, weight: 0.11 },
    truck: { length: 58, width: 22, maxSpeed: 92, accel: 74, decel: 175, score: 25, patience: 18, weight: 0.10 },
    ambulance: { length: 48, width: 21, maxSpeed: 166, accel: 165, decel: 270, score: 100, patience: 14, weight: 0 },
  };

  const WAVES = [
    { start: 0, clock: "06:00", phase: "Morning", spawnMin: 1.85, spawnMax: 2.55, ambChance: 0.04, pedRate: 0.16, maxActive: 16 },
    { start: 28, clock: "08:30", phase: "Rush Hour", spawnMin: 1.25, spawnMax: 1.85, ambChance: 0.08, pedRate: 0.22, maxActive: 24 },
    { start: 62, clock: "12:00", phase: "Lunch Flow", spawnMin: 1.05, spawnMax: 1.60, ambChance: 0.09, pedRate: 0.26, maxActive: 28 },
    { start: 100, clock: "17:30", phase: "Evening Peak", spawnMin: 0.85, spawnMax: 1.35, ambChance: 0.11, pedRate: 0.24, maxActive: 34 },
    { start: 145, clock: "21:00", phase: "Night Drift", spawnMin: 0.72, spawnMax: 1.18, ambChance: 0.12, pedRate: 0.18, maxActive: 38 },
    { start: 195, clock: "00:00", phase: "Overtime", spawnMin: 0.60, spawnMax: 1.02, ambChance: 0.13, pedRate: 0.18, maxActive: 44 },
  ];

  const BEST_DEFAULT = { level1: 0, level2: 0, crossroads: 0, avenue: 0, metro: 0, grid: 0 };
  const LEVEL_TARGETS = { level1: 10, level2: 20 };
  const LEVEL_TIME_LIMITS = { level1: 180, level2: 240 };
  const SAFE_CLEAR_BONUS = 5;
  const EMERGENCY_PRIORITY_DISTANCE = 260;
  const EMERGENCY_CLEARANCE_TIME = 0.85;

  /* --------------------------------------------------------------------------
   * SOUND ENGINE (Web Audio API)
   * -------------------------------------------------------------------------- */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.lastHornAt = 0;
      this.lastChimeAt = 0;
      this.trafficActive = false;
      this.trafficNodes = null;
    }

    unlock() {
      try {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          this.ctx = new AC();
        }
        if (this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }
      } catch (_) {}
    }

    setMuted(m) {
      this.muted = m;
      if (m) {
        this._stopTrafficLoop();
      } else if (this.trafficActive) {
        this._startTrafficLoop();
      }
    }

    setTrafficActive(active) {
      this.trafficActive = active;
      if (active && !this.muted) {
        this._startTrafficLoop();
      } else {
        this._stopTrafficLoop();
      }
    }

    _startTrafficLoop() {
      if (!this.ctx || this.ctx.state === "closed" || this.muted || !this.trafficActive || this.trafficNodes) return;

      const now = this.ctx.currentTime;
      const bufferLength = Math.floor(this.ctx.sampleRate * 2);
      const buffer = this.ctx.createBuffer(1, bufferLength, this.ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < bufferLength; i++) samples[i] = Math.random() * 2 - 1;

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const highpass = this.ctx.createBiquadFilter();
      highpass.type = "highpass";
      highpass.frequency.setValueAtTime(90, now);
      const lowpass = this.ctx.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.setValueAtTime(520, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.035, now + 0.8);
      const sweep = this.ctx.createOscillator();
      sweep.type = "sine";
      sweep.frequency.setValueAtTime(0.12, now);
      const sweepDepth = this.ctx.createGain();
      sweepDepth.gain.setValueAtTime(190, now);

      noise.connect(highpass).connect(lowpass).connect(gain).connect(this.ctx.destination);
      sweep.connect(sweepDepth);
      sweepDepth.connect(lowpass.frequency);
      this.trafficNodes = { noise, highpass, lowpass, gain, sweep, sweepDepth };
      noise.start(now);
      sweep.start(now);
    }

    _stopTrafficLoop() {
      const nodes = this.trafficNodes;
      if (!nodes) return;
      this.trafficNodes = null;

      if (this.ctx.state === "closed") return;
      const stopAt = this.ctx.currentTime + 0.14;
      nodes.gain.gain.cancelScheduledValues(this.ctx.currentTime);
      nodes.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.035);
      nodes.noise.onended = () => {
        nodes.noise.disconnect();
        nodes.highpass.disconnect();
        nodes.lowpass.disconnect();
        nodes.gain.disconnect();
        nodes.sweep.disconnect();
        nodes.sweepDepth.disconnect();
      };
      nodes.noise.stop(stopAt);
      nodes.sweep.stop(stopAt);
    }

    _ready() {
      return !this.muted && this.ctx && this.ctx.state === "running";
    }

    clickLight(state) {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = state === "green" ? "triangle" : "sine";
      const freq = state === "green" ? 560 : state === "yellow" ? 420 : 320;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(state === "green" ? 680 : 250, now + 0.055);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.075);
    }

    scoreChime(combo) {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      if (now - this.lastChimeAt < 0.09) return;
      this.lastChimeAt = now;
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0];
      const f = scale[Math.min(Math.max(0, combo - 1), scale.length - 1)];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.032, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    ambulanceBonus() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, now + i * 0.055);
        gain.gain.setValueAtTime(0.06, now + i * 0.055);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.22);
        osc.connect(gain).connect(this.ctx.destination);
        osc.start(now + i * 0.055);
        osc.stop(now + i * 0.055 + 0.23);
      });
    }

    sirenBlip() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.setValueAtTime(880, now + 0.14);
      osc.frequency.setValueAtTime(660, now + 0.28);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.04, now + 0.04);
      gain.gain.setValueAtTime(0.04, now + 0.34);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.46);
    }

    horn() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      if (now - this.lastHornAt < 0.7) return;
      this.lastHornAt = now;
      [392, 493.88].forEach((f) => {
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(f, now);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1200, now);
        gain.gain.setValueAtTime(0.025, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(filter).connect(gain).connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.13);
      });
    }

    crash() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      // Low impact thud
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(135, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.32);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.36);

      // Filtered noise crunch
      const len = Math.floor(this.ctx.sampleRate * 0.28);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1100, now);
      filter.Q.setValueAtTime(0.7, now);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.18, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      noise.connect(filter).connect(nGain).connect(this.ctx.destination);
      noise.start(now);
    }

    waveUp() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      [392, 493.88, 587.33].forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, now + i * 0.09);
        gain.gain.setValueAtTime(0.045, now + i * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.35);
        osc.connect(gain).connect(this.ctx.destination);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.36);
      });
    }

    allStop() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      [520, 415, 310].forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, now + i * 0.07);
        gain.gain.setValueAtTime(0.08, now + i * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.2);
        osc.connect(gain).connect(this.ctx.destination);
        osc.start(now + i * 0.07);
        osc.stop(now + i * 0.07 + 0.22);
      });
    }
  }

  /* --------------------------------------------------------------------------
   * PATH & GEOMETRY HELPERS
   * -------------------------------------------------------------------------- */
  function buildPolyline(points) {
    const out = [];
    let total = 0;
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (i > 0) {
        total += Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y);
      }
      out.push({ x: p.x, y: p.y, s: total, angle: 0 });
    }
    for (let i = 0; i < out.length; i++) {
      const prev = out[Math.max(0, i - 1)];
      const next = out[Math.min(out.length - 1, i + 1)];
      out[i].angle = Math.atan2(next.y - prev.y, next.x - prev.x);
    }
    return { pts: out, length: total };
  }

  function samplePath(path, s) {
    const pts = path.pts;
    if (s <= 0) return { x: pts[0].x, y: pts[0].y, angle: pts[0].angle };
    const last = pts[pts.length - 1];
    if (s >= last.s) return { x: last.x, y: last.y, angle: last.angle };

    let lo = 0;
    let hi = pts.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (pts[mid].s <= s) lo = mid;
      else hi = mid;
    }
    const a = pts[lo];
    const b = pts[hi];
    const span = b.s - a.s || 1;
    const t = (s - a.s) / span;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    return { x, y, angle };
  }

  function sampleQuadBezier(p0, p1, p2, steps = 20) {
    const arr = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const it = 1 - t;
      arr.push({
        x: it * it * p0.x + 2 * it * t * p1.x + t * t * p2.x,
        y: it * it * p0.y + 2 * it * t * p1.y + t * t * p2.y,
      });
    }
    return arr;
  }

  function intersectLines(p0, d0, p1, d1) {
    const cross = d0.x * d1.y - d0.y * d1.x;
    if (Math.abs(cross) < 1e-4) {
      return { x: (p0.x + p1.x) * 0.5, y: (p0.y + p1.y) * 0.5 };
    }
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const t = (dx * d1.y - dy * d1.x) / cross;
    return { x: p0.x + d0.x * t, y: p0.y + d0.y * t };
  }

  /* Separating Axis Theorem for Oriented Bounding Boxes */
  function getOBBCorners(x, y, angle, halfL, halfW) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const fx = c * halfL;
    const fy = s * halfL;
    const rx = -s * halfW;
    const ry = c * halfW;
    return [
      { x: x + fx + rx, y: y + fy + ry },
      { x: x + fx - rx, y: y + fy - ry },
      { x: x - fx - rx, y: y - fy - ry },
      { x: x - fx + rx, y: y - fy + ry },
    ];
  }

  function obbOverlap(a, b) {
    const axes = [
      { x: Math.cos(a.angle), y: Math.sin(a.angle) },
      { x: -Math.sin(a.angle), y: Math.cos(a.angle) },
      { x: Math.cos(b.angle), y: Math.sin(b.angle) },
      { x: -Math.sin(b.angle), y: Math.cos(b.angle) },
    ];
    const ca = getOBBCorners(a.x, a.y, a.angle, a.hitHalfL, a.hitHalfW);
    const cb = getOBBCorners(b.x, b.y, b.angle, b.hitHalfL, b.hitHalfW);

    for (let i = 0; i < 4; i++) {
      const ax = axes[i];
      let minA = Infinity, maxA = -Infinity;
      let minB = Infinity, maxB = -Infinity;
      for (let k = 0; k < 4; k++) {
        const pa = ca[k].x * ax.x + ca[k].y * ax.y;
        if (pa < minA) minA = pa;
        if (pa > maxA) maxA = pa;
        const pb = cb[k].x * ax.x + cb[k].y * ax.y;
        if (pb < minB) minB = pb;
        if (pb > maxB) maxB = pb;
      }
      if (maxA <= minB || maxB <= minA) return false;
    }
    return true;
  }

  function sweptOBBOverlap(a, b) {
    const prevAX = Number.isFinite(a.prevX) ? a.prevX : a.x;
    const prevAY = Number.isFinite(a.prevY) ? a.prevY : a.y;
    const prevBX = Number.isFinite(b.prevX) ? b.prevX : b.x;
    const prevBY = Number.isFinite(b.prevY) ? b.prevY : b.y;
    const prevAAngle = Number.isFinite(a.prevAngle) ? a.prevAngle : a.angle;
    const prevBAngle = Number.isFinite(b.prevAngle) ? b.prevAngle : b.angle;
    const relX = prevAX - prevBX;
    const relY = prevAY - prevBY;
    const relMoveX = (a.x - prevAX) - (b.x - prevBX);
    const relMoveY = (a.y - prevAY) - (b.y - prevBY);
    const relMoveSq = relMoveX * relMoveX + relMoveY * relMoveY;
    const closestT = relMoveSq > 0
      ? Math.max(0, Math.min(1, -(relX * relMoveX + relY * relMoveY) / relMoveSq))
      : 0;
    const closestX = relX + relMoveX * closestT;
    const closestY = relY + relMoveY * closestT;
    const radiusA = Math.hypot(a.hitHalfL, a.hitHalfW);
    const radiusB = Math.hypot(b.hitHalfL, b.hitHalfW);
    const radius = radiusA + radiusB;
    if (closestX * closestX + closestY * closestY > radius * radius) return false;

    const angleDeltaA = Math.atan2(Math.sin(a.angle - prevAAngle), Math.cos(a.angle - prevAAngle));
    const angleDeltaB = Math.atan2(Math.sin(b.angle - prevBAngle), Math.cos(b.angle - prevBAngle));
    const sweepDistance = Math.max(
      Math.sqrt(relMoveSq),
      Math.abs(angleDeltaA) * radiusA,
      Math.abs(angleDeltaB) * radiusB
    );
    const steps = Math.max(1, Math.ceil(sweepDistance / 4));

    // Substep relative movement so fast vehicles cannot pass through between frames.
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const aAt = {
        x: prevAX + (a.x - prevAX) * t,
        y: prevAY + (a.y - prevAY) * t,
        angle: prevAAngle + angleDeltaA * t,
        hitHalfL: a.hitHalfL,
        hitHalfW: a.hitHalfW,
      };
      const bAt = {
        x: prevBX + (b.x - prevBX) * t,
        y: prevBY + (b.y - prevBY) * t,
        angle: prevBAngle + angleDeltaB * t,
        hitHalfL: b.hitHalfL,
        hitHalfW: b.hitHalfW,
      };
      if (obbOverlap(aAt, bAt)) return true;
    }
    return false;
  }

  /* --------------------------------------------------------------------------
   * MAP BUILDER (Crossroads, Grand Avenue, Twin Metro)
   * Right-hand traffic convention throughout.
   * -------------------------------------------------------------------------- */
  const DIR_VECS = {
    N: { x: 0, y: 1 },   // Coming FROM North, heading South (+y)
    S: { x: 0, y: -1 },  // Coming FROM South, heading North (-y)
    W: { x: 1, y: 0 },   // Coming FROM West, heading East (+x)
    E: { x: -1, y: 0 },  // Coming FROM East, heading West (-x)
  };

  const RIGHT_VECS = {
    // Perpendicular right vector relative to heading
    N: { x: -1, y: 0 }, // heading +y → right is -x (West half)
    S: { x: 1, y: 0 },  // heading -y → right is +x (East half)
    W: { x: 0, y: 1 },  // heading +x → right is +y (South half)
    E: { x: 0, y: -1 }, // heading -x → right is -y (North half)
  };

  const EXIT_DIRS = {
    N: { straight: "S", right: "W", left: "E" }, // exits toward bottom/left/right
    S: { straight: "N", right: "E", left: "W" },
    W: { straight: "E", right: "S", left: "N" },
    E: { straight: "W", right: "N", left: "S" },
  };

  const OUT_VECS = {
    N: { x: 0, y: -1 },
    S: { x: 0, y: 1 },
    W: { x: -1, y: 0 },
    E: { x: 1, y: 0 },
  };

  const OPP_DIR = { N: "S", S: "N", E: "W", W: "E" };

  function buildRoutePath(startPt, stopPt, dirVec, exitDir, laneOffset, jcx, jcy, stopDist, endDist, nextHandoff) {
    const outVec = OUT_VECS[exitDir];
    // For exiting road, the vehicle drives on the RIGHT side relative to outVec
    // right-of-outVec = (-outVec.y, outVec.x)
    const exitRight = { x: -outVec.y, y: outVec.x };
    const exitStart = {
      x: jcx + outVec.x * stopDist + exitRight.x * laneOffset,
      y: jcy + outVec.y * stopDist + exitRight.y * laneOffset,
    };
    const exitEnd = nextHandoff
      ? { x: nextHandoff.x, y: nextHandoff.y }
      : {
          x: jcx + outVec.x * endDist + exitRight.x * laneOffset,
          y: jcy + outVec.y * endDist + exitRight.y * laneOffset,
        };

    const isStraight = Math.abs(dirVec.x * outVec.x + dirVec.y * outVec.y) > 0.9;
    let rawTurn = [];
    if (isStraight) {
      rawTurn = [stopPt, exitStart];
    } else {
      const ctrl = intersectLines(stopPt, dirVec, exitStart, { x: -outVec.x, y: -outVec.y });
      rawTurn = sampleQuadBezier(stopPt, ctrl, exitStart, 22);
    }

    // Build path and record exact stopS and turnEndS
    const prefix = buildPolyline([startPt, stopPt]);
    const stopS = prefix.length;
    const turnOnly = buildPolyline(rawTurn);
    const turnEndS = stopS + turnOnly.length;

    const combined = [startPt, ...rawTurn];
    if (!nextHandoff) {
      combined.push(exitEnd);
    }
    const full = buildPolyline(combined);
    return { path: full, stopS, turnEndS, exitStart, exitEnd, nextHandoff };
  }

  function createCrossroadsMap() {
    const jcx = 500, jcy = 350;
    const roadHalf = 52;
    const laneOffset = 26;
    const stopDist = 80;
    const spawnDist = 420;
    const exitDist = 620;

    const junction = {
      id: "j0",
      cx: jcx,
      cy: jcy,
      roadHalf,
      stopDist,
      cwOffset: roadHalf + 4,
      cwWidth: 20,
      signals: {},
    };

    const approaches = [];
    const keyMap = { N: "W", S: "S", E: "D", W: "A" };
    const arrowKeys = { N: "ArrowUp", S: "ArrowDown", E: "ArrowRight", W: "ArrowLeft" };

    ["N", "S", "E", "W"].forEach((dir, idx) => {
      const dVec = DIR_VECS[dir];
      const rVec = RIGHT_VECS[dir];
      const startPt = {
        x: jcx - dVec.x * spawnDist + rVec.x * laneOffset,
        y: jcy - dVec.y * spawnDist + rVec.y * laneOffset,
      };
      // Clamp starting distance nicely off-screen
      if (dir === "N") startPt.y = -68;
      if (dir === "S") startPt.y = WORLD_H + 68;
      if (dir === "W") startPt.x = -68;
      if (dir === "E") startPt.x = WORLD_W + 68;

      const stopPt = {
        x: jcx - dVec.x * stopDist + rVec.x * laneOffset,
        y: jcy - dVec.y * stopDist + rVec.y * laneOffset,
      };

      const sigId = `j0:${dir}`;
      const isVertical = dir === "N" || dir === "S";
      junction.signals[dir] = {
        id: sigId,
        jId: "j0",
        dir,
        state: isVertical ? "green" : "red",
        targetState: isVertical ? "green" : "red",
        yellowTimer: 0,
        pendingGreenTimer: 0,
        keyLabel: keyMap[dir],
        keyCode: keyMap[dir].toLowerCase(),
        arrowKey: arrowKeys[dir],
        // Position the visible signal post on the right-side corner of the approaching lane
        postX: jcx - dVec.x * (roadHalf + 30) + rVec.x * (roadHalf + 26),
        postY: jcy - dVec.y * (roadHalf + 30) + rVec.y * (roadHalf + 26),
        // Generous click zone covering the approach lane near stop line + post
        zoneX: jcx - dVec.x * (stopDist + 75) + rVec.x * laneOffset,
        zoneY: jcy - dVec.y * (stopDist + 75) + rVec.y * laneOffset,
        zoneW: isVertical ? roadHalf + 18 : 165,
        zoneH: isVertical ? 165 : roadHalf + 18,
      };

      const routes = {};
      ["straight", "left", "right"].forEach((turn) => {
        const exitDir = EXIT_DIRS[dir][turn];
        routes[turn] = buildRoutePath(startPt, stopPt, dVec, exitDir, laneOffset, jcx, jcy, stopDist, exitDist, null);
      });

      approaches.push({
        id: `j0:${dir}:0`,
        jId: "j0",
        dir,
        laneIdx: 0,
        laneOffset,
        startPt,
        stopPt,
        dirVec: dVec,
        signalId: sigId,
        allowedTurns: ["straight", "straight", "straight", "left", "right"],
        routes,
        canSpawn: true,
      });
    });

    // Crosswalks (one across each road edge)
    const crosswalks = [
      { id: "cwN", jId: "j0", blockDir: "N", x1: jcx - roadHalf + 6, y1: jcy - roadHalf - 14, x2: jcx + roadHalf - 6, y2: jcy - roadHalf - 14, horiz: true },
      { id: "cwS", jId: "j0", blockDir: "S", x1: jcx - roadHalf + 6, y1: jcy + roadHalf + 14, x2: jcx + roadHalf - 6, y2: jcy + roadHalf + 14, horiz: true },
      { id: "cwW", jId: "j0", blockDir: "W", x1: jcx - roadHalf - 14, y1: jcy - roadHalf + 6, x2: jcx - roadHalf - 14, y2: jcy + roadHalf - 6, horiz: false },
      { id: "cwE", jId: "j0", blockDir: "E", x1: jcx + roadHalf + 14, y1: jcy - roadHalf + 6, x2: jcx + roadHalf + 14, y2: jcy + roadHalf - 6, horiz: false },
    ];

    // City Blocks / Props (kept clear of sidewalks)
    const buildings = [
      // Top-left quadrant
      { x: 58, y: 42, w: 120, h: 90, p: 0 },
      { x: 205, y: 55, w: 105, h: 78, p: 1 },
      { x: 64, y: 158, w: 92, h: 82, p: 2 },
      // Top-right quadrant
      { x: 650, y: 46, w: 126, h: 88, p: 1 },
      { x: 805, y: 58, w: 130, h: 112, p: 3 },
      { x: 825, y: 190, w: 112, h: 66, p: 4 },
      // Bottom-left quadrant
      { x: 62, y: 460, w: 130, h: 96, p: 4 },
      { x: 215, y: 515, w: 110, h: 112, p: 0 },
      { x: 68, y: 580, w: 118, h: 78, p: 2 },
      // Bottom-right quadrant
      { x: 655, y: 490, w: 118, h: 115, p: 2 },
      { x: 802, y: 468, w: 132, h: 88, p: 0 },
      { x: 810, y: 580, w: 112, h: 76, p: 1 },
    ];

    const trees = [
      { x: 350, y: 80, r: 22 }, { x: 382, y: 130, r: 17 }, { x: 336, y: 200, r: 19 },
      { x: 225, y: 202, r: 20 }, { x: 185, y: 222, r: 15 }, { x: 280, y: 182, r: 16 },
      { x: 618, y: 105, r: 20 }, { x: 642, y: 192, r: 22 }, { x: 702, y: 198, r: 18 }, { x: 760, y: 224, r: 16 },
      { x: 365, y: 488, r: 22 }, { x: 318, y: 472, r: 17 }, { x: 245, y: 462, r: 18 }, { x: 382, y: 585, r: 20 },
      { x: 618, y: 476, r: 18 }, { x: 750, y: 468, r: 16 }, { x: 625, y: 610, r: 21 }, { x: 750, y: 625, r: 18 },
      { x: 32, y: 212, r: 15 }, { x: 960, y: 112, r: 18 }, { x: 958, y: 530, r: 19 }, { x: 34, y: 535, r: 16 },
    ];

    const fountains = [{ x: 280, y: 215, r: 0 }, { x: 718, y: 205, r: 0 }];
    // Actually place a charming plaza fountain in top-right corner park
    const plaza = { x: 620, y: 155, w: 170, h: 98, fx: 705, fy: 204, fr: 22 };

    return {
      id: "crossroads",
      name: "Crossroads",
      roadHalf,
      lanesPerDir: 1,
      laneWidth: 52,
      roads: [
        { orient: "v", cx: jcx, half: roadHalf },
        { orient: "h", cy: jcy, half: roadHalf },
      ],
      junctions: [junction],
      approaches,
      crosswalks,
      buildings,
      trees: trees.filter((t) => !(t.x > plaza.x - 10 && t.x < plaza.x + plaza.w + 10 && t.y > plaza.y - 10 && t.y < plaza.y + plaza.h + 10)),
      plazas: [plaza],
      pedEnabled: true,
    };
  }

  function createAvenueMap() {
    const jcx = 500, jcy = 350;
    const roadHalf = 82;
    const laneOffsets = [21, 61]; // 0 = inner (left/straight), 1 = outer (right/straight)
    const stopDist = 110;
    const exitDist = 660;

    const junction = {
      id: "j0",
      cx: jcx,
      cy: jcy,
      roadHalf,
      stopDist,
      cwOffset: roadHalf + 4,
      cwWidth: 22,
      signals: {},
    };

    const approaches = [];
    const keyMap = { N: "W", S: "S", E: "D", W: "A" };
    const arrowKeys = { N: "ArrowUp", S: "ArrowDown", E: "ArrowRight", W: "ArrowLeft" };

    ["N", "S", "E", "W"].forEach((dir) => {
      const dVec = DIR_VECS[dir];
      const rVec = RIGHT_VECS[dir];
      const isVertical = dir === "N" || dir === "S";
      const sigId = `j0:${dir}`;

      junction.signals[dir] = {
        id: sigId,
        jId: "j0",
        dir,
        state: isVertical ? "green" : "red",
        targetState: isVertical ? "green" : "red",
        yellowTimer: 0,
        pendingGreenTimer: 0,
        keyLabel: keyMap[dir],
        keyCode: keyMap[dir].toLowerCase(),
        arrowKey: arrowKeys[dir],
        postX: jcx - dVec.x * (roadHalf + 30) + rVec.x * (roadHalf + 26),
        postY: jcy - dVec.y * (roadHalf + 30) + rVec.y * (roadHalf + 26),
        zoneX: jcx - dVec.x * (stopDist + 76) + rVec.x * (roadHalf * 0.5),
        zoneY: jcy - dVec.y * (stopDist + 76) + rVec.y * (roadHalf * 0.5),
        zoneW: isVertical ? roadHalf + 22 : 170,
        zoneH: isVertical ? 170 : roadHalf + 22,
      };

      laneOffsets.forEach((laneOff, laneIdx) => {
        const startPt = {
          x: jcx - dVec.x * 460 + rVec.x * laneOff,
          y: jcy - dVec.y * 460 + rVec.y * laneOff,
        };
        if (dir === "N") startPt.y = -68;
        if (dir === "S") startPt.y = WORLD_H + 68;
        if (dir === "W") startPt.x = -68;
        if (dir === "E") startPt.x = WORLD_W + 68;

        const stopPt = {
          x: jcx - dVec.x * stopDist + rVec.x * laneOff,
          y: jcy - dVec.y * stopDist + rVec.y * laneOff,
        };

        const allowedTurns = laneIdx === 0 ? ["straight", "straight", "left"] : ["straight", "straight", "right"];
        const routes = {};
        ["straight", "left", "right"].forEach((turn) => {
          const exitDir = EXIT_DIRS[dir][turn];
          routes[turn] = buildRoutePath(startPt, stopPt, dVec, exitDir, laneOff, jcx, jcy, stopDist, exitDist, null);
        });

        approaches.push({
          id: `j0:${dir}:${laneIdx}`,
          jId: "j0",
          dir,
          laneIdx,
          laneOffset: laneOff,
          startPt,
          stopPt,
          dirVec: dVec,
          signalId: sigId,
          allowedTurns,
          routes,
          canSpawn: true,
        });
      });
    });

    const crosswalks = [
      { id: "cwN", jId: "j0", blockDir: "N", x1: jcx - roadHalf + 8, y1: jcy - roadHalf - 14, x2: jcx + roadHalf - 8, y2: jcy - roadHalf - 14, horiz: true },
      { id: "cwS", jId: "j0", blockDir: "S", x1: jcx - roadHalf + 8, y1: jcy + roadHalf + 14, x2: jcx + roadHalf - 8, y2: jcy + roadHalf + 14, horiz: true },
      { id: "cwW", jId: "j0", blockDir: "W", x1: jcx - roadHalf - 14, y1: jcy - roadHalf + 8, x2: jcx - roadHalf - 14, y2: jcy + roadHalf - 8, horiz: false },
      { id: "cwE", jId: "j0", blockDir: "E", x1: jcx + roadHalf + 14, y1: jcy - roadHalf + 8, x2: jcx + roadHalf + 14, y2: jcy + roadHalf - 8, horiz: false },
    ];

    const buildings = [
      { x: 46, y: 36, w: 145, h: 98, p: 1 },
      { x: 218, y: 40, w: 120, h: 94, p: 0 },
      { x: 46, y: 152, w: 118, h: 72, p: 3 },
      { x: 650, y: 38, w: 138, h: 96, p: 2 },
      { x: 814, y: 44, w: 138, h: 108, p: 0 },
      { x: 822, y: 172, w: 126, h: 62, p: 4 },
      { x: 46, y: 472, w: 138, h: 86, p: 2 },
      { x: 208, y: 515, w: 135, h: 125, p: 1 },
      { x: 46, y: 580, w: 136, h: 82, p: 4 },
      { x: 650, y: 486, w: 134, h: 126, p: 3 },
      { x: 810, y: 474, w: 142, h: 90, p: 0 },
      { x: 816, y: 584, w: 132, h: 78, p: 2 },
    ];

    const trees = [
      { x: 368, y: 74, r: 20 }, { x: 358, y: 152, r: 17 }, { x: 212, y: 196, r: 18 }, { x: 278, y: 192, r: 16 },
      { x: 632, y: 182, r: 20 }, { x: 702, y: 188, r: 17 }, { x: 775, y: 196, r: 16 },
      { x: 342, y: 478, r: 18 }, { x: 268, y: 478, r: 16 }, { x: 374, y: 590, r: 19 },
      { x: 632, y: 638, r: 18 }, { x: 750, y: 636, r: 16 },
    ];

    return {
      id: "avenue",
      name: "Grand Avenue",
      roadHalf,
      lanesPerDir: 2,
      laneWidth: 41,
      roads: [
        { orient: "v", cx: jcx, half: roadHalf },
        { orient: "h", cy: jcy, half: roadHalf },
      ],
      junctions: [junction],
      approaches,
      crosswalks,
      buildings,
      trees,
      plazas: [],
      pedEnabled: true,
    };
  }

  function createMetroMap() {
    const roadHalf = 46;
    const laneOffset = 23;
    const stopDist = 72;
    const exitDist = 660;
    const j0x = 315, j1x = 685, jy = 350;

    const j0 = { id: "j0", cx: j0x, cy: jy, roadHalf, stopDist, cwOffset: roadHalf + 4, cwWidth: 18, signals: {} };
    const j1 = { id: "j1", cx: j1x, cy: jy, roadHalf, stopDist, cwOffset: roadHalf + 4, cwWidth: 18, signals: {} };

    const keyLabels0 = { N: "1", W: "2", S: "3", E: "4" };
    const keyLabels1 = { N: "7", W: "8", S: "9", E: "0" };

    const approaches = [];

    function addJunctionApproaches(j, labels, initialVertGreen) {
      const isLeft = j.id === "j0";
      ["N", "S", "E", "W"].forEach((dir) => {
        const dVec = DIR_VECS[dir];
        const rVec = RIGHT_VECS[dir];
        const isVertical = dir === "N" || dir === "S";
        const isInternal = (isLeft && dir === "E") || (!isLeft && dir === "W");

        let startPt;
        if (isInternal) {
          // Starts right at the other junction's exit edge
          const otherX = isLeft ? j1x : j0x;
          startPt = {
            x: otherX + (isLeft ? -stopDist : stopDist),
            y: jy + rVec.y * laneOffset,
          };
        } else {
          startPt = {
            x: j.cx - dVec.x * 460 + rVec.x * laneOffset,
            y: j.cy - dVec.y * 460 + rVec.y * laneOffset,
          };
          if (dir === "N") startPt.y = -68;
          if (dir === "S") startPt.y = WORLD_H + 68;
          if (dir === "W") startPt.x = -68;
          if (dir === "E") startPt.x = WORLD_W + 68;
        }

        const stopPt = {
          x: j.cx - dVec.x * stopDist + rVec.x * laneOffset,
          y: j.cy - dVec.y * stopDist + rVec.y * laneOffset,
        };

        const sigId = `${j.id}:${dir}`;
        const defaultGreen = isVertical ? initialVertGreen : !initialVertGreen;
        j.signals[dir] = {
          id: sigId,
          jId: j.id,
          dir,
          state: defaultGreen ? "green" : "red",
          targetState: defaultGreen ? "green" : "red",
          yellowTimer: 0,
          keyLabel: labels[dir],
          keyCode: labels[dir].toLowerCase(),
          arrowKey: null,
          postX: j.cx - dVec.x * (roadHalf + 28) + rVec.x * (roadHalf + 25),
          postY: j.cy - dVec.y * (roadHalf + 28) + rVec.y * (roadHalf + 25),
          zoneX: j.cx - dVec.x * (stopDist + 52) + rVec.x * laneOffset,
          zoneY: j.cy - dVec.y * (stopDist + 52) + rVec.y * laneOffset,
          zoneW: isVertical ? roadHalf + 18 : 112,
          zoneH: isVertical ? 112 : roadHalf + 18,
        };

        const routes = {};
        ["straight", "left", "right"].forEach((turn) => {
          const exitDir = EXIT_DIRS[dir][turn];
          let nextHandoff = null;
          if (isLeft && exitDir === "E") {
            nextHandoff = { x: j0x + stopDist, y: jy + laneOffset, approachId: "j1:W:0" };
          } else if (!isLeft && exitDir === "W") {
            nextHandoff = { x: j1x - stopDist, y: jy - laneOffset, approachId: "j0:E:0" };
          }
          routes[turn] = buildRoutePath(startPt, stopPt, dVec, exitDir, laneOffset, j.cx, j.cy, stopDist, exitDist, nextHandoff);
        });

        approaches.push({
          id: `${j.id}:${dir}:0`,
          jId: j.id,
          dir,
          laneIdx: 0,
          laneOffset,
          startPt,
          stopPt,
          dirVec: dVec,
          signalId: sigId,
          allowedTurns: isInternal ? ["straight", "straight", "left", "right"] : ["straight", "straight", "straight", "left", "right"],
          routes,
          canSpawn: !isInternal,
        });
      });
    }

    addJunctionApproaches(j0, keyLabels0, true);
    addJunctionApproaches(j1, keyLabels1, false);

    const crosswalks = [
      { id: "cw0N", jId: "j0", blockDir: "N", x1: j0x - roadHalf + 6, y1: jy - roadHalf - 12, x2: j0x + roadHalf - 6, y2: jy - roadHalf - 12, horiz: true },
      { id: "cw0S", jId: "j0", blockDir: "S", x1: j0x - roadHalf + 6, y1: jy + roadHalf + 12, x2: j0x + roadHalf - 6, y2: jy + roadHalf + 12, horiz: true },
      { id: "cw1N", jId: "j1", blockDir: "N", x1: j1x - roadHalf + 6, y1: jy - roadHalf - 12, x2: j1x + roadHalf - 6, y2: jy - roadHalf - 12, horiz: true },
      { id: "cw1S", jId: "j1", blockDir: "S", x1: j1x - roadHalf + 6, y1: jy + roadHalf + 12, x2: j1x + roadHalf - 6, y2: jy + roadHalf + 12, horiz: true },
    ];

    const buildings = [
      { x: 48, y: 42, w: 120, h: 92, p: 0 },
      { x: 60, y: 158, w: 108, h: 82, p: 2 },
      { x: 410, y: 42, w: 180, h: 102, p: 1 },
      { x: 812, y: 46, w: 132, h: 104, p: 3 },
      { x: 824, y: 170, w: 120, h: 72, p: 4 },
      { x: 48, y: 462, w: 128, h: 94, p: 4 },
      { x: 56, y: 582, w: 118, h: 76, p: 1 },
      { x: 412, y: 552, w: 176, h: 104, p: 2 },
      { x: 816, y: 466, w: 128, h: 90, p: 0 },
      { x: 810, y: 582, w: 134, h: 78, p: 1 },
    ];

    const plaza = { x: 412, y: 178, w: 176, h: 84, fx: 500, fy: 220, fr: 20 };

    const trees = [
      { x: 215, y: 80, r: 20 }, { x: 216, y: 210, r: 17 },
      { x: 778, y: 86, r: 20 }, { x: 772, y: 218, r: 17 },
      { x: 424, y: 468, r: 19 }, { x: 500, y: 482, r: 22 }, { x: 576, y: 468, r: 19 },
      { x: 214, y: 520, r: 20 }, { x: 220, y: 625, r: 18 },
      { x: 772, y: 524, r: 20 }, { x: 768, y: 628, r: 17 },
    ];

    return {
      id: "metro",
      name: "Twin Metro",
      roadHalf,
      lanesPerDir: 1,
      laneWidth: 46,
      roads: [
        { orient: "v", cx: j0x, half: roadHalf },
        { orient: "v", cx: j1x, half: roadHalf },
        { orient: "h", cy: jy, half: roadHalf },
      ],
      junctions: [j0, j1],
      approaches,
      crosswalks,
      buildings,
      trees,
      plazas: [plaza],
      pedEnabled: true,
    };
  }

  function createGridMap() {
    const roadHalf = 40;
    const laneOffset = 20;
    const stopDist = 62;
    const exitDist = 660;
    const xs = [320, 680];
    const ys = [215, 485];

    const junctions = [
      { id: "j0", cx: xs[0], cy: ys[0], roadHalf, stopDist, cwOffset: roadHalf + 4, cwWidth: 16, signals: {} },
      { id: "j1", cx: xs[1], cy: ys[0], roadHalf, stopDist, cwOffset: roadHalf + 4, cwWidth: 16, signals: {} },
      { id: "j2", cx: xs[0], cy: ys[1], roadHalf, stopDist, cwOffset: roadHalf + 4, cwWidth: 16, signals: {} },
      { id: "j3", cx: xs[1], cy: ys[1], roadHalf, stopDist, cwOffset: roadHalf + 4, cwWidth: 16, signals: {} },
    ];

    const jByPos = { "0,0": junctions[0], "1,0": junctions[1], "0,1": junctions[2], "1,1": junctions[3] };
    const approaches = [];

    for (let gy = 0; gy < 2; gy++) {
      for (let gx = 0; gx < 2; gx++) {
        const j = jByPos[`${gx},${gy}`];
        const initialVertGreen = (gx + gy) % 2 === 0;

        ["N", "S", "E", "W"].forEach((dir) => {
          const dVec = DIR_VECS[dir];
          const rVec = RIGHT_VECS[dir];
          const isVertical = dir === "N" || dir === "S";

          const isInternal =
            (dir === "W" && gx === 1) ||
            (dir === "E" && gx === 0) ||
            (dir === "N" && gy === 1) ||
            (dir === "S" && gy === 0);

          let startPt;
          if (isInternal) {
            const nx = dir === "W" ? gx - 1 : dir === "E" ? gx + 1 : gx;
            const ny = dir === "N" ? gy - 1 : dir === "S" ? gy + 1 : gy;
            const neighbor = jByPos[`${nx},${ny}`];
            startPt = {
              x: neighbor.cx + dVec.x * stopDist + rVec.x * laneOffset,
              y: neighbor.cy + dVec.y * stopDist + rVec.y * laneOffset,
            };
          } else {
            startPt = {
              x: j.cx - dVec.x * 460 + rVec.x * laneOffset,
              y: j.cy - dVec.y * 460 + rVec.y * laneOffset,
            };
            if (dir === "N") startPt.y = -68;
            if (dir === "S") startPt.y = WORLD_H + 68;
            if (dir === "W") startPt.x = -68;
            if (dir === "E") startPt.x = WORLD_W + 68;
          }

          const stopPt = {
            x: j.cx - dVec.x * stopDist + rVec.x * laneOffset,
            y: j.cy - dVec.y * stopDist + rVec.y * laneOffset,
          };

          const sigId = `${j.id}:${dir}`;
          const defaultGreen = isVertical ? initialVertGreen : !initialVertGreen;
          j.signals[dir] = {
            id: sigId,
            jId: j.id,
            dir,
            state: defaultGreen ? "green" : "red",
            targetState: defaultGreen ? "green" : "red",
            yellowTimer: 0,
            pendingGreenTimer: 0,
            keyLabel: null,
            keyCode: null,
            arrowKey: null,
            postX: j.cx - dVec.x * (roadHalf + 24) + rVec.x * (roadHalf + 22),
            postY: j.cy - dVec.y * (roadHalf + 24) + rVec.y * (roadHalf + 22),
            zoneX: j.cx - dVec.x * (stopDist + 46) + rVec.x * laneOffset,
            zoneY: j.cy - dVec.y * (stopDist + 46) + rVec.y * laneOffset,
            zoneW: isVertical ? roadHalf + 16 : 98,
            zoneH: isVertical ? 98 : roadHalf + 16,
          };

          const routes = {};
          ["straight", "left", "right"].forEach((turn) => {
            const exitDir = EXIT_DIRS[dir][turn];
            let nextHandoff = null;
            if (exitDir === "E" && gx === 0) {
              const target = jByPos[`1,${gy}`];
              nextHandoff = { x: j.cx + stopDist, y: j.cy + laneOffset, approachId: `${target.id}:W:0` };
            } else if (exitDir === "W" && gx === 1) {
              const target = jByPos[`0,${gy}`];
              nextHandoff = { x: j.cx - stopDist, y: j.cy - laneOffset, approachId: `${target.id}:E:0` };
            } else if (exitDir === "S" && gy === 0) {
              const target = jByPos[`${gx},1`];
              nextHandoff = { x: j.cx - laneOffset, y: j.cy + stopDist, approachId: `${target.id}:N:0` };
            } else if (exitDir === "N" && gy === 1) {
              const target = jByPos[`${gx},0`];
              nextHandoff = { x: j.cx + laneOffset, y: j.cy - stopDist, approachId: `${target.id}:S:0` };
            }
            routes[turn] = buildRoutePath(startPt, stopPt, dVec, exitDir, laneOffset, j.cx, j.cy, stopDist, exitDist, nextHandoff);
          });

          approaches.push({
            id: `${j.id}:${dir}:0`,
            jId: j.id,
            dir,
            laneIdx: 0,
            laneOffset,
            startPt,
            stopPt,
            dirVec: dVec,
            signalId: sigId,
            allowedTurns: ["straight", "straight", "left", "right"],
            routes,
            canSpawn: !isInternal,
          });
        });
      }
    }

    const buildings = [
      { x: 48, y: 42, w: 120, h: 90, p: 0 },
      { x: 410, y: 42, w: 180, h: 90, p: 1 },
      { x: 815, y: 42, w: 130, h: 94, p: 2 },
      { x: 48, y: 300, w: 115, h: 96, p: 3 },
      { x: 820, y: 300, w: 126, h: 96, p: 4 },
      { x: 48, y: 565, w: 120, h: 90, p: 2 },
      { x: 410, y: 568, w: 180, h: 90, p: 0 },
      { x: 815, y: 565, w: 130, h: 90, p: 1 },
    ];

    const plaza = { x: 412, y: 302, w: 176, h: 96, fx: 500, fy: 350, fr: 20 };

    const trees = [
      { x: 210, y: 78, r: 19 }, { x: 780, y: 78, r: 19 },
      { x: 208, y: 350, r: 20 }, { x: 784, y: 350, r: 20 },
      { x: 210, y: 615, r: 19 }, { x: 780, y: 615, r: 19 },
    ];

    return {
      id: "grid",
      name: "City Grid",
      roadHalf,
      lanesPerDir: 1,
      laneWidth: 40,
      roads: [
        { orient: "v", cx: xs[0], half: roadHalf },
        { orient: "v", cx: xs[1], half: roadHalf },
        { orient: "h", cy: ys[0], half: roadHalf },
        { orient: "h", cy: ys[1], half: roadHalf },
      ],
      junctions,
      approaches,
      crosswalks: [],
      buildings,
      trees,
      plazas: [plaza],
      pedEnabled: false,
    };
  }

  function createLevel1Map() {
    const map = createCrossroadsMap();
    map.id = "level1";
    map.name = "Level 1";
    map.pedEnabled = false;
    map.traffic = {
      spawnMin: 2.4,
      spawnMax: 3.1,
      ambChance: 0.14,
      pedRate: 0,
      maxActive: 8,
      speedScale: 0.8,
      vehicleTypes: ["sedan", "suv"],
    };
    for (const approach of map.approaches) {
      approach.allowedTurns = ["straight", "right"];
    }
    return map;
  }

  function createLevel2Map() {
    const map = createMetroMap();
    map.id = "level2";
    map.name = "Level 2";
    map.traffic = {
      spawnMin: 0.75,
      spawnMax: 1.1,
      ambChance: 0.16,
      pedRate: 0.19,
      maxActive: 22,
      speedScale: 1.08,
      vehicleTypes: ["sedan", "suv", "sport", "bus", "truck"],
    };
    return map;
  }

  function createMap(mapId) {
    if (mapId === "level1") return createLevel1Map();
    if (mapId === "level2") return createLevel2Map();
    if (mapId === "avenue") return createAvenueMap();
    if (mapId === "metro") return createMetroMap();
    if (mapId === "grid") return createGridMap();
    return createCrossroadsMap();
  }

  /* --------------------------------------------------------------------------
   * GAME CONTROLLER
   * -------------------------------------------------------------------------- */
  class TrafficGame {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.sound = new SoundEngine();

      this.save = this.loadSave();
      this.theme = this.save.theme || "day";
      this.selectedMap = this.save.lastMap || "level1";

      this.map = null;
      this.signalMap = new Map();
      this.approachMap = new Map();
      this.emergencyPriorities = new Map();

      this.vehicles = [];
      this.pedestrians = [];
      this.particles = [];
      this.skids = [];
      this.ripples = [];
      this.floatingTexts = [];
      this.nextVid = 1;

      this.mode = "menu"; // "menu" | "playing" | "paused" | "gameover"
      this.score = 0;
      this.passed = 0;
      this.ambulancesSaved = 0;
      this.combo = 1;
      this.comboTimer = 0;
      this.lives = 3;
      this.elapsed = 0;
      this.waveIdx = 0;
      this.speedMult = 1;
      this.time = 0;

      this.spawnTimer = 0.8;
      this.pedSpawnTimer = 2.5;
      this.demoSwapTimer = 4.5;
      this.hitstopTimer = 0;
      this.shakeMag = 0;
      this.allRedCharge = 1.0; // starts ready
      this.allRedActive = 0;
      this.savedSignalStates = null;

      this.hoverSignalId = null;
      this.pointerWorld = { x: -100, y: -100 };
      this.view = { scale: 1, ox: 0, oy: 0, dpr: 1, w: 1000, h: 700 };

      this.bannerTimer = 0;
      this.alertTimer = 0;
      this.lastFrame = 0;
      this.rafId = 0;

      this.cacheDOM();
      this.applyTheme(this.theme);
      this.loadMap(this.selectedMap);
      this.bindEvents();
      this.resize();
      this.refreshMenuBests();
      this.updateHUD();

      this.lastFrame = performance.now();
      this.rafId = requestAnimationFrame((t) => this.loop(t));
    }

    cacheDOM() {
      this.dom = {
        hud: document.getElementById("hud"),
        bottomBar: document.getElementById("bottomBar"),
        hudScore: document.getElementById("hudScore"),
        hudCombo: document.getElementById("hudCombo"),
        hudClock: document.getElementById("hudClock"),
        hudPhase: document.getElementById("hudPhase"),
        hudLives: document.getElementById("hudLives"),
        hudPassed: document.getElementById("hudPassed"),
        hudBest: document.getElementById("hudBest"),
        hudVehicles: document.getElementById("hudVehicles"),
        levelObjective: document.getElementById("levelObjective"),
        levelObjectiveLabel: document.getElementById("levelObjectiveLabel"),
        levelObjectiveProgress: document.getElementById("levelObjectiveProgress"),
        levelObjectiveProgressBar: document.getElementById("levelObjectiveProgressBar"),
        btnAllRed: document.getElementById("btnAllRed"),
        allRedBar: document.getElementById("allRedBar"),
        btnSwap: document.getElementById("btnSwap"),
        btnSpeed: document.getElementById("btnSpeed"),
        speedLabel: document.getElementById("speedLabel"),
        btnTheme: document.getElementById("btnTheme"),
        btnMute: document.getElementById("btnMute"),
        muteIcon: document.getElementById("muteIcon"),
        btnPause: document.getElementById("btnPause"),
        btnHome: document.getElementById("btnHome"),
        alertToast: document.getElementById("alertToast"),
        waveBanner: document.getElementById("waveBanner"),
        waveBannerSub: document.getElementById("waveBannerSub"),
        waveBannerTitle: document.getElementById("waveBannerTitle"),
        startOverlay: document.getElementById("startOverlay"),
        instructionsOverlay: document.getElementById("instructionsOverlay"),
        pauseOverlay: document.getElementById("pauseOverlay"),
        gameOverOverlay: document.getElementById("gameOverOverlay"),
        btnPlay: document.getElementById("btnPlay"),
        btnInstructions: document.getElementById("btnInstructions"),
        btnCloseInstructions: document.getElementById("btnCloseInstructions"),
        btnRestartMenu: document.getElementById("btnRestartMenu"),
        btnResume: document.getElementById("btnResume"),
        btnRestartPause: document.getElementById("btnRestartPause"),
        btnMenuPause: document.getElementById("btnMenuPause"),
        btnRetry: document.getElementById("btnRetry"),
        btnMenuGO: document.getElementById("btnMenuGO"),
        pauseScore: document.getElementById("pauseScore"),
        pauseCleared: document.getElementById("pauseCleared"),
        goTitle: document.getElementById("goTitle"),
        goTag: document.getElementById("goTag"),
        goReason: document.getElementById("goReason"),
        goScore: document.getElementById("goScore"),
        goBest: document.getElementById("goBest"),
        goCleared: document.getElementById("goCleared"),
        goAmb: document.getElementById("goAmb"),
        newBestBadge: document.getElementById("newBestBadge"),
      };
    }

    loadSave() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return { best: { ...BEST_DEFAULT }, theme: "day", lastMap: "level1", muted: false };
        const parsed = JSON.parse(raw);
        return {
          best: { ...BEST_DEFAULT, ...(parsed.best || {}) },
          theme: THEMES[parsed.theme] ? parsed.theme : "day",
          lastMap: parsed.lastMap || "level1",
          muted: Boolean(parsed.muted),
        };
      } catch (_) {
        return { best: { ...BEST_DEFAULT }, theme: "day", lastMap: "level1", muted: false };
      }
    }

    persistSave() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.save));
      } catch (_) {}
    }

    applyTheme(name) {
      if (!THEMES[name]) name = "day";
      this.theme = name;
      this.save.theme = name;
      this.persistSave();
      document.documentElement.setAttribute("data-theme", name);
      document.querySelectorAll("[data-theme-set]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.themeSet === name);
      });
    }

    cycleTheme() {
      const order = ["day", "dusk", "night"];
      const next = order[(order.indexOf(this.theme) + 1) % order.length];
      this.applyTheme(next);
    }

    toggleMute() {
      this.sound.unlock();
      this.save.muted = !this.save.muted;
      this.sound.setMuted(this.save.muted);
      this.persistSave();
      this.updateMuteButton();
    }

    updateMuteButton() {
      const muted = this.save.muted;
      this.dom.muteIcon.innerHTML = muted
        ? '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line>'
        : '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>';
      this.dom.btnMute.title = muted ? "Unmute sound (M)" : "Mute sound (M)";
      this.dom.btnMute.setAttribute("aria-label", muted ? "Unmute sound" : "Mute sound");
      this.dom.btnMute.setAttribute("aria-pressed", String(muted));
    }

    updatePauseButton() {
      const paused = this.mode === "paused";
      this.dom.btnPause.title = paused ? "Resume (P)" : "Pause (P)";
      this.dom.btnPause.setAttribute("aria-label", paused ? "Resume game" : "Pause game");
      this.dom.btnPause.setAttribute("aria-pressed", String(paused));
    }

    refreshMenuBests() {
      document.querySelectorAll("[data-best-for]").forEach((el) => {
        const key = el.dataset.bestFor;
        el.textContent = `Best ${this.save.best[key] || 0}`;
      });
      document.querySelectorAll(".map-card").forEach((card) => {
        card.classList.toggle("selected", card.dataset.map === this.selectedMap);
      });
      this.sound.setMuted(this.save.muted);
      this.updateMuteButton();
    }

    loadMap(mapId) {
      this.selectedMap = mapId;
      this.save.lastMap = mapId;
      this.persistSave();
      this.map = createMap(mapId);
      this.signalMap.clear();
      this.approachMap.clear();
      this.emergencyPriorities.clear();
      for (const j of this.map.junctions) {
        for (const sig of Object.values(j.signals)) {
          this.signalMap.set(sig.id, sig);
        }
      }
      for (const ap of this.map.approaches) {
        this.approachMap.set(ap.id, ap);
      }
      this.clearEntities();
      // Pre-populate a couple of calm demo cars so board looks alive right away
      this.spawnTimer = 0.2;
      this.pedSpawnTimer = 1.6;
      this.demoSwapTimer = 4.2;
    }

    clearEntities() {
      this.vehicles = [];
      this.pedestrians = [];
      this.particles = [];
      this.skids = [];
      this.ripples = [];
      this.floatingTexts = [];
    }

    startGame() {
      this.sound.unlock();
      this.loadMap(this.selectedMap);
      this.mode = "playing";
      this.sound.setTrafficActive(true);
      this.score = 0;
      this.passed = 0;
      this.ambulancesSaved = 0;
      this.combo = 1;
      this.comboTimer = 0;
      this.lives = 3;
      this.elapsed = 0;
      this.waveIdx = 0;
      this.speedMult = 1;
      this.hitstopTimer = 0;
      this.shakeMag = 0;
      this.allRedCharge = 1.0;
      this.allRedActive = 0;
      this.savedSignalStates = null;
      this.spawnTimer = 0.45;
      this.pedSpawnTimer = 3.2;

      this.dom.startOverlay.classList.add("hidden");
      this.dom.pauseOverlay.classList.add("hidden");
      this.dom.gameOverOverlay.classList.add("hidden");
      this.dom.hud.classList.remove("hidden");
      this.dom.hud.classList.toggle("timed-level", Boolean(LEVEL_TIME_LIMITS[this.map.id]));
      this.dom.bottomBar.classList.remove("hidden");
      this.dom.speedLabel.textContent = "1×";
      this.dom.btnSpeed.classList.remove("active-toggle");
      this.updatePauseButton();

      this.showWaveBanner(WAVES[0]);
      this.updateHUD();
      this.sound.waveUp();
    }

    returnToMenu() {
      this.sound.setTrafficActive(false);
      this.mode = "menu";
      this.allRedActive = 0;
      this.savedSignalStates = null;
      this.dom.hud.classList.add("hidden");
      this.dom.hud.classList.remove("timed-level");
      this.dom.bottomBar.classList.add("hidden");
      this.dom.pauseOverlay.classList.add("hidden");
      this.dom.gameOverOverlay.classList.add("hidden");
      this.dom.waveBanner.classList.add("hidden");
      this.dom.startOverlay.classList.remove("hidden");
      this.updatePauseButton();
      this.refreshMenuBests();
      this.loadMap(this.selectedMap);
    }

    togglePause() {
      if (this.mode === "playing") {
        this.mode = "paused";
        this.sound.setTrafficActive(false);
        this.dom.pauseScore.textContent = String(this.score);
        this.dom.pauseCleared.textContent = String(this.passed);
        this.dom.pauseOverlay.classList.remove("hidden");
      } else if (this.mode === "paused") {
        this.sound.unlock();
        this.mode = "playing";
        this.sound.setTrafficActive(true);
        this.dom.pauseOverlay.classList.add("hidden");
        this.lastFrame = performance.now();
      }
      this.updatePauseButton();
    }

    toggleSpeed() {
      if (this.mode !== "playing") return;
      this.speedMult = this.speedMult === 1 ? 2 : 1;
      this.dom.speedLabel.textContent = `${this.speedMult}×`;
      this.dom.btnSpeed.classList.toggle("active-toggle", this.speedMult === 2);
    }

    triggerGameOver(reason) {
      if (this.mode === "gameover") return;
      this.sound.setTrafficActive(false);
      this.mode = "gameover";
      const isVictory = reason === "victory";
      const prevBest = this.save.best[this.selectedMap] || 0;
      const isNewBest = this.score > prevBest;
      if (isNewBest) {
        this.save.best[this.selectedMap] = this.score;
        this.persistSave();
      }
      this.dom.goTag.textContent = isVictory ? "LEVEL COMPLETE" : "SHIFT ENDED";
      this.dom.goTag.classList.toggle("danger", !isVictory);
      this.dom.goTitle.textContent = isVictory
        ? "Junction Cleared!"
        : reason === "timeout"
        ? "Time Up!"
        : reason === "crash"
        ? "Major Collision"
        : reason === "ambulance"
        ? "Emergency Delayed"
        : "Gridlock Alert";
      this.dom.goReason.textContent = isVictory
        ? `You safely cleared ${LEVEL_TARGETS[this.map.id]} vehicles and completed ${this.map.name}.`
        : reason === "timeout"
        ? `Time ran out before ${LEVEL_TARGETS[this.map.id]} vehicles were safely cleared.`
        : reason === "crash"
        ? "Too many intersection collisions shut down the junction."
        : reason === "ambulance"
        ? "Emergency response vehicles were delayed past critical time."
        : "Traffic backed up past the city perimeter for too long.";
      this.dom.btnRetry.textContent = isVictory ? "Play Again" : "Try Again";
      this.dom.goScore.textContent = String(this.score);
      this.dom.goBest.textContent = String(this.save.best[this.selectedMap] || 0);
      this.dom.goCleared.textContent = String(this.passed);
      this.dom.goAmb.textContent = String(this.ambulancesSaved);
      this.dom.newBestBadge.classList.toggle("hidden", !isNewBest);
      this.dom.gameOverOverlay.classList.remove("hidden");
      this.dom.waveBanner.classList.add("hidden");
      this.updatePauseButton();
    }

    /* ------------------------------------------------------------------------
     * SIGNALS & CONTROLS
     * ------------------------------------------------------------------------ */
    toggleSignal(sigId, silent = false) {
      const sig = this.signalMap.get(sigId);
      if (!sig) return;
      if (this.emergencyPriorities.has(sig.jId)) {
        if (!silent) this.showAlert("EMERGENCY PRIORITY ACTIVE — SIGNALS TEMPORARILY LOCKED");
        return;
      }
      if (this.allRedActive > 0) return;

      if (sig.state === "green") {
        sig.state = "yellow";
        sig.targetState = "red";
        sig.yellowTimer = 0.55;
        sig.pendingGreenTimer = 0;
        if (!silent) this.sound.clickLight("yellow");
      } else if (sig.state === "yellow") {
        // Flip immediately back to green if player double-clicks
        sig.state = "green";
        sig.targetState = "green";
        sig.yellowTimer = 0;
        sig.pendingGreenTimer = 0;
        if (!silent) this.sound.clickLight("green");
      } else {
        sig.state = "green";
        sig.targetState = "green";
        sig.yellowTimer = 0;
        sig.pendingGreenTimer = 0;
        if (!silent) this.sound.clickLight("green");
      }

      if (!silent) {
        this.ripples.push({
          x: sig.postX,
          y: sig.postY,
          r: 8,
          maxR: 38,
          alpha: 0.85,
          color: sig.state === "green" ? "#22c55e" : sig.state === "yellow" ? "#f59e0b" : "#ef4444",
        });
      }
    }

    swapAllAxes(silent = false) {
      if (this.allRedActive > 0) return;
      if (this.emergencyPriorities.size > 0) {
        if (!silent) this.showAlert("EMERGENCY PRIORITY ACTIVE — SIGNALS TEMPORARILY LOCKED");
        return;
      }
      for (const j of this.map.junctions) {
        const vertGreen = j.signals.N.state === "green" || j.signals.S.state === "green" || j.signals.N.pendingGreenTimer > 0;
        for (const [dir, sig] of Object.entries(j.signals)) {
          const isVert = dir === "N" || dir === "S";
          const wantGreen = vertGreen ? !isVert : isVert;
          if (wantGreen) {
            // Brief all-red clearance phase so closing cross-traffic clears safely
            if (sig.state === "red") {
              sig.pendingGreenTimer = 0.85;
            } else {
              sig.state = "green";
              sig.targetState = "green";
              sig.yellowTimer = 0;
              sig.pendingGreenTimer = 0;
            }
          } else if (sig.state === "green") {
            sig.state = "yellow";
            sig.targetState = "red";
            sig.yellowTimer = 0.45;
            sig.pendingGreenTimer = 0;
          } else {
            sig.state = "red";
            sig.targetState = "red";
            sig.yellowTimer = 0;
            sig.pendingGreenTimer = 0;
          }
        }
      }
      if (!silent) this.sound.clickLight("green");
    }

    triggerAllRed() {
      if (this.mode !== "playing") return;
      if (this.allRedCharge < 1 || this.allRedActive > 0) return;
      this.sound.unlock();
      this.sound.allStop();
      this.allRedCharge = 0;
      this.allRedActive = 4.2;
      this.savedSignalStates = {};
      for (const [id, sig] of this.signalMap.entries()) {
        this.savedSignalStates[id] = sig.state === "green" ? "green" : "red";
        sig.state = sig.state === "green" ? "yellow" : "red";
        sig.targetState = "red";
        sig.yellowTimer = sig.state === "yellow" ? 0.35 : 0;
        sig.pendingGreenTimer = 0;
      }
      // Calm impatient drivers!
      for (const v of this.vehicles) {
        v.waitTime = Math.max(0, v.waitTime - 6);
      }
      this.showAlert("ALL-STOP ACTIVE — INTERSECTION CLEARING");
      this.floatingTexts.push({ x: WORLD_W / 2, y: 120, text: "ALL-STOP!", color: "#ef4444", life: 1.2, maxLife: 1.2, size: 22 });
    }

    hitTestSignal(wx, wy) {
      let best = null;
      let bestDist = Infinity;

      // Priority 1: Direct click on signal post housing
      for (const sig of this.signalMap.values()) {
        const d = Math.hypot(wx - sig.postX, wy - sig.postY);
        if (d <= 28 && d < bestDist) {
          best = sig.id;
          bestDist = d;
        }
      }
      if (best) return best;

      // Priority 2: Approach lane zone rectangle
      let bestZone = null;
      let bestZoneDist = Infinity;
      for (const sig of this.signalMap.values()) {
        if (
          wx >= sig.zoneX - sig.zoneW * 0.5 &&
          wx <= sig.zoneX + sig.zoneW * 0.5 &&
          wy >= sig.zoneY - sig.zoneH * 0.5 &&
          wy <= sig.zoneY + sig.zoneH * 0.5
        ) {
          const distance = Math.hypot(wx - sig.zoneX, wy - sig.zoneY);
          if (distance < bestZoneDist) {
            bestZone = sig.id;
            bestZoneDist = distance;
          }
        }
      }
      return bestZone;
    }

    /* ------------------------------------------------------------------------
     * EVENTS & RESIZING
     * ------------------------------------------------------------------------ */
    bindEvents() {
      window.addEventListener("resize", () => this.resize());

      this.canvas.addEventListener("pointermove", (e) => {
        const p = this.screenToWorld(e.clientX, e.clientY);
        this.pointerWorld = p;
        if (this.mode === "playing") {
          this.hoverSignalId = this.hitTestSignal(p.x, p.y);
          this.canvas.style.cursor = this.hoverSignalId ? "pointer" : "default";
        } else {
          this.hoverSignalId = null;
          this.canvas.style.cursor = "default";
        }
      });

      this.canvas.addEventListener("pointerdown", (e) => {
        this.sound.unlock();
        if (this.mode !== "playing") return;
        const p = this.screenToWorld(e.clientX, e.clientY);
        const sigId = this.hitTestSignal(p.x, p.y);
        if (sigId) {
          this.toggleSignal(sigId);
        }
      });

      window.addEventListener("keydown", (e) => {
        if (e.repeat) return;
        const k = e.key.toLowerCase();

        if (k === "t") {
          this.cycleTheme();
          return;
        }
        if (k === "m") {
          this.toggleMute();
          return;
        }
        if (k === "p" || k === "escape") {
          if (this.mode === "playing" || this.mode === "paused") this.togglePause();
          return;
        }
        if (k === "r" && (this.mode === "playing" || this.mode === "gameover" || this.mode === "paused")) {
          this.startGame();
          return;
        }
        if (this.mode !== "playing") return;

        if (e.code === "Space") {
          e.preventDefault();
          this.swapAllAxes();
          return;
        }
        if (k === "e") {
          this.triggerAllRed();
          return;
        }
        if (k === "f") {
          this.toggleSpeed();
          return;
        }

        // Match directional or numeric signal hotkeys
        for (const sig of this.signalMap.values()) {
          if (sig.keyCode === k || (sig.arrowKey && sig.arrowKey === e.key)) {
            e.preventDefault();
            this.toggleSignal(sig.id);
            return;
          }
        }
      });

      // UI Buttons
      document.querySelectorAll(".map-card").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.sound.unlock();
          this.loadMap(btn.dataset.map);
          this.refreshMenuBests();
        });
      });

      document.querySelectorAll("[data-theme-set]").forEach((btn) => {
        btn.addEventListener("click", () => this.applyTheme(btn.dataset.themeSet));
      });

      this.dom.btnPlay.addEventListener("click", () => this.startGame());
      this.dom.btnInstructions.addEventListener("click", () => {
        this.sound.unlock();
        this.dom.startOverlay.classList.add("hidden");
        this.dom.instructionsOverlay.classList.remove("hidden");
      });
      this.dom.btnCloseInstructions.addEventListener("click", () => {
        this.dom.instructionsOverlay.classList.add("hidden");
        this.dom.startOverlay.classList.remove("hidden");
      });
      this.dom.btnRestartMenu.addEventListener("click", () => this.startGame());
      this.dom.btnResume.addEventListener("click", () => this.togglePause());
      this.dom.btnRestartPause.addEventListener("click", () => this.startGame());
      this.dom.btnMenuPause.addEventListener("click", () => this.returnToMenu());
      this.dom.btnRetry.addEventListener("click", () => this.startGame());
      this.dom.btnMenuGO.addEventListener("click", () => this.returnToMenu());

      this.dom.btnAllRed.addEventListener("click", () => this.triggerAllRed());
      this.dom.btnSwap.addEventListener("click", () => {
        this.sound.unlock();
        if (this.mode === "playing") this.swapAllAxes();
      });
      this.dom.btnSpeed.addEventListener("click", () => this.toggleSpeed());
      this.dom.btnTheme.addEventListener("click", () => this.cycleTheme());
      this.dom.btnMute.addEventListener("click", () => this.toggleMute());
      this.dom.btnPause.addEventListener("click", () => this.togglePause());
      this.dom.btnHome.addEventListener("click", () => this.returnToMenu());
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;

      // Cover viewport subtly without cutting off intersections
      const scaleX = w / WORLD_W;
      const scaleY = h / WORLD_H;
      const scale = Math.min(scaleX, scaleY);
      const ox = (w - WORLD_W * scale) * 0.5;
      const oy = (h - WORLD_H * scale) * 0.5;
      this.view = { scale, ox, oy, dpr, w, h };
    }

    screenToWorld(sx, sy) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: (sx - rect.left - this.view.ox) / this.view.scale,
        y: (sy - rect.top - this.view.oy) / this.view.scale,
      };
    }

    /* ------------------------------------------------------------------------
     * SPAWNING
     * ------------------------------------------------------------------------ */
    getCurrentWave() {
      return WAVES[this.waveIdx] || WAVES[WAVES.length - 1];
    }

    pickVehicleType(isDemo) {
      const wave = this.getCurrentWave();
      const traffic = this.map.traffic;
      const ambChance = traffic ? traffic.ambChance : wave.ambChance;
      if (!isDemo && Math.random() < ambChance) {
        const hasAmb = this.vehicles.some((v) => v.type === "ambulance" && !v.crashed);
        if (!hasAmb) return "ambulance";
      }
      const vehicleTypes = traffic ? traffic.vehicleTypes : ["sedan", "suv", "sport", "bus", "truck"];
      const totalWeight = vehicleTypes.reduce((total, type) => total + VEHICLE_SPECS[type].weight, 0);
      let r = Math.random() * totalWeight;
      for (const type of vehicleTypes) {
        r -= VEHICLE_SPECS[type].weight;
        if (r <= 0) return type;
      }
      return vehicleTypes[0] || "sedan";
    }

    canSpawnInApproach(ap, vehicleLen) {
      for (const v of this.vehicles) {
        const minGap = (vehicleLen + v.length) * 0.5 + 38;
        if (v.approachId !== ap.id) continue;
        if (v.s < minGap) return false;
      }
      // Also guard against physical overlap near spawn point
      for (const v of this.vehicles) {
        const minGap = (vehicleLen + v.length) * 0.5 + 38;
        if (Math.hypot(v.x - ap.startPt.x, v.y - ap.startPt.y) < minGap) return false;
      }
      return true;
    }

    spawnVehicle(isDemo = false) {
      const spawnable = this.map.approaches.filter((a) => a.canSpawn);
      const shuffled = [...spawnable].sort(() => Math.random() - 0.5);
      const type = this.pickVehicleType(isDemo);
      const spec = VEHICLE_SPECS[type];

      for (const ap of shuffled) {
        if (!this.canSpawnInApproach(ap, spec.length)) continue;

        const turn = ap.allowedTurns[Math.floor(Math.random() * ap.allowedTurns.length)];
        const route = ap.routes[turn];
        const palette = VEHICLE_PALETTES[type];
        const color = palette[Math.floor(Math.random() * palette.length)];
        const initPos = samplePath(route.path, 0);
        const maxSpeed = spec.maxSpeed * (0.88 + Math.random() * 0.24) * (this.map.traffic ? this.map.traffic.speedScale : 1);

        const v = {
          id: this.nextVid++,
          type,
          color,
          length: spec.length,
          width: spec.width,
          halfL: spec.length * 0.5,
          halfW: spec.width * 0.5,
          hitHalfL: spec.length * 0.40,
          hitHalfW: spec.width * 0.39,
          maxSpeed,
          accel: spec.accel,
          decel: spec.decel,
          score: spec.score,
          patience: spec.patience,
          approachId: ap.id,
          jId: ap.jId,
          dir: ap.dir,
          signalId: ap.signalId,
          turn,
          route,
          s: 0,
          x: initPos.x,
          y: initPos.y,
          angle: initPos.angle,
          prevX: initPos.x,
          prevY: initPos.y,
          prevAngle: initPos.angle,
          speed: maxSpeed * (0.62 + Math.random() * 0.16),
          braking: false,
          hasEntered: false,
          waitTime: 0,
          stoppedEver: false,
          honked: false,
          sirenPhase: 0,
          crashed: false,
          crashTimer: 0,
          jamTimer: 0,
          exiting: false,
        };

        this.vehicles.push(v);
        if (type === "ambulance" && !isDemo) {
          this.sound.sirenBlip();
          this.showAlert("AMBULANCE INCOMING — CLEAR THE LANE!");
        }
        return true;
      }
      return false;
    }

    spawnPedestrian() {
      if (!this.map.pedEnabled || this.pedestrians.length >= 6) return;
      const cw = this.map.crosswalks[Math.floor(Math.random() * this.map.crosswalks.length)];
      const forward = Math.random() < 0.5;
      const start = forward ? { x: cw.x1, y: cw.y1 } : { x: cw.x2, y: cw.y2 };
      const end = forward ? { x: cw.x2, y: cw.y2 } : { x: cw.x1, y: cw.y1 };
      const colors = ["#d96654", "#4a82b5", "#e8b04b", "#649e72", "#9e7bb5", "#e3e0d8"];
      const dist = Math.hypot(end.x - start.x, end.y - start.y);
      this.pedestrians.push({
        cw,
        start,
        end,
        progress: 0,
        dist,
        x: start.x,
        y: start.y,
        speed: 34 + Math.random() * 10,
        state: "waiting", // "waiting" | "crossing"
        waitTime: 0,
        color: colors[Math.floor(Math.random() * colors.length)],
        phase: Math.random() * Math.PI * 2,
      });
    }

    /* ------------------------------------------------------------------------
     * MAIN LOOP & UPDATE
     * ------------------------------------------------------------------------ */
    loop(now) {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
      this.lastFrame = now;
      this.time += rawDt;

      if (this.mode === "playing") {
        const dt = rawDt * this.speedMult;
        this.updateGame(dt);
      } else if (this.mode === "menu") {
        this.updateDemo(rawDt);
      } else if (this.mode === "gameover") {
        this.updateParticles(rawDt);
        this.shakeMag = Math.max(0, this.shakeMag - rawDt * 24);
      }

      this.render();
      this.rafId = requestAnimationFrame((t) => this.loop(t));
    }

    updateDemo(dt) {
      this.demoSwapTimer -= dt;
      if (this.demoSwapTimer <= 0) {
        this.demoSwapTimer = 4.6;
        this.swapAllAxes(true);
      }
      this.updateSignals(dt);
      this.spawnTimer -= dt;
      const traffic = this.map.traffic;
      const demoMaxActive = traffic ? Math.min(traffic.maxActive, 10) : 10;
      if (this.spawnTimer <= 0 && this.vehicles.length < demoMaxActive) {
        this.spawnVehicle(true);
        this.spawnTimer = traffic
          ? traffic.spawnMin + Math.random() * (traffic.spawnMax - traffic.spawnMin)
          : 1.65;
      }
      this.updateVehicles(dt, true);
      this.updateParticles(dt);
    }

    updateGame(dt) {
      if (this.shakeMag > 0) this.shakeMag = Math.max(0, this.shakeMag - dt * 28);
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
        this.updateParticles(dt * 0.35);
        return;
      }

      this.elapsed += dt;

      // Wave progression
      for (let i = WAVES.length - 1; i >= 0; i--) {
        if (this.elapsed >= WAVES[i].start) {
          if (i > this.waveIdx) {
            this.waveIdx = i;
            this.showWaveBanner(WAVES[i]);
            this.sound.waveUp();
          }
          break;
        }
      }

      // Combo decay
      if (this.combo > 1) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) this.combo = 1;
      }

      // All-Stop powerup cooldown & active timer
      if (this.allRedActive > 0) {
        this.allRedActive -= dt;
        if (this.allRedActive <= 0) {
          this.allRedActive = 0;
          if (this.savedSignalStates) {
            for (const [id, st] of Object.entries(this.savedSignalStates)) {
              const sig = this.signalMap.get(id);
              if (sig) {
                sig.state = st;
                sig.targetState = st;
                sig.yellowTimer = 0;
                sig.pendingGreenTimer = 0;
              }
            }
            this.savedSignalStates = null;
          }
        }
      } else if (this.allRedCharge < 1) {
        this.allRedCharge = Math.min(1, this.allRedCharge + dt / 24);
      }

      // Banner & alert timers
      if (this.bannerTimer > 0) {
        this.bannerTimer -= dt;
        if (this.bannerTimer <= 0) this.dom.waveBanner.classList.add("hidden");
      }
      if (this.alertTimer > 0) {
        this.alertTimer -= dt;
        if (this.alertTimer <= 0) this.dom.alertToast.classList.add("hidden");
      }

      // Signals
      this.updateEmergencyPriority();
      this.updateSignals(dt);

      // Spawner
      const wave = this.getCurrentWave();
      const traffic = this.map.traffic;
      this.spawnTimer -= dt;
      const maxActive = traffic ? traffic.maxActive : wave.maxActive;
      if (this.spawnTimer <= 0 && this.vehicles.length < maxActive) {
        this.spawnVehicle(false);
        this.spawnTimer = traffic
          ? traffic.spawnMin + Math.random() * (traffic.spawnMax - traffic.spawnMin)
          : wave.spawnMin + Math.random() * (wave.spawnMax - wave.spawnMin);
      }

      this.pedSpawnTimer -= dt;
      if (this.pedSpawnTimer <= 0) {
        const pedRate = traffic ? traffic.pedRate : wave.pedRate;
        if (Math.random() < pedRate * 3) this.spawnPedestrian();
        this.pedSpawnTimer = 3.5 + Math.random() * 2.5;
      }

      this.updatePedestrians(dt);
      this.updateVehicles(dt, false);
      this.checkCollisions();
      const objectiveTarget = LEVEL_TARGETS[this.map.id];
      if (this.mode === "playing" && objectiveTarget && this.passed >= objectiveTarget) {
        this.triggerGameOver("victory");
      } else if (
        this.mode === "playing" &&
        LEVEL_TIME_LIMITS[this.map.id] &&
        this.elapsed >= LEVEL_TIME_LIMITS[this.map.id]
      ) {
        this.triggerGameOver("timeout");
      }
      this.updateParticles(dt);
      this.updateHUD();
    }

    updateEmergencyPriority() {
      if (this.allRedActive > 0) return;

      const requests = new Map();
      for (const vehicle of this.vehicles) {
        if (vehicle.type !== "ambulance" || vehicle.crashed) continue;
        const distanceToStop = vehicle.route.stopS - vehicle.halfL - 4 - vehicle.s;
        if (distanceToStop > EMERGENCY_PRIORITY_DISTANCE || vehicle.s > vehicle.route.turnEndS + 48) continue;
        const current = requests.get(vehicle.jId);
        if (!current || distanceToStop < current.distanceToStop) {
          requests.set(vehicle.jId, { vehicle, distanceToStop });
        }
      }

      for (const junction of this.map.junctions) {
        const request = requests.get(junction.id);
        let priority = this.emergencyPriorities.get(junction.id);
        if (request) {
          if (!priority) {
            const savedStates = {};
            for (const signal of Object.values(junction.signals)) {
              savedStates[signal.id] =
                signal.state === "green" ||
                (signal.state === "yellow" && signal.targetState === "green") ||
                signal.pendingGreenTimer > 0;
            }
            priority = {
              ambulanceId: request.vehicle.id,
              signalId: request.vehicle.signalId,
              savedStates,
              phase: "closing",
            };
            this.emergencyPriorities.set(junction.id, priority);
            this.showAlert("EMERGENCY INCOMING — CLEAR THE JUNCTION!");
          } else if (priority.ambulanceId !== request.vehicle.id) {
            priority.ambulanceId = request.vehicle.id;
            priority.signalId = request.vehicle.signalId;
            priority.phase = "closing";
          }
        } else if (priority && priority.phase !== "restoring" && priority.phase !== "restoring-granting") {
          priority.phase = "restoring";
        }

        if (priority) this.advanceEmergencyPriority(junction, priority);
      }
    }

    advanceEmergencyPriority(junction, priority) {
      const signals = Object.values(junction.signals);
      const targetSignal = signals.find((signal) => signal.id === priority.signalId);
      if (!targetSignal) {
        this.emergencyPriorities.delete(junction.id);
        return;
      }

      if (priority.phase === "active") {
        for (const signal of signals) {
          if (signal === targetSignal) {
            signal.state = "green";
            signal.targetState = "green";
            signal.yellowTimer = 0;
            signal.pendingGreenTimer = 0;
          } else {
            this.closeSignalForEmergencyPriority(signal);
          }
        }
        return;
      }

      if (priority.phase === "granting") {
        const conflictingSignals = signals.filter((signal) => signal !== targetSignal);
        for (const signal of conflictingSignals) this.closeSignalForEmergencyPriority(signal);
        if (conflictingSignals.some((signal) => signal.state !== "red" || signal.pendingGreenTimer > 0)) {
          this.closeSignalForEmergencyPriority(targetSignal);
          priority.phase = "closing";
          return;
        }
        if (targetSignal.state === "green") {
          priority.phase = "active";
          this.showAlert("EMERGENCY PRIORITY ACTIVE — KEEP THE LANE CLEAR!");
        } else if (targetSignal.state === "red" && targetSignal.pendingGreenTimer <= 0) {
          priority.phase = "closing";
        }
        return;
      }

      if (priority.phase === "restoring-granting") {
        for (const signal of signals) {
          if (priority.savedStates[signal.id] && signal.state === "red" && signal.pendingGreenTimer <= 0) {
            signal.targetState = "green";
            signal.pendingGreenTimer = EMERGENCY_CLEARANCE_TIME;
          }
        }
        const restored = signals.every((signal) => !priority.savedStates[signal.id] || signal.state === "green");
        if (restored) this.emergencyPriorities.delete(junction.id);
        return;
      }

      for (const signal of signals) this.closeSignalForEmergencyPriority(signal);
      if (signals.some((signal) => signal.state !== "red" || signal.pendingGreenTimer > 0)) return;
      if (!this.isJunctionClear(junction.id, priority.ambulanceId)) return;

      if (priority.phase === "closing") {
        targetSignal.targetState = "green";
        targetSignal.pendingGreenTimer = EMERGENCY_CLEARANCE_TIME;
        priority.phase = "granting";
        return;
      }

      const savedGreenSignals = signals.filter((signal) => priority.savedStates[signal.id]);
      if (savedGreenSignals.length === 0) {
        this.emergencyPriorities.delete(junction.id);
        return;
      }
      for (const signal of savedGreenSignals) {
        signal.targetState = "green";
        signal.pendingGreenTimer = EMERGENCY_CLEARANCE_TIME;
      }
      priority.phase = "restoring-granting";
    }

    closeSignalForEmergencyPriority(signal) {
      signal.pendingGreenTimer = 0;
      if (signal.state === "green") {
        signal.state = "yellow";
        signal.targetState = "red";
        signal.yellowTimer = 0.55;
      } else {
        signal.targetState = "red";
      }
    }

    isJunctionClear(junctionId, protectedVehicleId) {
      for (const vehicle of this.vehicles) {
        if (vehicle.id === protectedVehicleId || vehicle.crashed || vehicle.jId !== junctionId) continue;
        if (vehicle.hasEntered && vehicle.s < vehicle.route.turnEndS + 30) return false;

        if (!vehicle.hasEntered) {
          const distanceToStop = vehicle.route.stopS - vehicle.halfL - 4 - vehicle.s;
          const stoppingDistance = (vehicle.speed * vehicle.speed) / (2 * vehicle.decel);
          if (vehicle.speed > 8 && distanceToStop < stoppingDistance + 12) return false;
        }
      }
      return true;
    }

    updateSignals(dt) {
      for (const sig of this.signalMap.values()) {
        if (sig.state === "yellow") {
          sig.yellowTimer -= dt;
          if (sig.yellowTimer <= 1e-6) {
            sig.state = sig.targetState;
            sig.yellowTimer = 0;
          }
        } else if (sig.pendingGreenTimer > 0) {
          sig.pendingGreenTimer -= dt;
          if (sig.pendingGreenTimer <= 1e-6) {
            sig.pendingGreenTimer = 0;
            if (this.allRedActive <= 0) {
              sig.state = "green";
              sig.targetState = "green";
            }
          }
        }
      }
    }

    updatePedestrians(dt) {
      for (let i = this.pedestrians.length - 1; i >= 0; i--) {
        const p = this.pedestrians[i];
        p.phase += dt * 8;
        if (p.state === "waiting") {
          p.waitTime += dt;
          const sigId = `${p.cw.jId}:${p.cw.blockDir}`;
          const sig = this.signalMap.get(sigId);
          // Safe to start crossing when perpendicular signal is RED and no moving vehicle is right on the crosswalk
          const carOnCw = this.vehicles.some((v) => !v.crashed && Math.hypot(v.x - (p.cw.x1 + p.cw.x2) * 0.5, v.y - (p.cw.y1 + p.cw.y2) * 0.5) < 48);
          if (sig && sig.state === "red" && !carOnCw) {
            p.state = "crossing";
          } else if (p.waitTime > 26) {
            // Walk away politely rather than lingering forever
            this.pedestrians.splice(i, 1);
            continue;
          }
        } else {
          p.progress += (p.speed * dt) / p.dist;
          p.x = p.start.x + (p.end.x - p.start.x) * Math.min(1, p.progress);
          p.y = p.start.y + (p.end.y - p.start.y) * Math.min(1, p.progress);
          if (p.progress >= 1) {
            this.pedestrians.splice(i, 1);
          }
        }
      }
    }

    updateVehicles(dt, isDemo) {
      const toRemove = [];

      for (const v of this.vehicles) {
        v.prevX = v.x;
        v.prevY = v.y;
        v.prevAngle = v.angle;

        if (v.type === "ambulance") v.sirenPhase += dt * 9;

        if (v.crashed) {
          v.crashTimer -= dt;
          v.speed = Math.max(0, v.speed - v.decel * 2 * dt);
          if (Math.random() < 0.25) {
            this.particles.push({
              x: v.x + (Math.random() - 0.5) * 14,
              y: v.y + (Math.random() - 0.5) * 14,
              vx: (Math.random() - 0.5) * 16,
              vy: -18 - Math.random() * 14,
              r: 4 + Math.random() * 5,
              life: 0.7,
              maxLife: 0.7,
              color: "#7f8794",
              type: "smoke",
            });
          }
          if (v.crashTimer <= 0) toRemove.push(v.id);
          continue;
        }

        const sig = this.signalMap.get(v.signalId);
        const stopS = v.route.stopS;
        const distToStop = stopS - v.halfL - 4 - v.s;
        let targetSpeed = v.maxSpeed;
        let mustBrake = false;

        // 1. Traffic signal rule (only BEFORE entering intersection)
        if (!v.hasEntered && sig) {
          const brakingDist = (v.speed * v.speed) / (2 * v.decel);
          if (sig.state === "red") {
            if (distToStop >= -8) {
              const safeSpeed = distToStop <= 2 ? 0 : Math.sqrt(Math.max(0, 2 * v.decel * 0.86 * Math.max(0, distToStop)));
              if (safeSpeed < targetSpeed) {
                targetSpeed = safeSpeed;
                mustBrake = true;
              }
            }
          } else if (sig.state === "yellow") {
            // Yellow commitment rule: if already very close, clear smoothly; else brake
            if (distToStop > Math.max(12, brakingDist * 0.72)) {
              const safeSpeed = Math.sqrt(Math.max(0, 2 * v.decel * 0.92 * Math.max(0, distToStop)));
              if (safeSpeed < targetSpeed) {
                targetSpeed = safeSpeed;
                mustBrake = true;
              }
            }
          }
        }

        // 1b. Smart left-turn yielding to oncoming traffic inside the same junction
        if (v.turn === "left" && !v.crashed && v.s < v.route.stopS + 32 && v.s > v.route.stopS - v.halfL - 22) {
          const oppDir = OPP_DIR[v.dir];
          let mustYield = false;
          for (const other of this.vehicles) {
            if (other.id === v.id || other.crashed) continue;
            if (other.jId !== v.jId || other.dir !== oppDir) continue;
            if (other.s > other.route.turnEndS + 4) continue;
            const otherDistToStop = other.route.stopS - other.halfL - other.s;
            const otherSig = this.signalMap.get(other.signalId);
            const oncomingMoving = other.hasEntered || (otherDistToStop < 115 && otherSig && otherSig.state === "green" && other.speed > 20);
            if (!oncomingMoving) continue;
            if (other.turn === "left") {
              // Deterministic tie-breaker so opposing left-turners alternate smoothly
              if (other.id < v.id && other.s > other.route.stopS - 18) {
                mustYield = true;
                break;
              }
            } else {
              mustYield = true;
              break;
            }
          }
          if (mustYield) {
            const yieldPoint = v.route.stopS + 6;
            const gap = Math.max(0, yieldPoint - v.s);
            const safeSpeed = gap <= 3 ? 0 : Math.sqrt(Math.max(0, 2 * v.decel * 0.9 * gap));
            if (safeSpeed < targetSpeed) {
              targetSpeed = safeSpeed;
              mustBrake = true;
            }
          }
        }

        // 2. Yield to crossing pedestrians directly ahead
        if (this.pedestrians.length > 0 && !v.hasEntered) {
          const fwdX = Math.cos(v.angle);
          const fwdY = Math.sin(v.angle);
          for (const p of this.pedestrians) {
            if (p.state !== "crossing") continue;
            const dx = p.x - v.x;
            const dy = p.y - v.y;
            const lon = dx * fwdX + dy * fwdY;
            const lat = Math.abs(-dx * fwdY + dy * fwdX);
            if (lon > v.halfL - 2 && lon < v.halfL + 62 && lat < 20) {
              const gap = lon - v.halfL - 14;
              const safeSpeed = gap <= 2 ? 0 : Math.sqrt(Math.max(0, 2 * v.decel * 0.9 * gap));
              if (safeSpeed < targetSpeed) {
                targetSpeed = safeSpeed;
                mustBrake = true;
              }
            }
          }
        }

        // 3. Same-lane car-following (forward cone bumper check + exact path gap)
        const fwdX = Math.cos(v.angle);
        const fwdY = Math.sin(v.angle);
        for (const other of this.vehicles) {
          if (other.id === v.id) continue;
          const dx = other.x - v.x;
          const dy = other.y - v.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > 140 * 140) continue;

          const otherFwdX = Math.cos(other.angle);
          const otherFwdY = Math.sin(other.angle);
          const align = fwdX * otherFwdX + fwdY * otherFwdY;
          if (align < 0.72) continue;

          const lon = dx * fwdX + dy * fwdY;
          const lat = Math.abs(-dx * fwdY + dy * fwdX);
          if (lon > 2 && lat < (v.halfW + other.halfW) * 0.9) {
            const closingSpeed = Math.max(0, v.speed - other.speed);
            const desiredGap = 12 + v.speed * 0.65 + closingSpeed * 0.25;
            const gap = lon - v.halfL - other.halfL - desiredGap;
            if (gap <= 2) {
              targetSpeed = 0;
              mustBrake = true;
            } else {
              // Follow smoothly matching leader speed + stopping buffer
              const approachCap = Math.sqrt(other.speed * other.speed + 2 * v.decel * 0.85 * gap);
              if (approachCap < targetSpeed) {
                targetSpeed = approachCap;
                mustBrake = gap < 42 || targetSpeed < v.speed - 6;
              }
            }
          }
        }

        // Apply acceleration / deceleration
        if (targetSpeed < v.speed) {
          v.speed = Math.max(targetSpeed, v.speed - v.decel * dt);
          v.braking = mustBrake || targetSpeed < v.maxSpeed * 0.6;
        } else {
          v.speed = Math.min(targetSpeed, v.speed + v.accel * dt);
          v.braking = v.speed < 8 && distToStop < 20 && sig && sig.state !== "green";
        }

        // Advance along path
        v.s += v.speed * dt;
        const pos = samplePath(v.route.path, v.s);
        v.x = pos.x;
        v.y = pos.y;
        v.angle = pos.angle;

        // Mark entered intersection once bumper crosses stop line
        if (!v.hasEntered && v.s >= stopS - 2) {
          v.hasEntered = true;
        }

        // Wait / Patience tracking (only for stopped cars before entering)
        if (!isDemo && !v.hasEntered && v.speed < 12) {
          v.stoppedEver = true;
          v.waitTime += dt;
          if (!v.honked && v.waitTime > v.patience * 0.65 && v.type !== "ambulance") {
            v.honked = true;
            this.sound.horn();
          }
          // Ambulance timeout penalty
          if (v.type === "ambulance" && v.waitTime >= v.patience) {
            this.loseLife("ambulance", v.x, v.y, "AMBULANCE DELAYED");
            v.waitTime = 0;
            v.patience = 18;
          }
          // Perimeter backup jam detection
          const offScreen = v.x < 12 || v.x > WORLD_W - 12 || v.y < 12 || v.y > WORLD_H - 12;
          if (offScreen) {
            v.jamTimer += dt;
            if (v.jamTimer >= 5.5) {
              v.jamTimer = 0;
              this.loseLife("gridlock", Math.max(60, Math.min(WORLD_W - 60, v.x)), Math.max(60, Math.min(WORLD_H - 60, v.y)), "LANE GRIDLOCK!");
              // Relief push: clear oldest car blocking this approach's edge
              v.waitTime = 0;
            }
          } else {
            v.jamTimer = Math.max(0, v.jamTimer - dt * 2);
          }
        } else if (v.speed > 40) {
          v.waitTime = Math.max(0, v.waitTime - dt * 1.4);
          v.jamTimer = 0;
        }

        // Segment handoff (Twin Metro) or Map Exit
        if (v.s >= v.route.path.length - 1) {
          if (v.route.nextHandoff) {
            const nextAp = this.approachMap.get(v.route.nextHandoff.approachId);
            if (nextAp) {
              const routeOvershoot = Math.max(0, v.s - (v.route.path.length - 1));
              const turn = nextAp.allowedTurns[Math.floor(Math.random() * nextAp.allowedTurns.length)];
              v.approachId = nextAp.id;
              v.jId = nextAp.jId;
              v.dir = nextAp.dir;
              v.signalId = nextAp.signalId;
              v.turn = turn;
              v.route = nextAp.routes[turn];
              v.s = routeOvershoot;
              v.hasEntered = false;
              v.honked = false;
              const handoffPosition = samplePath(v.route.path, v.s);
              v.x = handoffPosition.x;
              v.y = handoffPosition.y;
              v.angle = handoffPosition.angle;
              continue;
            }
          }
          // Exited map cleanly!
          toRemove.push(v.id);
          if (!isDemo) {
            this.handleVehicleCleared(v);
          }
        }
      }

      if (toRemove.length > 0) {
        const rm = new Set(toRemove);
        this.vehicles = this.vehicles.filter((v) => !rm.has(v.id));
      }
    }

    handleVehicleCleared(v) {
      this.passed += 1;
      if (v.type === "ambulance") {
        this.ambulancesSaved += 1;
        const pts = v.stoppedEver ? 65 : 120;
        this.score += pts;
        this.combo = Math.min(5, this.combo + 1);
        this.comboTimer = 6.5;
        this.sound.ambulanceBonus();
        this.floatingTexts.push({
          x: Math.max(60, Math.min(WORLD_W - 60, v.x)),
          y: Math.max(70, Math.min(WORLD_H - 50, v.y)),
          text: v.stoppedEver ? `+${pts}` : `+${pts} EXPRESS!`,
          color: "#0ea5e9",
          life: 1.35,
          maxLife: 1.35,
          size: 18,
        });
      } else {
        const pts = v.score * this.combo + SAFE_CLEAR_BONUS;
        this.score += pts;
        this.comboTimer = 4.2;
        if (this.passed % 5 === 0 && this.combo < 5) {
          this.combo += 1;
        }
        this.sound.scoreChime(this.combo);
        this.floatingTexts.push({
          x: Math.max(46, Math.min(WORLD_W - 46, v.x)),
          y: Math.max(72, Math.min(WORLD_H - 46, v.y)),
          text: `+${pts}`,
          color: this.combo >= 4 ? "#f59e0b" : "#16a34a",
          life: 0.9,
          maxLife: 0.9,
          size: 14,
        });
      }
    }

    checkCollisions() {
      const n = this.vehicles.length;
      for (let i = 0; i < n; i++) {
        const a = this.vehicles[i];
        if (a.crashed) continue;
        for (let j = i + 1; j < n; j++) {
          const b = this.vehicles[j];
          if (b.crashed) continue;
          if (sweptOBBOverlap(a, b)) {
            this.handleCrash(a, b);
            return;
          }
        }
      }
    }

    handleCrash(a, b) {
      a.crashed = true;
      b.crashed = true;
      a.crashTimer = 1.65;
      b.crashTimer = 1.65;
      a.speed = 0;
      b.speed = 0;

      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5;

      this.hitstopTimer = 0.09;
      this.shakeMag = 14;
      this.sound.crash();
      this.combo = 1;
      this.comboTimer = 0;

      // Skid marks
      this.skids.push({ x1: a.x - Math.cos(a.angle) * 20, y1: a.y - Math.sin(a.angle) * 20, x2: a.x, y2: a.y, alpha: 0.45 });
      this.skids.push({ x1: b.x - Math.cos(b.angle) * 20, y1: b.y - Math.sin(b.angle) * 20, x2: b.x, y2: b.y, alpha: 0.45 });
      if (this.skids.length > 24) this.skids.splice(0, 2);

      // Sparks & debris
      for (let i = 0; i < 26; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 190;
        this.particles.push({
          x: mx,
          y: my,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          r: 2.5 + Math.random() * 3.5,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          color: i % 3 === 0 ? "#ef4444" : i % 2 === 0 ? "#f59e0b" : "#fef08a",
          type: "spark",
        });
      }

      this.ripples.push({ x: mx, y: my, r: 8, maxR: 72, alpha: 0.9, color: "#ef4444" });
      this.loseLife("crash", mx, my, "COLLISION!");
    }

    loseLife(reason, x, y, label) {
      this.lives = Math.max(0, this.lives - 1);
      this.combo = 1;
      this.floatingTexts.push({ x, y: y - 16, text: label, color: "#dc2626", life: 1.4, maxLife: 1.4, size: 21 });
      this.showAlert(`${label} (${this.lives} ${this.lives === 1 ? "life" : "lives"} left)`);
      this.updateHUD();
      if (this.lives <= 0) {
        this.triggerGameOver(reason);
      }
    }

    updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.type === "spark") {
          p.vx *= 0.92;
          p.vy *= 0.92;
        } else {
          p.r += dt * 10;
        }
      }
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.r += (r.maxR - r.r) * Math.min(1, dt * 8) + dt * 20;
        r.alpha -= dt * 1.9;
        if (r.alpha <= 0) this.ripples.splice(i, 1);
      }
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const f = this.floatingTexts[i];
        f.life -= dt;
        f.y -= dt * 32;
        if (f.life <= 0) this.floatingTexts.splice(i, 1);
      }
    }

    showWaveBanner(wave) {
      this.dom.waveBannerSub.textContent = wave.clock;
      this.dom.waveBannerTitle.textContent = wave.phase.toUpperCase();
      this.dom.waveBanner.classList.remove("hidden");
      this.bannerTimer = 2.4;
    }

    showAlert(msg) {
      this.dom.alertToast.textContent = msg;
      this.dom.alertToast.classList.remove("hidden");
      this.alertTimer = 2.8;
    }

    updateHUD() {
      const wave = this.getCurrentWave();
      this.dom.hudScore.textContent = String(this.score);
      this.dom.hudPassed.textContent = String(this.passed);
      this.dom.hudBest.textContent = String(Math.max(this.score, this.save.best[this.selectedMap] || 0));
      this.dom.hudVehicles.textContent = String(this.vehicles.filter((vehicle) => !vehicle.crashed).length);
      const objectiveTarget = LEVEL_TARGETS[this.map.id] || 0;
      const objectiveProgress = Math.min(this.passed, objectiveTarget);
      this.dom.levelObjective.classList.toggle("hidden", objectiveTarget === 0);
      this.dom.levelObjectiveLabel.textContent = `${this.map.name.toUpperCase()} TARGET`;
      this.dom.levelObjectiveProgress.textContent = `${objectiveProgress} / ${objectiveTarget}`;
      this.dom.levelObjectiveProgressBar.style.width = objectiveTarget
        ? `${(objectiveProgress / objectiveTarget) * 100}%`
        : "0%";
      const timeLimit = LEVEL_TIME_LIMITS[this.map.id];
      if (timeLimit) {
        const remainingSeconds = Math.ceil(Math.max(0, timeLimit - this.elapsed));
        const minutes = Math.floor(remainingSeconds / 60);
        const seconds = remainingSeconds % 60;
        this.dom.hudClock.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
        this.dom.hudPhase.textContent = "LEFT";
      } else {
        this.dom.hudClock.textContent = wave.clock;
        this.dom.hudPhase.textContent = wave.phase;
      }

      if (this.combo > 1) {
        this.dom.hudCombo.textContent = `×${this.combo}`;
        this.dom.hudCombo.classList.remove("hidden");
      } else {
        this.dom.hudCombo.classList.add("hidden");
      }

      // Lives pips
      let pips = "";
      for (let i = 0; i < 3; i++) {
        pips += `<span class="life-pip${i >= this.lives ? " lost" : ""}"></span>`;
      }
      this.dom.hudLives.innerHTML = pips;

      // All-Stop button state
      const ready = this.allRedCharge >= 1 && this.allRedActive <= 0;
      const holding = this.allRedActive > 0;
      this.dom.btnAllRed.disabled = !ready;
      this.dom.btnAllRed.classList.toggle("ready", ready);
      this.dom.btnAllRed.classList.toggle("holding", holding);
      this.dom.allRedBar.style.width = holding
        ? `${(this.allRedActive / 4.2) * 100}%`
        : `${this.allRedCharge * 100}%`;
    }

    /* ------------------------------------------------------------------------
     * RENDERING (Architectural Miniature City Aesthetic)
     * ------------------------------------------------------------------------ */
    render() {
      const ctx = this.ctx;
      const T = THEMES[this.theme];
      const { scale, ox, oy, dpr, w, h } = this.view;

      ctx.save();
      ctx.scale(dpr, dpr);

      // Fill entire viewport background with matching grass/night tone so no harsh bars appear
      ctx.fillStyle = T.grass;
      ctx.fillRect(0, 0, w, h);

      // Subtle grass mowing stripes outside world too
      ctx.fillStyle = T.grassStripe;
      for (let sx = -200; sx < w + 200; sx += 96) {
        ctx.fillRect(sx, 0, 48, h);
      }

      // Transform into logical 1000x700 world + micro screen shake
      const sx = this.shakeMag > 0 ? (Math.random() - 0.5) * this.shakeMag : 0;
      const sy = this.shakeMag > 0 ? (Math.random() - 0.5) * this.shakeMag : 0;
      ctx.translate(ox + sx, oy + sy);
      ctx.scale(scale, scale);

      this.drawGroundAndPlazas(ctx, T);
      this.drawRoads(ctx, T);
      this.drawSkids(ctx);
      this.drawCrosswalksAndStopLines(ctx, T);
      this.drawHoverHighlight(ctx);
      this.drawJamWarnings(ctx);
      this.drawPedestrians(ctx, T);
      this.drawVehicles(ctx, T);
      this.drawBuildings(ctx, T);
      this.drawTrees(ctx, T);
      this.drawTrafficLights(ctx, T);
      this.drawRipples(ctx);
      this.drawParticles(ctx);
      this.drawFloatingTexts(ctx);

      if (T.ambientOverlay) {
        ctx.fillStyle = T.ambientOverlay;
        ctx.fillRect(-400, -400, WORLD_W + 800, WORLD_H + 800);
      }

      ctx.restore();
    }

    drawGroundAndPlazas(ctx, T) {
      for (const pl of this.map.plazas) {
        // Paved plaza pad
        ctx.fillStyle = T.sidewalk;
        this.roundRect(ctx, pl.x, pl.y, pl.w, pl.h, 14);
        ctx.fill();
        ctx.strokeStyle = T.curb;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Central fountain
        ctx.fillStyle = T.waterRim;
        ctx.beginPath();
        ctx.arc(pl.fx, pl.fy, pl.fr + 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = T.water;
        ctx.beginPath();
        ctx.arc(pl.fx, pl.fy, pl.fr, 0, Math.PI * 2);
        ctx.fill();

        // Animated water ripple
        const rPulse = ((this.time * 14) % pl.fr) * 0.85;
        ctx.strokeStyle = "rgba(255,255,255,0.45)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(pl.fx, pl.fy, 4 + rPulse, 0, Math.PI * 2);
        ctx.stroke();

        // Benches
        ctx.fillStyle = T.bench;
        ctx.fillRect(pl.fx - 58, pl.fy - 14, 18, 6);
        ctx.fillRect(pl.fx + 40, pl.fy + 8, 18, 6);
      }
    }

    drawRoads(ctx, T) {
      const bleed = 600;
      const curbPad = 14;

      // 1. Sidewalks / Curbs
      ctx.fillStyle = T.curb;
      for (const r of this.map.roads) {
        if (r.orient === "v") {
          ctx.fillRect(r.cx - r.half - curbPad, -bleed, (r.half + curbPad) * 2, WORLD_H + bleed * 2);
        } else {
          ctx.fillRect(-bleed, r.cy - r.half - curbPad, WORLD_W + bleed * 2, (r.half + curbPad) * 2);
        }
      }
      ctx.fillStyle = T.sidewalk;
      for (const r of this.map.roads) {
        if (r.orient === "v") {
          ctx.fillRect(r.cx - r.half - curbPad + 2, -bleed, (r.half + curbPad - 2) * 2, WORLD_H + bleed * 2);
        } else {
          ctx.fillRect(-bleed, r.cy - r.half - curbPad + 2, WORLD_W + bleed * 2, (r.half + curbPad - 2) * 2);
        }
      }

      // 2. Asphalt surface
      ctx.fillStyle = T.asphalt;
      for (const r of this.map.roads) {
        if (r.orient === "v") {
          ctx.fillRect(r.cx - r.half, -bleed, r.half * 2, WORLD_H + bleed * 2);
        } else {
          ctx.fillRect(-bleed, r.cy - r.half, WORLD_W + bleed * 2, r.half * 2);
        }
      }

      // 3. Subtle shoulder border lines
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = 2;
      for (const r of this.map.roads) {
        if (r.orient === "v") {
          ctx.beginPath();
          ctx.moveTo(r.cx - r.half + 3, -bleed);
          ctx.lineTo(r.cx - r.half + 3, WORLD_H + bleed);
          ctx.moveTo(r.cx + r.half - 3, -bleed);
          ctx.lineTo(r.cx + r.half - 3, WORLD_H + bleed);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(-bleed, r.cy - r.half + 3);
          ctx.lineTo(WORLD_W + bleed, r.cy - r.half + 3);
          ctx.moveTo(-bleed, r.cy + r.half - 3);
          ctx.lineTo(WORLD_W + bleed, r.cy + r.half - 3);
          ctx.stroke();
        }
      }

      // 4. Center double yellow dividers (clipped outside intersection boxes)
      ctx.strokeStyle = T.yellowLine;
      ctx.lineWidth = 2.2;
      for (const r of this.map.roads) {
        if (r.orient === "v") {
          ctx.beginPath();
          ctx.moveTo(r.cx - 2.2, -bleed);
          ctx.lineTo(r.cx - 2.2, WORLD_H + bleed);
          ctx.moveTo(r.cx + 2.2, -bleed);
          ctx.lineTo(r.cx + 2.2, WORLD_H + bleed);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(-bleed, r.cy - 2.2);
          ctx.lineTo(WORLD_W + bleed, r.cy - 2.2);
          ctx.moveTo(-bleed, r.cy + 2.2);
          ctx.lineTo(WORLD_W + bleed, r.cy + 2.2);
          ctx.stroke();
        }
      }

      // 5. Dashed lane lines for dual-lane Avenue map
      if (this.map.lanesPerDir === 2) {
        ctx.save();
        ctx.strokeStyle = T.marking;
        ctx.lineWidth = 2;
        ctx.setLineDash([16, 16]);
        const lw = this.map.laneWidth;
        for (const r of this.map.roads) {
          if (r.orient === "v") {
            ctx.beginPath();
            ctx.moveTo(r.cx - lw, -bleed);
            ctx.lineTo(r.cx - lw, WORLD_H + bleed);
            ctx.moveTo(r.cx + lw, -bleed);
            ctx.lineTo(r.cx + lw, WORLD_H + bleed);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.moveTo(-bleed, r.cy - lw);
            ctx.lineTo(WORLD_W + bleed, r.cy - lw);
            ctx.moveTo(-bleed, r.cy + lw);
            ctx.lineTo(WORLD_W + bleed, r.cy + lw);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // 6. Clean intersection boxes (covers center dividers)
      for (const j of this.map.junctions) {
        ctx.fillStyle = T.junctionBox;
        ctx.fillRect(j.cx - j.roadHalf, j.cy - j.roadHalf, j.roadHalf * 2, j.roadHalf * 2);

        // Subtle crisp corner apron shading
        ctx.strokeStyle = "rgba(255,255,255,0.08)";
        ctx.lineWidth = 2;
        ctx.strokeRect(j.cx - j.roadHalf + 1, j.cy - j.roadHalf + 1, j.roadHalf * 2 - 2, j.roadHalf * 2 - 2);
      }

      // 7. Directional pavement arrows on approaching lanes
      ctx.save();
      ctx.strokeStyle = "rgba(244, 241, 234, 0.42)";
      ctx.fillStyle = "rgba(244, 241, 234, 0.42)";
      ctx.lineWidth = 2.4;
      for (const ap of this.map.approaches) {
        const ax = ap.stopPt.x - ap.dirVec.x * 46;
        const ay = ap.stopPt.y - ap.dirVec.y * 46;
        const ang = Math.atan2(ap.dirVec.y, ap.dirVec.x);
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(ang);
        // Straight arrow shaft
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(8, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(4, -4.5);
        ctx.lineTo(4, 4.5);
        ctx.closePath();
        ctx.fill();
        if (this.map.lanesPerDir === 2) {
          // Turn chevron hint
          const ty = ap.laneIdx === 0 ? -7 : 7;
          ctx.beginPath();
          ctx.moveTo(-3, 0);
          ctx.lineTo(1, ty);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    drawCrosswalksAndStopLines(ctx, T) {
      // Zebra crosswalks
      ctx.fillStyle = T.crosswalk;
      for (const cw of this.map.crosswalks) {
        const stripes = this.map.lanesPerDir === 2 ? 9 : 6;
        for (let i = 0; i < stripes; i++) {
          const t = (i + 0.5) / stripes;
          const px = cw.x1 + (cw.x2 - cw.x1) * t;
          const py = cw.y1 + (cw.y2 - cw.y1) * t;
          if (cw.horiz) {
            ctx.fillRect(px - 4.5, py - 8, 9, 16);
          } else {
            ctx.fillRect(px - 8, py - 4.5, 16, 9);
          }
        }
      }

      // Stop bars glowing faintly with signal state
      for (const j of this.map.junctions) {
        for (const [dir, sig] of Object.entries(j.signals)) {
          const dVec = DIR_VECS[dir];
          const rVec = RIGHT_VECS[dir];
          const cx = j.cx - dVec.x * j.stopDist + rVec.x * (j.roadHalf * 0.5);
          const cy = j.cy - dVec.y * j.stopDist + rVec.y * (j.roadHalf * 0.5);
          const isVert = dir === "N" || dir === "S";
          const len = j.roadHalf - 4;

          ctx.save();
          // Main crisp white stop bar
          ctx.fillStyle = T.stopLine;
          if (isVert) ctx.fillRect(cx - len * 0.5, cy - 2.5, len, 5);
          else ctx.fillRect(cx - 2.5, cy - len * 0.5, 5, len);

          // Color strip right beneath stop bar to make green/yellow/red super readable!
          const tint = sig.state === "green" ? "#22c55e" : sig.state === "yellow" ? "#f59e0b" : "#ef4444";
          ctx.fillStyle = tint;
          ctx.globalAlpha = sig.state === "green" ? 0.85 : 0.9;
          if (isVert) ctx.fillRect(cx - len * 0.5, cy + (dir === "N" ? -6.5 : 3.5), len, 3);
          else ctx.fillRect(cx + (dir === "W" ? -6.5 : 3.5), cy - len * 0.5, 3, len);
          ctx.restore();
        }
      }
    }

    drawHoverHighlight(ctx) {
      if (!this.hoverSignalId || this.mode !== "playing") return;
      const sig = this.signalMap.get(this.hoverSignalId);
      if (!sig) return;
      ctx.save();
      ctx.fillStyle = sig.state === "green" ? "rgba(239,68,68,0.14)" : "rgba(34,197,94,0.16)";
      ctx.strokeStyle = sig.state === "green" ? "rgba(239,68,68,0.65)" : "rgba(34,197,94,0.75)";
      ctx.lineWidth = 2;
      this.roundRect(ctx, sig.zoneX - sig.zoneW * 0.5, sig.zoneY - sig.zoneH * 0.5, sig.zoneW, sig.zoneH, 10);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    drawJamWarnings(ctx) {
      if (this.mode !== "playing") return;
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 10);
      for (const v of this.vehicles) {
        if (v.jamTimer <= 0.4) continue;
        const px = Math.max(26, Math.min(WORLD_W - 26, v.x));
        const py = Math.max(66, Math.min(WORLD_H - 26, v.y));
        ctx.save();
        ctx.fillStyle = `rgba(239, 68, 68, ${0.45 + pulse * 0.5})`;
        ctx.beginPath();
        ctx.arc(px, py, 16 + pulse * 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "900 15px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("!", px, py + 1);
        ctx.restore();
      }
    }

    drawSkids(ctx) {
      for (const s of this.skids) {
        ctx.strokeStyle = `rgba(20, 22, 26, ${s.alpha})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.stroke();
      }
    }

    drawPedestrians(ctx, T) {
      for (const p of this.pedestrians) {
        const bob = p.state === "crossing" ? Math.sin(p.phase) * 1.4 : 0;
        ctx.fillStyle = T.shadow;
        ctx.beginPath();
        ctx.ellipse(p.x + 1.5, p.y + 3, 5, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y + bob, 4.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#f2cbb0";
        ctx.beginPath();
        ctx.arc(p.x, p.y + bob - 1, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawVehicles(ctx, T) {
      const blinkOn = Math.floor(this.time * 4.5) % 2 === 0;

      for (const v of this.vehicles) {
        ctx.save();
        ctx.translate(v.x, v.y);
        ctx.rotate(v.angle);

        const hl = v.halfL;
        const hw = v.halfW;

        // Soft cast shadow
        ctx.fillStyle = T.shadow;
        this.roundRect(ctx, -hl + 2, -hw + 3, v.length, v.width, 5.5);
        ctx.fill();

        // Headlight cones in dusk/night
        if (T.headlights && !v.crashed) {
          const grad = ctx.createLinearGradient(hl, 0, hl + 68, 0);
          grad.addColorStop(0, "rgba(255, 244, 196, 0.34)");
          grad.addColorStop(1, "rgba(255, 244, 196, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(hl - 2, -hw + 2);
          ctx.lineTo(hl + 68, -hw - 16);
          ctx.lineTo(hl + 68, hw + 16);
          ctx.lineTo(hl - 2, hw - 2);
          ctx.closePath();
          ctx.fill();
        }

        // Body
        ctx.fillStyle = v.crashed ? "#4c515c" : v.color;
        this.roundRect(ctx, -hl, -hw, v.length, v.width, v.type === "bus" ? 4.5 : 5.5);
        ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0,0.22)";
        ctx.lineWidth = 1;
        ctx.stroke();

        // Vehicle details by type
        if (v.type === "ambulance") {
          // Red side stripe & roof cross
          ctx.fillStyle = "#e11d48";
          ctx.fillRect(-hl + 4, -hw + 2, v.length - 18, 3);
          ctx.fillRect(-hl + 4, hw - 5, v.length - 18, 3);
          ctx.fillRect(-8, -5.5, 4, 11);
          ctx.fillRect(-11.5, -2, 11, 4);
          // Windshield
          ctx.fillStyle = "#263242";
          this.roundRect(ctx, hl - 14, -hw + 3, 7, v.width - 6, 2);
          ctx.fill();
          // Flashing red/blue siren bar
          const redOn = Math.sin(v.sirenPhase) > 0;
          ctx.fillStyle = redOn ? "#ef4444" : "#3b82f6";
          ctx.shadowColor = redOn ? "#ef4444" : "#3b82f6";
          ctx.shadowBlur = 12;
          ctx.fillRect(hl - 17, -hw + 3, 3.5, v.width * 0.5 - 3);
          ctx.fillStyle = redOn ? "#3b82f6" : "#ef4444";
          ctx.shadowColor = redOn ? "#3b82f6" : "#ef4444";
          ctx.fillRect(hl - 17, 0, 3.5, v.width * 0.5 - 3);
          ctx.shadowBlur = 0;
        } else if (v.type === "truck") {
          // Cargo trailer + cab
          ctx.fillStyle = "rgba(255,255,255,0.86)";
          this.roundRect(ctx, -hl + 2, -hw + 2, v.length - 18, v.width - 4, 2.5);
          ctx.fill();
          ctx.strokeStyle = "rgba(0,0,0,0.16)";
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = "#222b38";
          this.roundRect(ctx, hl - 11, -hw + 3, 6, v.width - 6, 1.5);
          ctx.fill();
        } else if (v.type === "bus") {
          // Roof AC units & front windshield
          ctx.fillStyle = "rgba(255,255,255,0.26)";
          this.roundRect(ctx, -hl + 5, -hw + 3, v.length - 16, v.width - 6, 3);
          ctx.fill();
          ctx.fillStyle = "rgba(30,36,44,0.22)";
          ctx.fillRect(-14, -hw + 5, 11, v.width - 10);
          ctx.fillRect(4, -hw + 5, 9, v.width - 10);
          ctx.fillStyle = "#222b38";
          this.roundRect(ctx, hl - 8, -hw + 3, 5, v.width - 6, 1.5);
          ctx.fill();
        } else {
          // Roof & windshield
          const roofStart = v.type === "suv" ? -hl + 6 : -hl + 8;
          const roofLen = v.type === "suv" ? v.length - 16 : v.length - 19;
          ctx.fillStyle = "#24303f";
          this.roundRect(ctx, roofStart - 2, -hw + 2.6, roofLen + 6, v.width - 5.2, 3.2);
          ctx.fill();
          ctx.fillStyle = v.crashed ? "#606673" : v.color;
          this.roundRect(ctx, roofStart + 1.5, -hw + 3.8, roofLen - 3, v.width - 7.6, 2.5);
          ctx.fill();
          // Subtle roof highlight
          ctx.fillStyle = "rgba(255,255,255,0.2)";
          ctx.fillRect(roofStart + 3, -hw + 4.8, roofLen - 6, 3);
          if (v.type === "sport") {
            ctx.fillStyle = "rgba(255,255,255,0.55)";
            ctx.fillRect(-hl + 2, -1.6, v.length - 4, 3.2);
          }
        }

        // Brake lights
        if (v.braking && !v.crashed) {
          ctx.fillStyle = "#ff2e2e";
          ctx.shadowColor = "#ff2e2e";
          ctx.shadowBlur = 8;
          ctx.fillRect(-hl - 1, -hw + 2.5, 2.6, 4.5);
          ctx.fillRect(-hl - 1, hw - 7, 2.6, 4.5);
          ctx.shadowBlur = 0;
        }

        // Turn blinkers (clearly show left/right turn intent!)
        if (!v.crashed && v.turn !== "straight" && blinkOn && v.s < v.route.turnEndS + 10) {
          ctx.fillStyle = "#fbbf24";
          ctx.shadowColor = "#fbbf24";
          ctx.shadowBlur = 9;
          const by = v.turn === "left" ? -hw - 1 : hw - 2.5;
          ctx.fillRect(hl - 7, by, 5.5, 3.5);
          ctx.fillRect(-hl + 2, by, 5.5, 3.5);
          ctx.shadowBlur = 0;
        }

        ctx.restore();

        // Siren expanding pulse ring for ambulance
        if (v.type === "ambulance" && !v.crashed) {
          const rP = 18 + (Math.sin(v.sirenPhase) * 0.5 + 0.5) * 14;
          ctx.strokeStyle = Math.sin(v.sirenPhase) > 0 ? "rgba(239,68,68,0.45)" : "rgba(59,130,246,0.45)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(v.x, v.y, rP, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Patience bar (only shown when car has been waiting meaningfully)
        if (!v.crashed && v.waitTime > 4 && this.mode === "playing") {
          const pct = Math.min(1, v.waitTime / v.patience);
          const bx = v.x - 14;
          const by = v.y - 24;
          ctx.fillStyle = "rgba(18, 22, 28, 0.72)";
          this.roundRect(ctx, bx, by, 28, 5, 2.5);
          ctx.fill();
          ctx.fillStyle = pct > 0.72 ? "#ef4444" : pct > 0.42 ? "#f59e0b" : "#22c55e";
          this.roundRect(ctx, bx + 1, by + 1, Math.max(2, 26 * (1 - pct)), 3, 1.5);
          ctx.fill();
        }
      }
    }

    drawBuildings(ctx, T) {
      for (const b of this.map.buildings) {
        const pal = T.buildings[b.p % T.buildings.length];
        // Cast shadow toward bottom-right
        ctx.fillStyle = T.buildingShadow;
        this.roundRect(ctx, b.x + 10, b.y + 12, b.w, b.h, 8);
        ctx.fill();

        // Building lower rim (extruded wall depth)
        ctx.fillStyle = pal.wall;
        this.roundRect(ctx, b.x, b.y + 4, b.w, b.h, 7);
        ctx.fill();

        // Roof plane
        ctx.fillStyle = pal.roof;
        this.roundRect(ctx, b.x, b.y, b.w, b.h - 4, 7);
        ctx.fill();

        // Architectural accent strip / parapet
        ctx.fillStyle = pal.accent;
        ctx.fillRect(b.x + 10, b.y + 8, b.w - 20, 6);

        // Rooftop AC boxes / skylights
        ctx.fillStyle = "rgba(0,0,0,0.08)";
        ctx.fillRect(b.x + 14, b.y + 24, 18, 14);
        ctx.fillRect(b.x + b.w - 34, b.y + b.h - 30, 20, 14);

        // Lit skylight windows at Dusk/Night
        if (T.windowsLit) {
          ctx.fillStyle = "rgba(255, 224, 140, 0.78)";
          for (let wy = b.y + 22; wy < b.y + b.h - 22; wy += 20) {
            for (let wx = b.x + 40; wx < b.x + b.w - 38; wx += 22) {
              ctx.fillRect(wx, wy, 10, 7);
            }
          }
        }
      }
    }

    drawTrees(ctx, T) {
      for (let i = 0; i < this.map.trees.length; i++) {
        const tr = this.map.trees[i];
        const swayX = Math.sin(this.time * 1.1 + i * 1.7) * 1.4;
        const swayY = Math.cos(this.time * 0.9 + i * 1.2) * 0.9;

        // Shadow
        ctx.fillStyle = T.shadow;
        ctx.beginPath();
        ctx.arc(tr.x + 5, tr.y + 6, tr.r, 0, Math.PI * 2);
        ctx.fill();

        // Canopy outer
        ctx.fillStyle = T.trees[i % T.trees.length];
        ctx.beginPath();
        ctx.arc(tr.x + swayX, tr.y + swayY, tr.r, 0, Math.PI * 2);
        ctx.fill();

        // Sunlit crown highlight
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.beginPath();
        ctx.arc(tr.x + swayX - tr.r * 0.24, tr.y + swayY - tr.r * 0.24, tr.r * 0.56, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawTrafficLights(ctx, T) {
      for (const sig of this.signalMap.values()) {
        const isHover = this.hoverSignalId === sig.id && this.mode === "playing";
        const px = sig.postX;
        const py = sig.postY;

        ctx.save();
        // Ground shadow
        ctx.fillStyle = T.shadow;
        this.roundRect(ctx, px - 8, py - 19, 20, 42, 7);
        ctx.fill();

        // Interactive outer ring when hovered
        if (isHover) {
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 3;
          this.roundRect(ctx, px - 12, py - 24, 24, 48, 9);
          ctx.stroke();
        }

        // 3-lamp traffic signal housing
        ctx.fillStyle = "#1f242d";
        this.roundRect(ctx, px - 10, py - 22, 20, 44, 7);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.22)";
        ctx.lineWidth = 1.4;
        ctx.stroke();

        const isPending = sig.state === "red" && sig.pendingGreenTimer > 0;
        const lamps = [
          { dy: -13, active: sig.state === "red", on: "#ef4444", off: "#4a1c1c" },
          { dy: 0, active: sig.state === "yellow" || isPending, on: "#f59e0b", off: "#4a3514" },
          { dy: 13, active: sig.state === "green", on: "#22c55e", off: "#163d24" },
        ];

        for (const lamp of lamps) {
          ctx.fillStyle = lamp.active ? lamp.on : lamp.off;
          if (lamp.active) {
            ctx.shadowColor = lamp.on;
            ctx.shadowBlur = T.lampGlow ? 16 : 10;
          }
          ctx.beginPath();
          ctx.arc(px, py + lamp.dy, 4.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;

          if (lamp.active) {
            ctx.fillStyle = "rgba(255,255,255,0.45)";
            ctx.beginPath();
            ctx.arc(px - 1.4, py + lamp.dy - 1.4, 1.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Small key hint badge tucked beside signal post during play
        if (this.mode === "playing" && sig.keyLabel) {
          const kx = px + 16;
          const ky = py + 16;
          ctx.fillStyle = "rgba(252, 250, 245, 0.92)";
          ctx.strokeStyle = "rgba(30, 36, 44, 0.25)";
          ctx.lineWidth = 1;
          this.roundRect(ctx, kx - 8, ky - 8, 16, 16, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#1e242c";
          ctx.font = "800 9.5px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(sig.keyLabel, kx, ky + 0.5);
        }

        ctx.restore();
      }
    }

    drawRipples(ctx) {
      for (const r of this.ripples) {
        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = Math.max(0, r.alpha);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawParticles(ctx) {
      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawFloatingTexts(ctx) {
      for (const f of this.floatingTexts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
        ctx.font = `900 ${f.size}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = 4;
        ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
        if (this.theme === "night") ctx.strokeStyle = "rgba(12, 18, 28, 0.85)";
        ctx.strokeText(f.text, f.x, f.y);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      }
    }

    roundRect(ctx, x, y, w, h, r) {
      const rr = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }
  }

  /* --------------------------------------------------------------------------
   * BOOT
   * -------------------------------------------------------------------------- */
  window.addEventListener("DOMContentLoaded", () => {
    const canvas = document.getElementById("gameCanvas");
    if (!canvas) return;
    window.__crossflow = new TrafficGame(canvas);
  });
})();
