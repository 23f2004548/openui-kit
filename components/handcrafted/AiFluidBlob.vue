<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  /** 'idle' | 'listening' | 'thinking' | 'speaking' */
  state: {
    type: String,
    default: 'idle',
    validator: (v) => ['idle', 'listening', 'thinking', 'speaking'].includes(v),
  },
  /** Audio intensity from 0 (silence) to 1 (peak). Omit to simulate a voice. */
  level: {
    type: Number,
    default: undefined,
  },
  /** Three hex colors: [shadow, liquid, highlight]. */
  colors: {
    type: Array,
    default: () => ['#070b18', '#2f5299', '#a7deff'],
  },
  /** Orb diameter as a fraction of the shorter container side (0.2..0.95). */
  size: {
    type: Number,
    default: 0.72,
  },
  /** Outer glow strength (0..2). Set to 0 to disable. */
  glow: {
    type: Number,
    default: 1,
  },
  /** Playback speed multiplier. Set to 0 to pause (prop changes still redraw). */
  speed: {
    type: Number,
    default: 1,
  },
  /** Let the pointer gently steer the liquid inside the circle. */
  interactive: {
    type: Boolean,
    default: true,
  },
  /** Accessible name for the orb. Omit if a nearby label already describes state. */
  label: {
    type: String,
    default: undefined,
  },
})

const containerRef = ref(null)
const canvasRef = ref(null)

const clampedSize = computed(() => Math.min(0.95, Math.max(0.2, props.size)))
const clampedGlow = computed(() => Math.min(2, Math.max(0, props.glow)))
const clampedSpeed = computed(() => Math.max(0, props.speed))

