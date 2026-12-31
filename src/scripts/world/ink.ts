import { Color, Vector3, type MeshStandardMaterial } from 'three';

/** Shared by every material of one island. `color` 0 = covered in ink, 1 = restored. */
export interface InkUniforms {
  uColor: { value: number };
  uOrigin: { value: Vector3 };
}

export const inkUniforms = (): InkUniforms => ({ uColor: { value: 1 }, uOrigin: { value: new Vector3() } });

const INK = new Color(0.13, 0.12, 0.25).convertSRGBToLinear();
const GOLD = new Color('#FFB627');
const vec = (c: Color) => `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;

/** Teaches a standard material to be drowned in wet ink, with a ragged golden edge where the colour returns. */
export function drownable(material: MeshStandardMaterial, uniforms: InkUniforms) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vInkPos;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvInkPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
        varying vec3 vInkPos;
        uniform float uColor;
        uniform vec3 uOrigin;
        float inkHash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float inkNoise(vec3 x) {
          vec3 i = floor(x), f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(inkHash(i), inkHash(i + vec3(1,0,0)), f.x), mix(inkHash(i + vec3(0,1,0)), inkHash(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(inkHash(i + vec3(0,0,1)), inkHash(i + vec3(1,0,1)), f.x), mix(inkHash(i + vec3(0,1,1)), inkHash(i + vec3(1,1,1)), f.x), f.y), f.z);
        }`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        float inkDistance = distance(vInkPos, uOrigin) + (inkNoise(vInkPos * 1.9) - 0.5) * 1.6;
        float inkFront = uColor * 9.2 - 0.9;
        float ink = smoothstep(inkFront - 0.04, inkFront + 0.04, inkDistance);
        float inkEdge = (1.0 - ink) * smoothstep(inkFront - 0.4, inkFront, inkDistance);
        float inkLuma = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
        diffuseColor.rgb = mix(diffuseColor.rgb, ${vec(INK)} * (1.0 + inkLuma * 2.3), ink);
        diffuseColor.rgb = mix(diffuseColor.rgb, ${vec(GOLD)}, inkEdge);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.34, ink);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance = totalEmissiveRadiance * (1.0 - ink) + ${vec(GOLD)} * inkEdge * 0.55;`);
  };
  material.customProgramCacheKey = () => 'drownable';
}
