"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { animate } from "animejs";
import { motion } from "motion/react";
import { Rotate3D } from "lucide-react";
import {
  LOAD_ITEMS,
  LOAD_TOTALS,
  TRAILER_START_X,
  TRAILER_WIDTH,
  type LoadCargo,
} from "./load-example";

const C = {
  frame: "#343a43",
  frameDark: "#23272d",
  wood: "#8d6544",
  woodDark: "#674a31",
  card: "#c9a77c",
  cardLight: "#d8bb93",
  kraft: "#b4875c",
  paper: "#d9c3a3",
  strap: "#3c3228",
  amber: "#d97a2e",
  glass: "#a7c9d9",
  light: "#ffcf8a",
  rubber: "#16181c",
  hub: "#8f939a",
  platform: "#e9e1d4",
  ring: "#d7c9b6",
};

const FLOOR_TOP = 1.02;
const TRUCK_SHIFT = -1.2;

type Vec3 = [number, number, number];

function Box({
  size,
  position,
  color,
  roughness = 0.75,
  metalness = 0.04,
  emissive,
  emissiveIntensity = 0,
  opacity = 1,
  castShadow = true,
  receiveShadow = true,
  rotation,
}: {
  size: Vec3;
  position: Vec3;
  color: string;
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  opacity?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
  rotation?: Vec3;
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow={castShadow} receiveShadow={receiveShadow}>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={color}
        roughness={roughness}
        metalness={metalness}
        emissive={emissive ?? "#000000"}
        emissiveIntensity={emissiveIntensity}
        transparent={opacity < 1}
        opacity={opacity}
      />
    </mesh>
  );
}

function Wheel({ x, z, radius = 0.5 }: { x: number; z: number; radius?: number }) {
  return (
    <group position={[x, radius, z]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius, 0.34, 28]} />
        <meshStandardMaterial color={C.rubber} roughness={0.95} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[radius * 0.46, radius * 0.46, 0.36, 20]} />
        <meshStandardMaterial color={C.hub} roughness={0.4} metalness={0.55} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius * 0.17, radius * 0.17, 0.38, 16]} />
        <meshStandardMaterial color={C.frameDark} roughness={0.5} />
      </mesh>
    </group>
  );
}

function Pallet({ length, width }: { length: number; width: number }) {
  return (
    <group>
      <Box
        size={[length - 0.02, 0.12, width - 0.02]}
        position={[0, 0.06, 0]}
        color={C.wood}
        roughness={0.9}
      />
      <Box
        size={[length - 0.08, 0.025, 0.02]}
        position={[0, 0.035, width / 2 - 0.005]}
        color={C.woodDark}
        castShadow={false}
      />
      <Box
        size={[length - 0.08, 0.025, 0.02]}
        position={[0, 0.085, width / 2 - 0.005]}
        color={C.woodDark}
        castShadow={false}
      />
      <Box
        size={[0.12, 0.05, 0.02]}
        position={[-length * 0.25, 0.06, width / 2 - 0.005]}
        color={C.frameDark}
        castShadow={false}
      />
      <Box
        size={[0.12, 0.05, 0.02]}
        position={[length * 0.25, 0.06, width / 2 - 0.005]}
        color={C.frameDark}
        castShadow={false}
      />
    </group>
  );
}

