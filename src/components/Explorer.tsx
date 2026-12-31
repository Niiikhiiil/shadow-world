import { Structures } from "./Structures";
import { useEffect, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Edges,
  Grid,
  MeshReflectorMaterial,
  Sparkles,
} from "@react-three/drei";
import * as T from "three";
import { pose, move, distance, useMap, pulses } from "../state/world";
type Input = { x: number; y: number; pitch: number };
function Scene({ input }: { input: Input }) {
  const reported = useRef(0);
  const map = useMap(),
    keys = useRef(new Set<string>()),
    particles = useRef<T.Points>(null!),
    rings = useRef<T.Points>(null!);
  useEffect(() => {
    const k = keys.current,
      down = (e: KeyboardEvent) => k.add(e.code),
      up = (e: KeyboardEvent) => k.delete(e.code),
      reset = () => k.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", reset);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", reset);
    };
  }, []);
  useFrame(({ camera, clock, size }, dt) => {
    const key = (a: string) => +keys.current.has(a),
      d = Math.min(dt, 0.05),
      r = pose.rotation + (key("ArrowRight") - key("ArrowLeft")) * d * 2;
    const f = key("KeyW") - key("KeyS") - input.y,
      l = key("KeyD") - key("KeyA") + input.x,
      s = (d * 5) / Math.max(1, Math.hypot(f, l));
    let { x, z } = pose;
    const dx = (Math.sin(r) * f + Math.cos(r) * l) * s,
      dz = (-Math.cos(r) * f + Math.sin(r) * l) * s;
    const free = (a: number, b: number) =>
      map.walls.every(
        (w) =>
          distance({ x: a, z: b }, w) > 0.43 ||
          distance({ x: a, z: b }, w) > distance({ x, z }, w),
      );
    if (free(x + dx, z)) x += dx;
    if (free(x, z + dz)) z += dz;
    const halfFov = Math.atan(
      (Math.tan((35 * Math.PI) / 180) * size.width) / size.height,
    );
    if (
      reported.current !== halfFov ||
      x !== pose.x ||
      z !== pose.z ||
      r !== pose.rotation
    )
      move({ x, z, rotation: r, halfFov });
    reported.current = halfFov;
    camera.position.set(x, 1.7, z);
    camera.rotation.set(input.pitch, -r, 0, "YXZ");
    const attr = particles.current.geometry.attributes.position;
    let i = 0;
    for (const a of map.gravityWells)
      for (let j = 0; j < 650; j++) {
        const t = (j * 0.61803 + clock.elapsedTime * 0.21 * a.strength) % 1,
          b = j * 75 + t * 9,
          h = Math.sin(j * 823),
          rad = a.radius * (1 - t) * (j % 4 ? 1 : 4),
          w = rad * Math.sqrt(1 - h * h);
        attr.setXYZ(
          i++,
          a.x + w * Math.cos(b),
          1.8 + rad * h * 0.85,
          a.z + w * Math.sin(b),
        );
      }
    attr.needsUpdate = true;
    const g = rings.current.geometry,
      buf = g.attributes.position;
    i = 0;
    for (const q of pulses) {
      const t = (performance.now() - q.time) / 1500;
      if (t >= 1) continue;
      for (let j = 0; j < 320; j++) {
        const a = (j * Math.PI) / 160,
          R = 12 * t + 0.12 * Math.sin(j * 81);
        buf.setXYZ(
          i++,
          q.x + R * Math.cos(a),
          0.08 + Math.sin(t * Math.PI) * (1 + Math.cos(j * 8)) * 0.35,
          q.z + R * Math.sin(a),
        );
      }
    }
    g.setDrawRange(0, i);
    buf.needsUpdate = true;
  });
  return (
    <>
      <color attach="background" args={["#060b18"]} />
      <fog attach="fog" args={["#060b18", 9, 47]} />
      <ambientLight intensity={0.55} />
      <directionalLight
        position={[6, 12, 4]}
        intensity={1.8}
        color="#80dbff"
        castShadow
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-mapSize={[1024, 1024]}
      />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[500, 500]} />
        <MeshReflectorMaterial
          mirror={0.32}
          resolution={256}
          roughness={0.55}
          color="#284057"
          mixStrength={1.3}
        />
      </mesh>
      <Grid
        infiniteGrid
        position-y={0.012}
        cellColor="#17405a"
        sectionColor="#2386a0"
        cellSize={1}
        sectionSize={5}
        fadeDistance={48}
      />
      <Structures walls={map.walls} />
      {map.decor.map((a, i) => (
        <group key={i} position={[a.x, 1.55, a.z]}>
          {a.kind === "Crystal" ? (
            <mesh scale={[0.55, 1.32, 0.55]} rotation-y={0.65}>
              <octahedronGeometry />
              <meshStandardMaterial
                color={a.color}
                emissive={a.color}
                emissiveIntensity={0.32}
                flatShading
              />
              <Edges color={a.color} toneMapped={false} />
            </mesh>
          ) : (
            <>
              <mesh>
                <torusGeometry args={[1.45, 0.055, 10, 64]} />
                <meshBasicMaterial color={a.color} toneMapped={false} />
              </mesh>
              <mesh>
                <torusGeometry args={[1.26, 0.018, 6, 64]} />
                <meshBasicMaterial color={a.color} toneMapped={false} />
              </mesh>
            </>
          )}
          <Sparkles count={48} scale={2.9} color={a.color} size={4} />
        </group>
      ))}
      {map.lights.map((a, i) => (
        <group key={i} position={[a.x, 1.45, a.z]}>
          <pointLight color={a.color} intensity={a.intensity} distance={12} />
          <mesh>
            <octahedronGeometry args={[0.34]} />
            <meshBasicMaterial color={a.color} toneMapped={false} />
          </mesh>
          <Sparkles count={30} color={a.color} scale={1.6} />
        </group>
      ))}
      {map.gravityWells.map((a, i) => (
        <group key={i} position={[a.x, 1.8, a.z]}>
          <pointLight color={a.color ?? "#a335ff"} intensity={65} />
          <mesh>
            <icosahedronGeometry args={[a.radius * 0.65, 2]} />
            <meshBasicMaterial
              color={a.color ?? "#b571ff"}
              wireframe
              transparent
              opacity={0.36}
            />
          </mesh>
        </group>
      ))}
      <points ref={particles} frustumCulled={false}>
        <bufferGeometry key={map.gravityWells.length}>
          <bufferAttribute
            attach="attributes-position"
            args={[new Float32Array(map.gravityWells.length * 650 * 3), 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.048}
          color="#dcabff"
          blending={T.AdditiveBlending}
          transparent
          depthWrite={false}
        />
      </points>
      <points ref={rings} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[new Float32Array(16 * 320 * 3), 3]}
          />
        </bufferGeometry>
        <pointsMaterial size={0.09} color="#ffbb50" />
      </points>
      <Sparkles
        count={600}
        scale={[40, 10, 40]}
        color="#58efff"
        size={3}
        speed={0.4}
      />
    </>
  );
}
export function Explorer() {
  const input = useRef({ x: 0, y: 0, pitch: 0 }).current,
    last = useRef<number[]>([]);
  function stick(e: React.PointerEvent<HTMLDivElement>) {
    const b = e.currentTarget.getBoundingClientRect(),
      x = e.clientX - b.left - b.width / 2,
      y = e.clientY - b.top - b.height / 2,
      n = Math.max(32, Math.hypot(x, y));
    input.x = x / n;
    input.y = y / n;
    e.currentTarget.style.setProperty("--x", input.x * 30 + "px");
    e.currentTarget.style.setProperty("--y", input.y * 30 + "px");
  }
  return (
    <section>
      <div
        className="h-full cursor-grab"
        onPointerDown={(e) => {
          last.current = [e.clientX, e.clientY];
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!e.buttons || !last.current.length) return;
          const [x, y] = last.current;
          last.current = [e.clientX, e.clientY];
          input.pitch = T.MathUtils.clamp(
            input.pitch - (e.clientY - y) * 0.005,
            -1.45,
            1.45,
          );
          move({ ...pose, rotation: pose.rotation + (e.clientX - x) * 0.005 });
        }}
      >
        <Canvas
          shadows
          dpr={[1, 1.5]}
          camera={{ fov: 70, near: 0.05, far: 120 }}
        >
          <Scene input={input} />
        </Canvas>
      </div>
      <label>02 / EXPLORER</label>
      <span className="absolute top-1/2 left-1/2 pointer-events-none">+</span>
      <small>WASD move / Drag to look</small>
      <div
        className="stick"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          stick(e);
        }}
        onPointerMove={(e) => {
          if (e.buttons) stick(e);
        }}
        onLostPointerCapture={(e) => {
          input.x = input.y = 0;
          e.currentTarget.removeAttribute("style");
        }}
      />
    </section>
  );
}
