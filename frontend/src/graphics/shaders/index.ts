export interface ShaderDefinition {
  name: string;
  uniforms: Record<string, { value: number | number[] }>;
  vertexShader: string;
  fragmentShader: string;
}

const PASS_THROUGH_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

function createEffectShader(name: string, body: string, extraUniforms: Record<string, { value: number | number[] }> = {}): ShaderDefinition {
  return {
    name,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.3 },
      uResolution: { value: [1280, 720] },
      ...extraUniforms,
    },
    vertexShader: PASS_THROUGH_VERTEX,
    fragmentShader: /* glsl */ `
      precision mediump float;
      varying vec2 vUv;
      uniform float uTime;
      uniform float uIntensity;
      uniform vec2 uResolution;
      ${body}
    `,
  };
}

export const GeometricDistortShader = createEffectShader(
  'GeometricDistortShader',
  `void main() {
    vec2 cell = floor(vUv * 24.0) / 24.0;
    float shift = sin(cell.x * 12.0 + uTime) * uIntensity * 0.02;
    vec3 col = mix(vec3(0.72, 0.85, 0.94), vec3(0.85, 0.80, 0.96), vUv.y + shift);
    gl_FragColor = vec4(col, 0.14 * uIntensity);
  }`,
);

export const ColorGradeCompositeShader = createEffectShader(
  'ColorGradeCompositeShader',
  `void main() {
    vec3 powder = vec3(0.722, 0.847, 0.941);
    vec3 lavender = vec3(0.847, 0.800, 0.957);
    vec3 peach = vec3(1.0, 0.773, 0.659);
    vec3 col = mix(powder, lavender, vUv.x);
    col = mix(col, peach, smoothstep(0.5, 1.0, 1.0 - vUv.y) * 0.45);
    gl_FragColor = vec4(col, 0.12 * uIntensity);
  }`,
);

export const LiquidMarbleShader = createEffectShader(
  'LiquidMarbleShader',
  `void main() {
    vec2 p = vUv * 4.0;
    float v = sin(p.x + sin(p.y + uTime * 0.4) * 1.5);
    vec3 col = mix(vec3(0.92, 0.96, 0.99), vec3(0.85, 0.80, 0.96), v * 0.5 + 0.5);
    gl_FragColor = vec4(col, 0.16 * uIntensity);
  }`,
);

export const TwirlShader = createEffectShader(
  'TwirlShader',
  `void main() {
    vec2 c = vUv - 0.5;
    float r = length(c);
    float a = atan(c.y, c.x) + (1.0 - smoothstep(0.0, 0.5, r)) * uIntensity * 0.6;
    float ring = sin(a * 3.0 + uTime * 0.5) * 0.5 + 0.5;
    gl_FragColor = vec4(mix(vec3(0.72, 0.85, 0.94), vec3(1.0, 0.77, 0.66), ring), 0.1 * uIntensity);
  }`,
);

export const WaveWarpShader = createEffectShader(
  'WaveWarpShader',
  `void main() {
    float wave = sin(vUv.x * 10.0 + uTime * 1.2) * 0.03 * uIntensity;
    float band = smoothstep(0.42, 0.58, vUv.y + wave);
    gl_FragColor = vec4(mix(vec3(0.72, 0.85, 0.94), vec3(0.85, 0.80, 0.96), band), 0.12 * uIntensity);
  }`,
);

export const FluidChromaShader = createEffectShader(
  'FluidChromaShader',
  `void main() {
    vec2 c = vUv - 0.5;
    float d = length(c);
    vec3 col = vec3(0.72 + d * 0.25, 0.84 - d * 0.08, 0.95);
    gl_FragColor = vec4(col, 0.12 * uIntensity);
  }`,
);

export const PixelMeltShader = createEffectShader(
  'PixelMeltShader',
  `void main() {
    float drip = fract(sin(floor(vUv.x * 40.0) * 91.7) * 43758.5453);
    float m = smoothstep(0.0, 1.0, vUv.y + sin(uTime + drip * 6.28) * 0.04 * uIntensity);
    gl_FragColor = vec4(mix(vec3(0.72, 0.85, 0.94), vec3(1.0), m), 0.08 * uIntensity);
  }`,
);

export const CrystalPrismShader = createEffectShader(
  'CrystalPrismShader',
  `void main() {
    vec2 p = abs(fract(vUv * 6.0) - 0.5);
    float facet = smoothstep(0.35, 0.5, max(p.x, p.y));
    vec3 col = mix(vec3(0.85, 0.80, 0.96), vec3(0.72, 0.85, 0.94), facet);
    gl_FragColor = vec4(col, 0.1 * uIntensity);
  }`,
);

export const CinematicArtifactShader = createEffectShader(
  'CinematicArtifactShader',
  `void main() {
    float grain = fract(sin(dot(vUv + uTime * 0.01, vec2(12.9898, 78.233))) * 43758.5453);
    gl_FragColor = vec4(vec3(grain), 0.025 * uIntensity);
  }`,
);

export const LensSimulationShader = createEffectShader(
  'LensSimulationShader',
  `void main() {
    float dist = length(vUv - 0.5);
    float glow = 1.0 - smoothstep(0.1, 0.7, dist);
    gl_FragColor = vec4(vec3(0.72, 0.85, 0.94), glow * 0.12 * uIntensity);
  }`,
);

export const LiquidGlassShader = createEffectShader(
  'LiquidGlassShader',
  `void main() {
    float flute = sin(vUv.x * 55.0 + uTime * 0.25) * 0.5 + 0.5;
    vec3 tint = mix(vec3(0.95, 0.97, 1.0), vec3(0.85, 0.80, 0.96), flute * 0.35);
    gl_FragColor = vec4(tint, 0.14 * uIntensity);
  }`,
);

export const RadialBlurShader = createEffectShader(
  'RadialBlurShader',
  `void main() {
    float dist = length(vUv - 0.5);
    float alpha = smoothstep(0.2, 0.75, dist) * 0.09 * uIntensity;
    gl_FragColor = vec4(vec3(0.72, 0.85, 0.94), alpha);
  }`,
);

export const CustomVignetteShader = createEffectShader(
  'CustomVignetteShader',
  `void main() {
    float dist = length(vUv - 0.5);
    float vig = smoothstep(0.35, 0.85, dist);
    gl_FragColor = vec4(vec3(0.09, 0.137, 0.231), vig * 0.14 * uIntensity);
  }`,
);

export const SHADER_LIBRARY: ShaderDefinition[] = [
  GeometricDistortShader,
  ColorGradeCompositeShader,
  LiquidMarbleShader,
  TwirlShader,
  WaveWarpShader,
  FluidChromaShader,
  PixelMeltShader,
  CrystalPrismShader,
  CinematicArtifactShader,
  LensSimulationShader,
  LiquidGlassShader,
  RadialBlurShader,
  CustomVignetteShader,
];