function CargoShape({ item }: { item: LoadCargo }) {
  const h = item.height;
  const w = item.width;
  const l = item.length;
  const base = 0.12;

  if (item.kind === "roll") {
    const radius = Math.min(w, h) * 0.44;
    return (
      <group>
        <Pallet length={l} width={w} />
        <mesh position={[0, base + h / 2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[radius, radius, h, 32]} />
          <meshStandardMaterial color={C.paper} roughness={0.9} />
        </mesh>
        <mesh position={[0, base + h + 0.005, 0]}>
          <cylinderGeometry args={[radius * 0.22, radius * 0.22, 0.02, 20]} />
          <meshStandardMaterial color={C.strap} roughness={0.8} />
        </mesh>
        <mesh position={[0, base + h * 0.62, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[radius + 0.004, 0.015, 8, 32]} />
          <meshStandardMaterial color={C.strap} roughness={0.7} />
        </mesh>
      </group>
    );
  }

  const color = item.kind === "pallet" ? C.card : item.kind === "bag" ? C.kraft : C.wood;

  return (
    <group>
      <Pallet length={l} width={w} />
      {item.kind !== "bag" && (
        <Box
          size={[l - 0.04, h, w - 0.04]}
          position={[0, base + h / 2, 0]}
          color={color}
          roughness={0.8}
        />
      )}

      {item.kind === "pallet" && (
        <>
          {[-0.25, 0.25].map((frac) => (
            <Box
              key={`pallet-strap-${frac}`}
              size={[0.04, h, 0.02]}
              position={[l * frac, base + h / 2, w / 2 - 0.018]}
              color={C.strap}
              castShadow={false}
            />
          ))}
        </>
      )}

      {item.kind === "crate" && (
        <>
          {[-0.28, 0, 0.28].map((frac) => (
            <Box
              key={`v-${frac}`}
              size={[0.035, h - 0.06, 0.02]}
              position={[l * frac, base + h / 2, w / 2 - 0.028]}
              color={C.woodDark}
              castShadow={false}
            />
          ))}
          <Box
            size={[l - 0.1, 0.035, 0.02]}
            position={[0, base + h * 0.28, w / 2 - 0.028]}
            color={C.woodDark}
            castShadow={false}
          />
          <Box
            size={[l - 0.1, 0.035, 0.02]}
            position={[0, base + h * 0.72, w / 2 - 0.028]}
            color={C.woodDark}
            castShadow={false}
          />
        </>
      )}

      {item.kind === "bag" && (
        <>
          <RoundedBox
            args={[l - 0.06, h, w - 0.06]}
            radius={0.08}
            smoothness={4}
            position={[0, base + h / 2, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial color={C.kraft} roughness={0.95} />
          </RoundedBox>
          <RoundedBox
            args={[l * 0.78, 0.14, w * 0.78]}
            radius={0.05}
            smoothness={4}
            position={[0, base + h + 0.07, 0]}
            castShadow
          >
            <meshStandardMaterial color={C.kraft} roughness={0.95} />
          </RoundedBox>
          {[-0.26, 0.26].map((frac) => (
            <Box
              key={`strap-${frac}`}
              size={[0.04, h + 0.12, 0.02]}
              position={[l * frac, base + h / 2, w / 2 - 0.028]}
              color={C.strap}
              castShadow={false}
            />
          ))}
        </>
      )}

      {item.fragile && (
        <Box
          size={[l * 0.94, 0.07, w + 0.012]}
          position={[0, base + h * 0.64, 0]}
          color={C.amber}
          roughness={0.7}
          castShadow={false}
        />
      )}

      {/* Etichetta bianca sul fronte del collo */}
      <Box
        size={[0.3, 0.19, 0.012]}
        position={[0, base + h * 0.52, w / 2 - 0.018]}
        color="#f3eee4"
        roughness={0.9}
        castShadow={false}
      />
      <Box
        size={[0.18, 0.015, 0.014]}
        position={[0, base + h * 0.52 + 0.035, w / 2 - 0.01]}
        color={C.strap}
        castShadow={false}
      />
      <Box
        size={[0.1, 0.015, 0.014]}
        position={[-0.04, base + h * 0.52 - 0.025, w / 2 - 0.01]}
        color={C.amber}
        castShadow={false}
      />
    </group>
  );
}

function Trailer() {
  return (
    <group>
      {/* Telaio */}
      <Box size={[7.6, 0.18, 0.1]} position={[0, 0.72, -0.86]} color={C.frameDark} />
      <Box size={[7.6, 0.18, 0.1]} position={[0, 0.72, 0.86]} color={C.frameDark} />
      <Box size={[7.5, 0.14, TRAILER_WIDTH]} position={[0, 0.95, 0]} color={C.wood} roughness={0.9} />

      {/* Sponde e montanti */}
      <Box size={[7.5, 0.12, 0.07]} position={[0, 1.12, -TRAILER_WIDTH / 2]} color={C.frame} />
      <Box size={[7.5, 0.12, 0.07]} position={[0, 1.12, TRAILER_WIDTH / 2]} color={C.frame} />
      <Box size={[7.5, 0.08, 0.07]} position={[0, 3.36, -TRAILER_WIDTH / 2]} color={C.frame} />
      <Box size={[7.5, 0.08, 0.07]} position={[0, 3.36, TRAILER_WIDTH / 2]} color={C.frame} />
      {[-3.7, -1.2, 1.3, 3.7].map((x) => (
        <group key={x}>
          <Box size={[0.055, 2.25, 0.055]} position={[x, 2.24, -TRAILER_WIDTH / 2]} color={C.frame} />
          <Box size={[0.055, 2.25, 0.055]} position={[x, 2.24, TRAILER_WIDTH / 2]} color={C.frame} />
        </group>
      ))}

      {/* Parete anteriore */}
      <Box size={[0.08, 2.28, TRAILER_WIDTH]} position={[-3.72, 2.25, 0]} color={C.frame} />

      {/* Ruote rimorchio: tre assi */}
      {[-2.3, -1.3, -0.3].map((x) => (
        <group key={x}>
          <Wheel x={x} z={-TRAILER_WIDTH / 2 + 0.08} />
          <Wheel x={x} z={TRAILER_WIDTH / 2 - 0.08} />
        </group>
      ))}
    </group>
  );
}

function Cab() {
  const cabGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-1.1, 0.8);
    shape.lineTo(1.1, 0.8);
    shape.lineTo(1.1, 2.25);
    shape.lineTo(0.55, 2.85);
    shape.lineTo(-1.1, 2.85);
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 2.2,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.04,
      bevelThickness: 0.04,
    });
    geometry.translate(0, 0, -1.1);
    return geometry;
  }, []);

  return (
    <group position={[5.0, 0, 0]}>
      <Box size={[2.35, 0.32, 2.3]} position={[0, 0.7, 0]} color={C.frameDark} />
      <mesh geometry={cabGeometry} castShadow receiveShadow>
        <meshStandardMaterial color="#33475b" roughness={0.46} metalness={0.2} />
      </mesh>
      <RoundedBox
        args={[1.55, 0.16, 1.9]}
        radius={0.06}
        smoothness={4}
        position={[-0.18, 2.93, 0]}
        castShadow
      >
        <meshStandardMaterial color="#2b3d4f" roughness={0.5} metalness={0.15} />
      </RoundedBox>
      <Box size={[0.04, 0.55, 1.82]} position={[1.16, 1.95, 0]} color={C.glass} roughness={0.16} metalness={0.4} />
      <Box size={[0.04, 0.5, 1.2]} position={[-1.15, 2.0, 0]} color={C.glass} roughness={0.2} metalness={0.35} />
      <Box size={[0.04, 0.45, 1.25]} position={[1.16, 1.38, 0]} color={C.frameDark} castShadow={false} />
      {[1.28, 1.38, 1.48].map((y) => (
        <Box key={`grille-${y}`} size={[0.02, 0.025, 1.08]} position={[1.18, y, 0]} color={C.hub} castShadow={false} />
      ))}
      <Box size={[0.9, 0.55, 0.04]} position={[0.05, 2.02, 1.15]} color={C.glass} roughness={0.16} metalness={0.4} />
      <Box size={[0.9, 0.55, 0.04]} position={[0.05, 2.02, -1.15]} color={C.glass} roughness={0.16} metalness={0.4} />
      <Box size={[0.22, 0.42, 2.3]} position={[1.16, 0.88, 0]} color={C.frame} />
      <Box size={[0.03, 0.07, 2.2]} position={[1.17, 1.0, 0]} color={C.hub} castShadow={false} />
      <Box size={[0.04, 0.16, 0.34]} position={[1.18, 1.12, 0.76]} color={C.light} emissive={C.light} emissiveIntensity={1.2} castShadow={false} />
      <Box size={[0.04, 0.16, 0.34]} position={[1.18, 1.12, -0.76]} color={C.light} emissive={C.light} emissiveIntensity={1.2} castShadow={false} />
      <Wheel x={0.25} z={-1.06} radius={0.5} />
      <Wheel x={0.25} z={1.06} radius={0.5} />
      <mesh position={[-0.55, 0.58, 1.14]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.26, 0.26, 1.1, 20]} />
        <meshStandardMaterial color="#b7bcc3" roughness={0.3} metalness={0.75} />
      </mesh>
      <mesh position={[-0.55, 0.58, -1.14]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.26, 0.26, 1.1, 20]} />
        <meshStandardMaterial color="#b7bcc3" roughness={0.3} metalness={0.75} />
      </mesh>
      <Box size={[0.04, 0.28, 0.04]} position={[0.78, 2.38, 1.33]} color={C.frameDark} castShadow={false} />
      <Box size={[0.04, 0.28, 0.04]} position={[0.78, 2.38, -1.33]} color={C.frameDark} castShadow={false} />
      <Box size={[0.16, 0.22, 0.04]} position={[0.78, 2.55, 1.42]} color={C.frame} castShadow={false} />
      <Box size={[0.16, 0.22, 0.04]} position={[0.78, 2.55, -1.42]} color={C.frame} castShadow={false} />
    </group>
  );
}

