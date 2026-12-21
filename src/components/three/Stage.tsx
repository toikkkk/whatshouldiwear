"use client";
// Outfit = foto produk asli (latar transparan) di atas bidang yang ditimbulkan depth map,
// jadi detail kain tetap foto, tapi bentuknya berparalaks saat dimiringkan.
import { Environment, Lightformer, PerformanceMonitor, PresentationControls, useTexture } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import gsap from "gsap";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { SAMPLE_IDS, samplePhoto, type StagePhoto } from "@/lib/stage-photo";
import { THEMES, type WeatherKind } from "@/lib/weather";
import Scenery from "./Scenery";
import WeatherFx from "./WeatherFx";

const FLOOR = -2.2;
const PHOTO_H = 4.6; // tinggi foto bila siluet memenuhi bingkai asli


const setupPhoto = (t: THREE.Texture | THREE.Texture[]) => {
  const [map] = Array.isArray(t) ? t : [t];
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
};

function PhotoOutfit({ photo, onReady }: { photo: StagePhoto; onReady: () => void }) {
  const [map, depth] = useTexture([photo.map, photo.depth], setupPhoto);
  // dipanggil setelah tekstur siap (Suspense selesai) → intro tidak mulai sebelum foto ada
  useEffect(() => onReady(), [onReady]);
  const { aspect, height } = photo;
  const h = PHOTO_H * height;
  const w = h * aspect;
  return (
    <mesh position={[0, FLOOR + h / 2, 0]}>
      <planeGeometry args={[w, h, 120, 260]} />
      <meshStandardMaterial
        map={map}
        emissiveMap={map}
        emissive="#ffffff"
        emissiveIntensity={0.9}
        color="#2a2a2a"
        roughness={0.5}
        displacementMap={depth}
        displacementScale={0.5}
        transparent
        alphaTest={0.04}
        side={THREE.DoubleSide}
        toneMapped={false}
      />
    </mesh>
  );
}

function FloorShadow({ color }: { color: string }) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, "rgba(255,255,255,0.75)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh position={[0, FLOOR + 0.01, 0.1]} rotation-x={-Math.PI / 2} scale={[1.7, 0.55, 1]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={tex} color={color} transparent depthWrite={false} opacity={0.7} />
    </mesh>
  );
}

// Ganti outfit: kartu foto berbalik ke sisi tipis → tukar foto → berbalik masuk.
function Swap({ photo, reduced }: { photo: StagePhoto; reduced: boolean }) {
  const id = photo.id;
  const outer = useRef<THREE.Group>(null);
  const idle = useRef<THREE.Group>(null);
  const [shown, setShown] = useState(photo);
  const prev = useRef(id);
  const latest = useRef(photo);
  // dideklarasikan sebelum efek tukar foto → selalu terisi foto terbaru saat kartu berbalik
  useEffect(() => {
    latest.current = photo;
  }, [photo]);
  const t = useRef(0);

  // intro sekali saja, saat foto pertama selesai dimuat; sebelum itu grup disembunyikan (scale 0)
  const introDone = useRef(false);
  const onReady = useCallback(() => {
    if (introDone.current) return;
    introDone.current = true;
    const g = outer.current!;
    if (reduced) {
      g.scale.setScalar(1);
      return;
    }
    gsap.fromTo(g.scale, { x: 0.86, y: 0.86, z: 0.86 }, { x: 1, y: 1, z: 1, duration: 1.3, ease: "expo.out", delay: 0.25 });
    gsap.fromTo(g.rotation, { y: -Math.PI / 2 }, { y: 0, duration: 1.3, ease: "expo.out", delay: 0.25 });
  }, [reduced]);

  useEffect(() => {
    if (prev.current === id) return;
    prev.current = id;
    const g = outer.current!;
    const k = reduced ? 0 : 1;
    const tl = gsap
      .timeline()
      .to(g.rotation, { y: Math.PI / 2, duration: 0.3 * k, ease: "power2.in" }, 0)
      .to(g.scale, { x: 0.9, y: 0.9, z: 0.9, duration: 0.3 * k, ease: "power2.in" }, 0)
      .add(() => setShown(latest.current))
      .set(g.rotation, { y: -Math.PI / 2 })
      .to(g.rotation, { y: 0, duration: 0.9 * k, ease: "expo.out" })
      .to(g.scale, { x: 1, y: 1, z: 1, duration: 0.9 * k, ease: "elastic.out(1,0.65)" }, "<");
    return () => {
      tl.kill();
    };
  }, [id, reduced]);

  useFrame((_, dt) => {
    if (!idle.current || reduced) return;
    t.current += Math.min(dt, 0.05);
    idle.current.rotation.y = Math.sin(t.current * 0.5) * 0.22;
    idle.current.position.y = Math.sin(t.current * 0.9) * 0.04;
  });

  return (
    <group ref={outer} scale={0.0001}>
      <group ref={idle}>
        <Suspense fallback={null}>
          <PhotoOutfit photo={shown} onReady={onReady} />
        </Suspense>
      </group>
    </group>
  );
}