function parseHexToRgb(hex) {
  let cleaned = String(hex).trim().replace(/^#/, '')
  if (cleaned.length === 3) {
    cleaned = cleaned
      .split('')
      .map((ch) => ch + ch)
      .join('')
  }
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return [0.5, 0.5, 0.5]
  const n = parseInt(cleaned, 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

function stateToWeights(state) {
  if (state === 'listening') return [0, 1, 0, 0]
  if (state === 'thinking') return [0, 0, 1, 0]
  if (state === 'speaking') return [0, 0, 0, 1]
  return [1, 0, 0, 0]
}

function simulateVoiceLevel(t, speaking) {
  if (speaking) {
    const phrase = 0.5 + 0.5 * Math.sin(t * 1.15)
    const syllable =
      0.5 +
      0.3 * Math.sin(t * 6.4 + 0.6) +
      0.16 * Math.sin(t * 11.3 + 1.9) +
      0.1 * Math.cos(t * 3.7)
    const pause = Math.max(0, Math.min(1, phrase * 1.35 - 0.1))
    return Math.max(0.08, Math.min(1, syllable * (0.45 + 0.55 * pause)))
  }
  const ambient =
    0.42 +
    0.28 * Math.sin(t * 3.1) +
    0.18 * Math.sin(t * 7.2 + 0.9) +
    0.08 * Math.cos(t * 13.0)
  return Math.max(0.12, Math.min(0.95, ambient))
}

const VERTEX_SHADER = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`

const FRAGMENT_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

varying vec2 vUv;

uniform vec2 uResolution;
uniform float uTime;
uniform float uSize;
uniform float uGlow;
uniform float uLevel;
uniform vec4 uState;
uniform vec2 uPointer;
uniform vec3 uShadow;
uniform vec3 uLiquid;
uniform vec3 uHighlight;

const float PI = 3.14159265359;

mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec3 srgbToLinear(vec3 c) {
  return pow(max(c, vec3(0.0)), vec3(2.2));
}

vec3 linearToSrgb(vec3 c) {
  return pow(max(c, vec3(0.0)), vec3(1.0 / 2.2));
}

vec3 acesToneMap(vec3 x) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

vec2 evalGlassFold(vec2 p, float angle, float shift, float phase, float freq, float amp, float sharp, float softFalloff) {
  vec2 rp = rot2(angle) * p;
  float curve = sin(rp.x * freq + phase) * amp
              + cos(rp.x * (freq * 0.58) - phase * 0.52 + 0.9) * (amp * 0.55)
              + shift;
  float d = rp.y - curve;
  float sideShade = smoothstep(-0.025, 0.02, d) * exp(-max(d, 0.0) * softFalloff);
  float crest = exp(-abs(d) * sharp);
  float softGlow = exp(-abs(d) * (sharp * 0.24));
  return vec2(sideShade, crest * 0.95 + softGlow * 0.26);
}

void main() {
  vec2 res = max(uResolution, vec2(1.0));
  float minDim = min(res.x, res.y);
  vec2 centered = (gl_FragCoord.xy - 0.5 * res) / (0.5 * minDim);
  float px = 2.0 / minDim;

  float radius = clamp(uSize, 0.2, 0.95);
  vec2 q = centered / radius;
  float r2 = dot(q, q);
  float r = sqrt(max(r2, 0.0));

  float wIdle = uState.x;
  float wListen = uState.y;
  float wThink = uState.z;
  float wSpeak = uState.w;

  float t = uTime;
  float lvl = clamp(uLevel, 0.0, 1.0);

  vec3 cShadow = srgbToLinear(uShadow);
  vec3 cLiquid = srgbToLinear(uLiquid);
  vec3 cHighlight = srgbToLinear(uHighlight);

  float glowBreath = 1.0 + 0.07 * sin(t * 1.1) + (wSpeak * 0.22 + wListen * 0.14) * lvl;
  float glowAng = atan(q.y, q.x);
  float glowMod = 0.85 + 0.15 * sin(glowAng * 2.0 - t * 0.4 + 0.7);
  float distOut = max(r - 0.96, 0.0);
  float outerHalo = exp(-distOut * 4.2) * 0.14 + exp(-distOut * 1.7) * 0.045;
  vec3 haloLin = mix(cLiquid, cHighlight, 0.48) * outerHalo * glowBreath * glowMod * uGlow;

  float aa = max(px / radius * 1.5, 0.002);
  float sphereMask = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, r);

  float nz = sqrt(max(0.0, 1.0 - min(r2, 1.0)));
  vec3 N = normalize(vec3(q, nz + 1e-4));

  vec2 ptr = uPointer * (0.22 * (1.0 - 0.4 * r2));
  vec2 uv = q * (1.0 - 0.17 * r2) - ptr * 0.5;

  float warpAmp = 0.08 + 0.06 * wSpeak * (0.4 + lvl) - 0.02 * wListen;
  vec2 flow = uv + vec2(
    sin(uv.y * 1.85 + t * 0.36 + uPointer.x * 1.1),
    cos(uv.x * 1.75 - t * 0.32 + uPointer.y * 1.1)
  ) * warpAmp;

  vec3 keyDir = normalize(vec3(-0.38, 0.56, 0.74));
  float domeLight = pow(max(dot(N, keyDir), 0.0), 2.4);
  vec3 fluidLin = cShadow * 0.65 + cLiquid * (0.045 * domeLight);

  float foldAmp = 1.0 + wSpeak * (0.38 + 0.42 * lvl) - wListen * 0.28;
  float foldSpeed = mix(0.42, 0.92, wSpeak) + wIdle * -0.1;
  float sharp = mix(34.0, 44.0, wSpeak) + wIdle * -4.0;
  float intensity = wIdle * 0.72 + wListen * 0.38 + wThink * 0.48 + wSpeak * (1.02 + 0.48 * lvl);

  vec2 f1 = evalGlassFold(flow, -0.78 + 0.12 * sin(t * 0.24), -0.04, t * foldSpeed * 0.8 + 0.5, 1.55, 0.30 * foldAmp, sharp, 2.35);
  vec2 f2 = evalGlassFold(flow, 0.62 - 0.14 * cos(t * 0.21), 0.08, -t * foldSpeed * 0.72 + 2.2, 1.4, 0.28 * foldAmp, sharp * 1.05, 2.65);
  vec2 f3 = evalGlassFold(flow, -1.92 + 0.1 * sin(t * 0.18 + 1.0), -0.18, t * foldSpeed * 0.95 - 0.9, 1.9, 0.22 * foldAmp, sharp * 1.2, 3.1);
  vec2 f4 = evalGlassFold(flow, 1.48 + 0.12 * cos(t * 0.16), 0.16, t * foldSpeed * 0.6 + 3.4, 1.25, 0.25 * foldAmp, sharp * 0.95, 2.8);

  vec2 disp = normalize(vec2(0.75, 0.66) + uPointer * 0.3) * (0.008 + 0.006 * wSpeak * lvl);
  float rDisp = evalGlassFold(flow + disp, -0.78 + 0.12 * sin(t * 0.24), -0.04, t * foldSpeed * 0.8 + 0.5, 1.55, 0.30 * foldAmp, sharp, 2.35).y
              + evalGlassFold(flow + disp, 0.62 - 0.14 * cos(t * 0.21), 0.08, -t * foldSpeed * 0.72 + 2.2, 1.4, 0.28 * foldAmp, sharp * 1.05, 2.65).y;
  float bDisp = evalGlassFold(flow - disp, -0.78 + 0.12 * sin(t * 0.24), -0.04, t * foldSpeed * 0.8 + 0.5, 1.55, 0.30 * foldAmp, sharp, 2.35).y
              + evalGlassFold(flow - disp, 0.62 - 0.14 * cos(t * 0.21), 0.08, -t * foldSpeed * 0.72 + 2.2, 1.4, 0.28 * foldAmp, sharp * 1.05, 2.65).y;

  float glassBody = clamp(f1.x * 0.55 + f2.x * 0.48 + f3.x * 0.36 + f4.x * 0.28, 0.0, 1.2);
  float pocketMask = smoothstep(0.0, 0.85, glassBody);
  fluidLin = mix(fluidLin, mix(cShadow, cLiquid, 0.85) * (0.38 + 0.62 * nz), pocketMask * 0.88);
  float overlap = f1.x * f2.x * 0.65 + f2.x * f3.x * 0.4;
  fluidLin += mix(cLiquid, cHighlight, 0.2) * overlap * (0.28 + 0.22 * wSpeak * lvl);

  float ridgeSum = f1.y * 0.65 + f2.y * 0.6 + f3.y * 0.42 + f4.y * 0.3;
  float base12 = max(f1.y + f2.y, 1e-4);
  float rShift = clamp((rDisp - (f1.y + f2.y)) / (base12 + 0.35), -0.35, 0.35);
  float bShift = clamp((bDisp - (f1.y + f2.y)) / (base12 + 0.35), -0.35, 0.35);
  float satHint = length(cHighlight - vec3(dot(cHighlight, vec3(0.3333))));
  float dispStrength = 0.45 + 0.4 * satHint;
  vec3 prismMod = vec3(1.0 + rShift * dispStrength, 1.0, 1.0 + bShift * dispStrength);
  vec3 causticLin = mix(cLiquid, cHighlight, 0.78) * ridgeSum * prismMod;
  fluidLin += causticLin * intensity * (0.48 + 0.28 * (1.0 - r * 0.35));

  if (wSpeak > 0.005) {
    vec2 sp = rot2(-0.55 + 0.1 * sin(t * 0.48)) * flow;
    float wave1 = sin(sp.x * 2.4 - t * 2.2) * (0.14 + 0.16 * lvl) + cos(sp.x * 1.3 + t * 1.1) * 0.16;
    float d1 = sp.y - wave1;
    float spSheen = smoothstep(-0.02, 0.03, d1) * exp(-max(d1, 0.0) * 3.8) * 0.28;
    float spEdge = exp(-abs(d1) * 36.0) * (0.48 + 0.38 * lvl) + exp(-abs(d1) * 9.0) * 0.12;
    float spMask = smoothstep(0.98, 0.25, r);
    fluidLin += (cLiquid * spSheen + mix(cLiquid, cHighlight, 0.8) * spEdge) * spMask * wSpeak * 0.68;
  }

  if (wThink > 0.005) {
    float vr = length(uv);
    float ang = atan(uv.y, uv.x);
    float spiralCoord = ang + 3.6 * log(max(vr, 0.045)) - t * 1.85;
    float s1 = 0.5 + 0.5 * sin(spiralCoord * 2.0);
    float s2 = 0.5 + 0.5 * sin(spiralCoord * 2.0 + PI);

    float armBody = pow(s1, 2.8) * 0.45 + pow(s2, 3.2) * 0.34;
    float armCrest = pow(s1, 18.0) * 0.95 + pow(s2, 20.0) * 0.62;

    float twist = 2.9 / (vr + 0.4) - t * 1.3;
    vec2 sv = rot2(twist) * uv;
    float sCurve = exp(-abs(sv.y - sin(sv.x * 2.8) * 0.16) * 20.0) * 0.42;

    float radialFade = smoothstep(0.99, 0.16, vr) * smoothstep(0.015, 0.15, vr);
    float coreGlow = exp(-vr * 4.2) * (0.45 + 0.25 * sin(t * 2.4));

    vec3 vortexLin = mix(cShadow, cLiquid, 0.85) * armBody * smoothstep(1.0, 0.1, vr);
    vortexLin += mix(cLiquid, cHighlight, 0.85) * (armCrest + sCurve) * radialFade;
    vortexLin += cHighlight * coreGlow * 0.42;

    fluidLin = mix(fluidLin, cShadow * 0.45 + vortexLin, wThink * 0.9);
  }

  if (wListen > 0.005) {
    vec2 wp = rot2(uPointer.y * 0.06) * q;
    float edgeTaper = smoothstep(0.94, 0.16, abs(wp.x));
    edgeTaper = edgeTaper * edgeTaper * (3.0 - 2.0 * edgeTaper);

    float amp = (0.04 + 0.24 * lvl) * edgeTaper;
    float wy1 = sin(wp.x * 6.4 - t * 4.1) * amp
              + sin(wp.x * 12.8 + t * 5.8) * amp * 0.34
              + sin(wp.x * 3.1 - t * 2.0) * amp * 0.24;
    float wy2 = sin(wp.x * 5.1 + t * 3.3 + 1.1) * amp * 0.68
              - sin(wp.x * 10.2 - t * 4.8) * amp * 0.2;
    float wy3 = cos(wp.x * 3.9 - t * 2.5) * amp * 0.42;

    float d1 = abs(wp.y - wy1);
    float d2 = abs(wp.y - wy2);
    float d3 = abs(wp.y - wy3);

    float l1 = exp(-d1 * 56.0) * 1.15 + exp(-d1 * 12.0) * 0.28;
    float l2 = exp(-d2 * 40.0) * 0.52 + exp(-d2 * 10.0) * 0.16;
    float l3 = exp(-d3 * 30.0) * 0.26;
    float eqHalo = exp(-abs(wp.y) * 5.8) * edgeTaper * (0.14 + 0.2 * lvl);

    vec3 waveLin = mix(cLiquid, cHighlight, 0.85) * (l1 + l2 + l3) * edgeTaper
                 + cLiquid * eqHalo
                 + cHighlight * exp(-d1 * 88.0) * edgeTaper * (0.45 + 0.4 * lvl);

    fluidLin = mix(fluidLin, fluidLin * 0.52 + waveLin, wListen);
  }

  float innerGlass = smoothstep(0.72, 0.94, r) * (1.0 - smoothstep(0.94, 1.0, r));
  fluidLin *= mix(1.0, 0.68, innerGlass * 0.72);

  float rimSoft = pow(1.0 - nz, 3.6);
  float rimSharp = pow(1.0 - nz, 8.2);
  float keyRim = 0.42 + 0.58 * max(dot(normalize(vec2(-0.5, 0.78)), normalize(q + 1e-4)), 0.0);
  float bounceRim = 0.28 * max(dot(normalize(vec2(0.72, -0.52)), normalize(q + 1e-4)), 0.0);
  float rimWeight = keyRim + bounceRim;

  vec3 rimLin = mix(cLiquid, cHighlight, 0.72);
  fluidLin += rimLin * (rimSoft * 0.22 + rimSharp * 0.44) * rimWeight;

  vec2 specPos = q - vec2(-0.28, 0.42);
  float domeSpec = exp(-dot(specPos, specPos) * 7.2) * 0.085;
  fluidLin += mix(cLiquid, cHighlight, 0.65) * domeSpec;

  float edgeHairline = smoothstep(0.955, 0.99, r) * (1.0 - smoothstep(0.992, 1.005, r));
  fluidLin += cHighlight * edgeHairline * 0.22 * rimWeight;

  vec3 outLin = haloLin * (1.0 - sphereMask * 0.88) + fluidLin * sphereMask;
  vec3 mapped = linearToSrgb(acesToneMap(outLin * 1.18));

  float haloLum = max(haloLin.r, max(haloLin.g, haloLin.b));
  float alpha = clamp(sphereMask + sqrt(max(haloLum, 0.0)) * 0.88, 0.0, 1.0);

  float dither = (hash21(gl_FragCoord.xy + fract(t) * 19.0) - 0.5) / 255.0;
  gl_FragColor = vec4(clamp(mapped + dither, 0.0, 1.0), alpha);
}
`

let gl = null
let program = null
let buffer = null
let ctx2d = null
let rafId = null
let resizeObserver = null
let reducedMotionQuery = null
let prefersReducedMotion = false
let u = {}

let lastTimestamp = 0
let elapsed = 0
let curWeights = stateToWeights(props.state)
let curLevel = 0.35
let curPointer = [0, 0]
let targetPointer = [0, 0]
let curShadow = parseHexToRgb(props.colors[0])
let curLiquid = parseHexToRgb(props.colors[1])
let curHighlight = parseHexToRgb(props.colors[2])
let widthPx = 0
let heightPx = 0

function compile(context, type, src) {
  const shader = context.createShader(type)
  if (!shader) return null
  context.shaderSource(shader, src)
  context.compileShader(shader)
  if (!context.getShaderParameter(shader, context.COMPILE_STATUS)) {
    console.warn('[AiFluidBlob]', context.getShaderInfoLog(shader))
    context.deleteShader(shader)
    return null
  }
  return shader
}

function initWebGL(canvas) {
  const context = canvas.getContext('webgl', {
    alpha: true,
    antialias: true,
    premultipliedAlpha: false,
    powerPreference: 'high-performance',
  })
  if (!context) return false
  const vs = compile(context, context.VERTEX_SHADER, VERTEX_SHADER)
  const fs = compile(context, context.FRAGMENT_SHADER, FRAGMENT_SHADER)
  if (!vs || !fs) return false
  const prog = context.createProgram()
  if (!prog) return false
  context.attachShader(prog, vs)
  context.attachShader(prog, fs)
  context.linkProgram(prog)
  context.deleteShader(vs)
  context.deleteShader(fs)
  if (!context.getProgramParameter(prog, context.LINK_STATUS)) {
    console.warn('[AiFluidBlob]', context.getProgramInfoLog(prog))
    context.deleteProgram(prog)
    return false
  }
  const buf = context.createBuffer()
  context.bindBuffer(context.ARRAY_BUFFER, buf)
  context.bufferData(
    context.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    context.STATIC_DRAW,
  )
  const loc = context.getAttribLocation(prog, 'aPosition')
  context.enableVertexAttribArray(loc)
  context.vertexAttribPointer(loc, 2, context.FLOAT, false, 0, 0)

  gl = context
  program = prog
  buffer = buf
  u = {}
  for (const name of [
    'uResolution',
    'uTime',
    'uSize',
    'uGlow',
    'uLevel',
    'uState',
    'uPointer',
    'uShadow',
    'uLiquid',
    'uHighlight',
  ]) {
    u[name] = context.getUniformLocation(prog, name)
  }
  return true
}

function resizeCanvas() {
  if (!containerRef.value || !canvasRef.value) return
  const rect = containerRef.value.getBoundingClientRect()
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = Math.max(1, Math.round(rect.width * dpr))
  const h = Math.max(1, Math.round(rect.height * dpr))
  if (w !== widthPx || h !== heightPx) {
    widthPx = w
    heightPx = h
    canvasRef.value.width = w
    canvasRef.value.height = h
    if (gl) gl.viewport(0, 0, w, h)
  }
}

function stepState(dt, instant = false) {
  const targetW = stateToWeights(props.state)
  const tShadow = parseHexToRgb(props.colors[0])
  const tLiquid = parseHexToRgb(props.colors[1])
  const tHigh = parseHexToRgb(props.colors[2])
  const isListen = props.state === 'listening'
  const isSpeak = props.state === 'speaking'
  const targetLevel =
    typeof props.level === 'number'
      ? Math.max(0, Math.min(1, props.level))
      : isListen || isSpeak
        ? simulateVoiceLevel(elapsed, isSpeak)
        : 0.15

  const k = instant ? 1 : 1 - Math.exp(-dt * 7.5)
  const kC = instant ? 1 : 1 - Math.exp(-dt * 6.0)
  const kP = instant ? 1 : 1 - Math.exp(-dt * 8.0)

  for (let i = 0; i < 4; i++) curWeights[i] += (targetW[i] - curWeights[i]) * k
  for (let i = 0; i < 3; i++) {
    curShadow[i] += (tShadow[i] - curShadow[i]) * kC
    curLiquid[i] += (tLiquid[i] - curLiquid[i]) * kC
    curHighlight[i] += (tHigh[i] - curHighlight[i]) * kC
  }
  curLevel += (targetLevel - curLevel) * (instant ? 1 : 1 - Math.exp(-dt * 12.0))
  const pxT = props.interactive ? targetPointer[0] : 0
  const pyT = props.interactive ? targetPointer[1] : 0
  curPointer[0] += (pxT - curPointer[0]) * kP
  curPointer[1] += (pyT - curPointer[1]) * kP
}

function drawFrame() {
  if (gl && program) {
    gl.useProgram(program)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform2f(u.uResolution, widthPx, heightPx)
    gl.uniform1f(u.uTime, elapsed)
    gl.uniform1f(u.uSize, clampedSize.value)
    gl.uniform1f(u.uGlow, clampedGlow.value)
    gl.uniform1f(u.uLevel, curLevel)
    gl.uniform4f(u.uState, curWeights[0], curWeights[1], curWeights[2], curWeights[3])
    gl.uniform2f(u.uPointer, curPointer[0], curPointer[1])
    gl.uniform3f(u.uShadow, curShadow[0], curShadow[1], curShadow[2])
    gl.uniform3f(u.uLiquid, curLiquid[0], curLiquid[1], curLiquid[2])
    gl.uniform3f(u.uHighlight, curHighlight[0], curHighlight[1], curHighlight[2])
    gl.drawArrays(gl.TRIANGLES, 0, 6)
  } else if (ctx2d) {
    const cx = widthPx / 2
    const cy = heightPx / 2
    const r = (Math.min(widthPx, heightPx) / 2) * clampedSize.value
    ctx2d.clearRect(0, 0, widthPx, heightPx)
    const g = ctx2d.createRadialGradient(cx - r * 0.28, cy - r * 0.3, r * 0.08, cx, cy, r)
    g.addColorStop(0, props.colors[2])
    g.addColorStop(0.55, props.colors[1])
    g.addColorStop(1, props.colors[0])
    ctx2d.fillStyle = g
    ctx2d.beginPath()
    ctx2d.arc(cx, cy, r, 0, Math.PI * 2)
    ctx2d.fill()
  }
}

function tick(now) {
  const dt = lastTimestamp ? Math.min((now - lastTimestamp) / 1000, 0.05) : 0.016
  lastTimestamp = now
  const frozen = prefersReducedMotion || clampedSpeed.value === 0
  if (!frozen) elapsed += dt * clampedSpeed.value
  stepState(dt, frozen)
  drawFrame()
  rafId = frozen ? null : requestAnimationFrame(tick)
}

function ensureLoopOrDraw(instantSnap = false) {
  const frozen = prefersReducedMotion || clampedSpeed.value === 0
  if (frozen) {
    if (rafId !== null) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
    stepState(0.016, instantSnap)
    drawFrame()
    return
  }
  if (rafId === null) {
    lastTimestamp = 0
    rafId = requestAnimationFrame(tick)
  }
}

function handlePointerMove(e) {
  if (!props.interactive || !containerRef.value) return
  const rect = containerRef.value.getBoundingClientRect()
  if (!rect.width || !rect.height) return
  targetPointer[0] = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1))
  targetPointer[1] = Math.max(-1, Math.min(1, -(((e.clientY - rect.top) / rect.height) * 2 - 1)))
}

function handlePointerLeave() {
  targetPointer[0] = 0
  targetPointer[1] = 0
}

function handleContextLost(e) {
  e.preventDefault()
  if (rafId !== null) {
    cancelAnimationFrame(rafId)
    rafId = null
  }
}

function handleContextRestored() {
  if (canvasRef.value && initWebGL(canvasRef.value)) {
    widthPx = 0
    heightPx = 0
    resizeCanvas()
    ensureLoopOrDraw(true)
  }
}

function handleReducedMotion(e) {
  prefersReducedMotion = e.matches
  ensureLoopOrDraw(e.matches)
}

watch(
  () => [props.state, props.colors, props.size, props.glow, props.speed, props.level, props.interactive],
  () => ensureLoopOrDraw(prefersReducedMotion || clampedSpeed.value === 0),
  { deep: true },
)

onMounted(() => {
  if (!canvasRef.value || !containerRef.value) return
  if (typeof window !== 'undefined' && window.matchMedia) {
    reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    prefersReducedMotion = reducedMotionQuery.matches
    reducedMotionQuery.addEventListener('change', handleReducedMotion)
  }
  canvasRef.value.addEventListener('webglcontextlost', handleContextLost)
  canvasRef.value.addEventListener('webglcontextrestored', handleContextRestored)
  if (!initWebGL(canvasRef.value)) ctx2d = canvasRef.value.getContext('2d')
  resizeCanvas()
  resizeObserver = new ResizeObserver(() => {
    resizeCanvas()
    drawFrame()
  })
  resizeObserver.observe(containerRef.value)
  ensureLoopOrDraw(prefersReducedMotion || clampedSpeed.value === 0)
})

onBeforeUnmount(() => {
  if (rafId !== null) cancelAnimationFrame(rafId)
  resizeObserver?.disconnect()
  reducedMotionQuery?.removeEventListener('change', handleReducedMotion)
  canvasRef.value?.removeEventListener('webglcontextlost', handleContextLost)
  canvasRef.value?.removeEventListener('webglcontextrestored', handleContextRestored)
  if (gl) {
    if (buffer) gl.deleteBuffer(buffer)
    if (program) gl.deleteProgram(program)
    gl = null
  }
  ctx2d = null
})
</script>

<template>
  <div
    ref="containerRef"
    class="ai-fluid-blob"
    role="img"
    :aria-label="props.label || undefined"
    :aria-hidden="!props.label || undefined"
    @pointermove="handlePointerMove"
    @pointerleave="handlePointerLeave"
  >
    <canvas ref="canvasRef" class="ai-fluid-blob__canvas" />
  </div>
</template>

<style scoped>
.ai-fluid-blob {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  overflow: hidden;
  user-select: none;
  touch-action: none;
}

.ai-fluid-blob__canvas {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
