import Image from "next/image";

/** Logo W-gantungan. `light` = versi putih/krem untuk latar berwarna atau gelap. */
export default function Logo({ light = false, className = "h-10 w-10" }: { light?: boolean; className?: string }) {
  return <Image src={light ? "/logo-light.png" : "/logo.png"} alt="" width={128} height={128} unoptimized priority className={`shrink-0 object-contain ${className}`} />;
}
