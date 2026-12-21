"use client";
// Latar bokeh + tint tema digambar DI DALAM WebGL (desktop) dalam SATU lapis layar penuh:
// shader mencampur 2 foto (crossfade antar musim) + tint, dengan parallax lewat geser UV.
// Kanvas jadi opak → browser tidak memadukan kanvas transparan besar di atas foto DOM tiap frame.
import { useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { THEMES, WEATHER_ORDER, type WeatherKind } from "@/lib/weather";

const Z = -14;
const IMG_ASPECT = 1920 / 1084;
const BG_URLS = WEATHER_ORDER.map((w) => `/bg/${w}.webp`);

const vertexShader = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }";
// tint sama dengan TINT_HERO di Backdrop.tsx: pekat kiri/kanan, terbuka di tengah, gelap di bawah
const fragmentShader = `
  uniform sampler2D uA; uniform sampler2D uB; uniform float uMix;
  uniform vec2 uScale; uniform vec2 uOffset; uniform vec3 uBg; uniform vec3 uDeep;
  varying vec2 vUv;
  void main(){
    vec2 uv = (vUv - 0.5) * uScale + 0.5 + uOffset;
    vec3 photo = mix(texture2D(uA, uv).rgb, texture2D(uB, uv).rgb, uMix);
    float d = abs(vUv.x - 0.5) * 2.0;
    float a = mix(0.22, 1.0, smoothstep(0.0, 1.0, d * 1.15));
    float b = (1.0 - smoothstep(0.0, 0.28, vUv.y)) * 0.75;
    vec3 c = mix(photo, uBg, a);
    c = mix(c, uDeep, b);
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }`;

export default function Scenery({ weather, reduced }: { weather: WeatherKind; reduced: boolean }) {
  const textures = useTexture(BG_URLS, (t) => {
    (Array.isArray(t) ? t : [t]).forEach((x) => (x.colorSpace = THREE.SRGBColorSpace));
  });
  const camera = useThree((s) => s.camera);
  const viewport = useThree((s) => s.viewport);
  const size = useThree((s) => s.size);
  const pointer = useRef({ x: 0, y: 0 });
  const shown = useRef(WEATHER_ORDER.indexOf(weather));

  // nilai awal uniform; setelah itu hanya diubah lewat ref material (di efek & useFrame)
  const uniforms = useMemo(
    () => ({
      uA: { value: null as THREE.Texture | null },
      uB: { value: null as THREE.Texture | null },
      uMix: { value: 1 },
      uScale: { value: new THREE.Vector2(1, 1) },
      uOffset: { value: new THREE.Vector2() },
      uBg: { value: new THREE.Color(THEMES.kemarau.bg) },
      uDeep: { value: new THREE.Color(THEMES.kemarau.deep) },
    }),
    [],
  );
  const mat = useRef<THREE.ShaderMaterial>(null);

  // ganti musim: foto lama → uA, foto baru → uB, uMix dianimasikan 0 → 1 di useFrame
  useEffect(() => {
    const next = WEATHER_ORDER.indexOf(weather);
    if (!mat.current) return;
    const u = mat.current.uniforms;
    u.uA.value = u.uB.value ? (u.uMix.value > 0.5 ? u.uB.value : u.uA.value) : textures[next];
    u.uB.value = textures[next];
    u.uMix.value = next === shown.current && u.uA.value === u.uB.value ? 1 : 0;
    shown.current = next;
  }, [weather, textures]);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.current.x = e.clientX / window.innerWidth - 0.5;
      pointer.current.y = e.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, []);

  const vp = viewport.getCurrentViewport(camera, new THREE.Vector3(0, 0, Z), size);
  const target = useMemo(() => ({ bg: new THREE.Color(), deep: new THREE.Color(), offset: new THREE.Vector2() }), []);

  useFrame((_, dt) => {
    if (!mat.current) return;
    const u = mat.current.uniforms;
    const k = reduced ? 1 : 1 - Math.exp(-dt * 3);
    // "cover": skala UV supaya foto memenuhi layar tanpa gepeng, sisakan 6% untuk parallax
    const a = vp.width / vp.height;
    u.uScale.value.set(a > IMG_ASPECT ? 0.94 : (0.94 * a) / IMG_ASPECT, a > IMG_ASPECT ? (0.94 * IMG_ASPECT) / a : 0.94);
    u.uMix.value += (1 - u.uMix.value) * k;
    target.bg.set(THEMES[weather].bg);
    target.deep.set(THEMES[weather].deep);
    u.uBg.value.lerp(target.bg, k);
    u.uDeep.value.lerp(target.deep, k);
    if (!reduced) {
      // latar (jauh) bergeser searah kursor di UV = tampak berlawanan arah → kedalaman terasa
      target.offset.set(pointer.current.x * 0.025, -pointer.current.y * 0.02);
      u.uOffset.value.lerp(target.offset, k);
    }
  });

  return (
    <mesh position={[0, camera.position.y, Z]} renderOrder={-10}>
      <planeGeometry args={[vp.width * 1.02, vp.height * 1.02]} />
      <shaderMaterial ref={mat} vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={uniforms} depthWrite={false} />
    </mesh>
  );
}