function Cargo() {
  const [reduce] = useState(() =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const [show, setShow] = useState(reduce);
  const refs = useRef<Array<THREE.Group | null>>([]);

  useEffect(() => {
    if (reduce) return;
    const timer = window.setTimeout(() => setShow(true), 350);
    return () => window.clearTimeout(timer);
  }, [reduce]);

  useEffect(() => {
    if (!show || reduce) return;
    const groups = refs.current.filter(Boolean) as THREE.Group[];
    groups.forEach((group, index) => {
      group.position.y = 2.4;
      group.scale.setScalar(0.94);
      animate(group.position, {
        y: [2.4, 0],
        duration: 900,
        delay: 60 + index * 85,
        ease: "outCubic",
      });
      animate(group.scale, {
        x: [0.94, 1],
        y: [0.94, 1],
        z: [0.94, 1],
        duration: 900,
        delay: 60 + index * 85,
        ease: "outCubic",
      });
    });
  }, [show, reduce]);

  if (!show) return null;

  return (
    <group>
      {LOAD_ITEMS.map((item, index) => (
        <group key={item.id} position={[item.x, FLOOR_TOP, 0]}>
          <group
            ref={(element) => {
              refs.current[index] = element;
            }}
            position={[0, reduce ? 0 : 2.4, 0]}
            scale={reduce ? 1 : 0.94}
          >
            <CargoShape item={item} />
          </group>
        </group>
      ))}
    </group>
  );
}

function Baricenter() {
  const x = TRAILER_START_X + LOAD_TOTALS.baricenter;
  return (
    <group>
      <Box size={[0.025, 0.012, TRAILER_WIDTH - 0.08]} position={[x, FLOOR_TOP + 0.012, 0]} color={C.amber} castShadow={false} />
      <Box size={[0.035, 0.34, 0.035]} position={[x, FLOOR_TOP + 0.18, TRAILER_WIDTH / 2 + 0.03]} color={C.amber} castShadow={false} />
    </group>
  );
}

function Truck() {
  return (
    <group position={[TRUCK_SHIFT, 0, 0]}>
      <Trailer />
      <Cargo />
      <Baricenter />
      <Cab />
    </group>
  );
}

function SoftShadow() {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const gradient = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
    gradient.addColorStop(0, "rgba(60,46,32,0.34)");
    gradient.addColorStop(0.55, "rgba(60,46,32,0.14)");
    gradient.addColorStop(1, "rgba(60,46,32,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);
    const canvasTexture = new THREE.CanvasTexture(canvas);
    canvasTexture.needsUpdate = true;
    return canvasTexture;
  }, []);

  if (!texture) return null;

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]} scale={[12, 7, 1]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
}