/** opaque: latar bokeh digambar di WebGL dan kanvas tidak transparan (desktop, kanvas memenuhi hero). */
export default function Stage({ photo, weather, reduced, active, opaque }: { photo: StagePhoto; weather: WeatherKind; reduced: boolean; active: boolean; opaque: boolean }) {
  // foto outfit lain dimuat belakangan supaya decode gambar tidak mengganggu animasi pembuka
  // desktop: kanvas memenuhi hero → DPR 1 (foto 1400px tetap tajam); HP: kanvas kecil → boleh lebih tajam
  const base = opaque ? 1 : 1.5;
  const [dpr, setDpr] = useState(base);
  useEffect(() => {
    const t = setTimeout(() => SAMPLE_IDS.forEach((p) => {
      const s = samplePhoto(p);
      useTexture.preload([s.map, s.depth]);
    }), 2500);
    return () => clearTimeout(t);
  }, []);
  const theme = THEMES[weather];
  return (
    <Canvas
      // GPU terintegrasi (mis. Intel UHD) berat menggambar kanvas transparan 2× → resolusi dibatasi,
      // dan render berhenti saat hero tertutup lembar konten
      dpr={dpr}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 0.2, opaque ? 11.2 : 9.4], fov: 32 }}
      // three.js selalu meminta konteks ber-alpha → buat konteks sendiri agar kanvas desktop benar-benar opak
      // (browser tidak perlu memadukan kanvas dengan lapisan di bawahnya setiap frame)
      gl={(defaults) =>
        new THREE.WebGLRenderer({
          ...defaults,
          antialias: false,
          alpha: !opaque,
          context: opaque ? (defaults.canvas as HTMLCanvasElement).getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" }) ?? undefined : undefined,
        })
      }
      aria-label="Foto outfit yang disarankan. Geser untuk memiringkan."
      role="img"
    >
      {/* fps turun → resolusi diturunkan otomatis, naik lagi bila lega */}
      <PerformanceMonitor onDecline={() => setDpr(base * 0.75)} onIncline={() => setDpr(base)} flipflops={3} onFallback={() => setDpr(base * 0.75)} />
      {/* warna dasar selama foto latar dimuat (kanvas opak tidak boleh tampil hitam) */}
      {opaque && <color attach="background" args={[theme.bg]} />}
      {opaque && (
        <Suspense fallback={null}>
          <Scenery weather={weather} reduced={reduced} />
        </Suspense>
      )}
      <ambientLight intensity={0.4} />
      <directionalLight position={[3, 5, 5]} intensity={1.2} color="#fff6ea" />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2} position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[10, 6, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[-6, 1, 2]} rotation-y={Math.PI / 2} scale={[8, 3, 1]} />
      </Environment>
      {/* key: tiap musim punya set partikel sendiri, jangan dipakai ulang antar musim */}
      <WeatherFx key={weather} kind={weather} reduced={reduced} />
      <group position={[0, 0.12, 0]}>
        <PresentationControls snap speed={1.4} polar={[-0.12, 0.15]} azimuth={[-0.5, 0.5]}>
          <Swap photo={photo} reduced={reduced} />
        </PresentationControls>
        <FloorShadow color={theme.deep} />
      </group>
    </Canvas>
  );
}
