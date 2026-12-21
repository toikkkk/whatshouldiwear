"use client";
// Efek cuaca dengan depth of field: bidang fokus = outfit (z=0). Partikel makin jauh dari fokus
// makin besar & redup (lingkaran blur/bokeh), seperti lensa bukaan lebar.
import { useFrame } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { WeatherKind } from "@/lib/weather";

const rand = (a: number, b: number) => a + Math.random() * (b - a);

function softTexture(kind: "disc" | "streak") {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = kind === "disc" ? 64 : 256;
  const g = c.getContext("2d")!;
  if (kind === "disc") {
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(0.55, "rgba(255,255,255,0.85)");
    grd.addColorStop(0.8, "rgba(255,255,255,0.35)"); // tepi sedikit terang seperti bokeh lensa
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
  } else {
    const grd = g.createLinearGradient(0, 0, 64, 0);
    grd.addColorStop(0, "rgba(255,255,255,0)");
    grd.addColorStop(0.5, "rgba(255,255,255,1)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 256);
    // pudar di kedua ujung
    const fade = g.createLinearGradient(0, 0, 0, 256);
    fade.addColorStop(0, "rgba(0,0,0,1)");
    fade.addColorStop(0.3, "rgba(0,0,0,0)");
    fade.addColorStop(0.7, "rgba(0,0,0,0)");
    fade.addColorStop(1, "rgba(0,0,0,1)");
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = fade;
    g.fillRect(0, 0, 64, 256);
  }
  return new THREE.CanvasTexture(c);
}

type FieldProps = {
  count: number;
  shape: "disc" | "streak";
  color: string;
  box: [number, number, number, number, number, number];
  size: [number, number]; // ukuran saat tepat di bidang fokus (lebar, tinggi)
  blur: number; // seberapa cepat membesar per unit jarak dari fokus
  velocity: [number, number];
  brightness: number; // opacity lapisan
  reduced: boolean;
};

function Field({ count, shape, color, box, size, blur, velocity, brightness, reduced }: FieldProps) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const { geo, mat } = useMemo(
    () => ({
      geo: new THREE.PlaneGeometry(1, 1),
      // blending normal: kanvas transparan, jadi aditif akan tampil sebagai lingkaran gelap
      mat: new THREE.MeshBasicMaterial({ map: softTexture(shape), color, transparent: true, depthWrite: false }),
    }),
    [shape, color],
  );
  useEffect(() => {
    const tw = gsap.fromTo(mat, { opacity: 0 }, { opacity: brightness, duration: 1.2, ease: "power2.out" });
    return () => {
      tw.kill();
      geo.dispose();
      mat.map?.dispose();
      mat.dispose();
    };
  }, [geo, mat, brightness]);

  const seeds = useRef<number[][] | null>(null);
  const dummy = useRef(new THREE.Object3D());

  useFrame((_, dt) => {
    const mesh = ref.current;
    if (!mesh) return;
    const [x0, x1, y0, y1, z0, z1] = box;
    seeds.current ??= Array.from({ length: count }, () => [rand(x0, x1), rand(y0, y1), rand(z0, z1), rand(0.6, 1.4)]);
    const step = reduced ? 0 : Math.min(dt, 0.05);
    const m = dummy.current;
    for (let i = 0; i < count; i++) {
      const s = seeds.current[i];
      s[0] += velocity[0] * s[3] * step;
      s[1] += velocity[1] * s[3] * step;
      if (s[1] < y0) s[1] = y1;
      if (s[1] > y1) s[1] = y0;
      if (s[0] > x1) s[0] = x0;
      if (s[0] < x0) s[0] = x1;
      // lingkaran blur sebanding jarak ke bidang fokus
      const coc = Math.abs(s[2]) * blur;
      const w = size[0] + coc;
      const h = Math.max(size[1], w);
      m.position.set(s[0], s[1], s[2]);
      m.rotation.set(0, 0, shape === "streak" ? -0.12 : 0);
      m.scale.set(w, h, 1);
      m.updateMatrix();
      mesh.setMatrixAt(i, m.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geo, mat, count]} frustumCulled={false} />;
}

export default function WeatherFx({ kind, reduced }: { kind: WeatherKind; reduced: boolean }) {
  if (kind === "kemarau")
    return (
      <>
        {/* debu & pantulan cahaya matahari di belakang dan di depan lensa */}
        <Field count={36} shape="disc" color="#FFD89A" box={[-9, 9, -4, 5, -12, -3]} size={[0.25, 0.25]} blur={0.14} velocity={[0.05, 0.08]} brightness={0.35} reduced={reduced} />
        <Field count={5} shape="disc" color="#FFE6BF" box={[-6, 6, -3, 4, 4, 6]} size={[0.3, 0.3]} blur={0.16} velocity={[0.04, 0.05]} brightness={0.18} reduced={reduced} />
      </>
    );
  if (kind === "hujan")
    return (
      <>
        <Field count={300} shape="streak" color="#DDF1F8" box={[-10, 10, -5, 6, -10, -1.5]} size={[0.03, 0.55]} blur={0.012} velocity={[-1.2, -9]} brightness={0.55} reduced={reduced} />
        {/* tetes hujan dekat kamera: buram besar */}
        <Field count={14} shape="streak" color="#E8F7FC" box={[-6, 6, -4, 5, 3.5, 7]} size={[0.06, 1.2]} blur={0.05} velocity={[-1.5, -11]} brightness={0.25} reduced={reduced} />
        <Field count={8} shape="disc" color="#BFE3EE" box={[-7, 7, -3, 4, 4, 6]} size={[0.35, 0.35]} blur={0.16} velocity={[0, -0.15]} brightness={0.12} reduced={reduced} />
      </>
    );
  return (
    <>
      {/* kabut pegunungan: gumpalan besar sangat lembut, bergerak pelan */}
      <Field count={6} shape="disc" color="#EEF3E6" box={[-12, 12, -3, 3, -12, -6]} size={[2.2, 2.2]} blur={0.15} velocity={[0.25, 0]} brightness={0.1} reduced={reduced} />
      <Field count={22} shape="disc" color="#F4F7EC" box={[-9, 9, -4, 5, -10, -3]} size={[0.18, 0.18]} blur={0.12} velocity={[0.15, 0.04]} brightness={0.3} reduced={reduced} />
      <Field count={4} shape="disc" color="#F4F7EC" box={[-6, 6, -3, 4, 4, 6]} size={[0.3, 0.3]} blur={0.16} velocity={[0.1, 0.02]} brightness={0.14} reduced={reduced} />
    </>
  );
}