function Lights() {
  return (
    <>
      <ambientLight intensity={0.55} color="#fff5e8" />
      <hemisphereLight args={["#fff8ef", "#cdbca8", 0.55]} />
      <directionalLight
        position={[6, 10, 7]}
        intensity={1.6}
        color="#fff0d8"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-camera-near={0.5}
        shadow-camera-far={28}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-6, 5, -5]} intensity={0.7} color="#dfe9ff" />
      <pointLight position={[2, 4, 3]} intensity={0.35} color="#ffd7a3" />
    </>
  );
}

function Scene({ reduce }: { reduce: boolean }) {
  const [rotate, setRotate] = useState(!reduce);
  const resumeRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resumeRef.current) clearTimeout(resumeRef.current);
    };
  }, []);

  return (
    <>
      <Lights />
      <SoftShadow />
      <Truck />
      <OrbitControls
        makeDefault
        target={[0, 1.3, 0]}
        enablePan={false}
        enableZoom={false}
        enableDamping
        dampingFactor={0.08}
        minPolarAngle={0.85}
        maxPolarAngle={1.36}
        autoRotate={rotate}
        autoRotateSpeed={0.55}
        onStart={() => {
          setRotate(false);
          if (resumeRef.current) clearTimeout(resumeRef.current);
        }}
        onEnd={() => {
          if (reduce) return;
          resumeRef.current = setTimeout(() => setRotate(true), 2400);
        }}
      />
    </>
  );
}

export function Truck3D() {
  const [reduce] = useState(() =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const [compact, setCompact] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 640
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const onResize = () => setCompact(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const element = containerRef.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.05 }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={`Piano di carico 3D: ${String(LOAD_TOTALS.usedLength).replace(".", ",")} metri lineari occupati su 7,5, ${LOAD_TOTALS.totalWeight} kg, ${String(LOAD_TOTALS.totalVolume).replace(".", ",")} metri cubi, baricentro ${String(LOAD_TOTALS.baricenter).replace(".", ",")} metri. Trascina per ruotare.`}
      className="relative h-[320px] w-full cursor-grab overflow-hidden rounded-[10px] active:cursor-grabbing md:h-[360px]"
    >
      <Canvas
        key={compact ? "compact" : "wide"}
        frameloop={visible ? "always" : "demand"}
        shadows="percentage"
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        camera={
          compact
            ? { position: [10.8, 7.0, 13.6], fov: 40 }
            : { position: [8.4, 4.9, 10.7], fov: 34 }
        }
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
        }}
        style={{ background: "transparent" }}
      >
        <Scene reduce={reduce} />
      </Canvas>

      <motion.div
        initial={reduce ? false : { opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.1, duration: 0.4 }}
        className="pointer-events-none absolute bottom-2 right-2 flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10px]"
        style={{
          borderColor: "var(--surface-border)",
          background: "var(--surface)",
          color: "var(--text-label)",
        }}
      >
        <Rotate3D className="h-3 w-3" aria-hidden="true" />
        Trascina per ruotare
      </motion.div>
    </div>
  );
}
