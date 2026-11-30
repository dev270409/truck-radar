"use client";

import dynamic from "next/dynamic";
import { Truck } from "lucide-react";

const Truck3D = dynamic(() => import("./Truck3D").then((module) => module.Truck3D), {
  ssr: false,
  loading: () => (
    <div
      className="grid h-[320px] w-full place-items-center rounded-[10px] md:h-[360px]"
      style={{ background: "var(--surface-soft)" }}
      aria-hidden="true"
    >
      <div className="flex flex-col items-center gap-2 text-center">
        <Truck className="h-6 w-6" style={{ color: "var(--text-label)" }} />
        <p className="text-[11px]" style={{ color: "var(--text-label)" }}>
          Preparo il piano di carico 3D
        </p>
      </div>
    </div>
  ),
});

export function TruckCargoVisual() {
  return <Truck3D />;
}
