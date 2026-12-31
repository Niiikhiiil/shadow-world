import { useEffect, useRef, useState } from "react";
import { Plus, Minus, LocateFixed } from "lucide-react";
import { pose, pulses, useMap, edit, ping, type Point } from "../state/world";
import {
  drawTools,
  colors,
  outline,
  segments,
  target,
  transform,
  lengthBetween,
  type Target,
} from "../state/drawing";
import { Toolbox, type Settings } from "./Toolbox";
export function Architect() {
  const canvas = useRef<HTMLCanvasElement>(null),
    map = useMap();
  const [settings, set] = useState<Settings>({
    tool: "Wall",
    color: colors.Cyan,
    height: 5,
    snap: true,
  });
  const { tool, color, height, snap } = settings;
  const drawing = tool in drawTools;
  const hint =
    tool === "Move"
      ? "Drag an object"
      : tool === "Erase"
        ? "Tap to erase"
        : tool === "Pan"
          ? "Drag to pan"
          : tool === "Ping"
            ? "Tap to ping"
            : tool === "Sketch"
              ? "Draw freely"
              : tool === "Room"
                ? "Drag corners"
                : tool === "Wall"
                  ? "Drag a line"
                  : drawing
                    ? "Drag from center"
                    : "Tap to place";
  const view = useRef({ x: 0, z: 0, scale: 1 });
  const zoom = (n: number) =>
    (view.current.scale = Math.min(5, Math.max(0.25, view.current.scale * n)));
  useEffect(() => {
    const el = canvas.current!,
      c = el.getContext("2d")!,
      v = view.current;
    let path: Point[] = [],
      end: Point | undefined,
      hit: Target,
      pan = false,
      last = [0, 0],
      frame = 0,
      pointer: number | undefined;
    const scale = () =>
      (Math.min(el.clientWidth, el.clientHeight) / 29) * v.scale;
    function pos(e: PointerEvent) {
      const r = el.getBoundingClientRect();
      const round = (n: number) =>
        snap && tool !== "Sketch" ? Math.round(n * 2) / 2 : n;
      return {
        x: round((e.clientX - r.left - r.width / 2) / scale() + v.x),
        z: round((e.clientY - r.top - r.height / 2) / scale() + v.z),
      };
    }
    function reset() {
      path = [];
      end = hit = pointer = undefined;
      pan = false;
    }
    function cancel(e: KeyboardEvent) {
      if (e.key === "Escape") reset();
    }
    window.addEventListener("keydown", cancel);
    el.onwheel = (e) => {
      e.preventDefault();
      zoom(Math.exp(-e.deltaY * 0.001));
    };
    el.oncontextmenu = (e) => e.preventDefault();
    el.onpointerdown = (e) => {
      if (pointer !== undefined) return;
      pointer = e.pointerId;
      el.setPointerCapture(pointer);
      pan = e.button !== 0 || tool === "Pan" || e.shiftKey;
      last = [e.clientX, e.clientY];
      if (pan) return;
      const q = pos(e);
      if (drawing || tool === "Move") {
        path = [q];
        end = q;
      }
      if (tool === "Move" || tool === "Erase") {
        hit = target(map, q, Math.max(0.48, 9 / scale()));
        if (tool === "Erase" && hit) edit(transform(map, hit, q));
      }
      if (tool === "Vortex")
        edit({
          gravityWells: [
            ...map.gravityWells,
            { ...q, radius: 1.2, strength: 1, color },
          ],
        });
      if (tool === "Beacon")
        edit({ lights: [...map.lights, { ...q, color, intensity: 45 }] });
      if (tool === "Crystal" || tool === "Halo")
        edit({ decor: [...map.decor, { ...q, kind: tool, color }] });
      if (tool === "Ping") ping(q);
    };
    el.onpointermove = (e) => {
      if (pointer !== e.pointerId) return;
      if (pan) {
        v.x -= (e.clientX - last[0]) / scale();
        v.z -= (e.clientY - last[1]) / scale();
        last = [e.clientX, e.clientY];
      } else if (path.length) {
        end = pos(e);
        if (
          tool === "Sketch" &&
          lengthBetween(path[path.length - 1], end) > 0.65
        )
          path.push(end);
      }
    };
    el.onpointerup = (e) => {
      if (pointer !== e.pointerId) return;
      if (path.length) {
        const q = pos(e);
        if (tool === "Move" && hit && lengthBetween(path[0], q))
          edit(transform(map, hit, path[0], q));
        if (drawing) {
          const walls = segments(
            outline(tool, path, q),
            height,
            color,
            Math.random().toString(36),
          );
          if (walls.length) edit({ walls: [...map.walls, ...walls] });
        }
      }
      reset();
    };
    el.onpointercancel = reset;
    function draw(now: number) {
      const w = el.clientWidth,
        h = el.clientHeight,
        d = devicePixelRatio,
        s = scale(),
        cyan = "#4deaff",
        amber = "#ffad50";
      if (el.width !== Math.round(w * d) || el.height !== Math.round(h * d)) {
        el.width = Math.round(w * d);
        el.height = Math.round(h * d);
      }
      c.setTransform(d, 0, 0, d, 0, 0);
      c.clearRect(0, 0, w, h);
      c.translate(w / 2 - v.x * s, h / 2 - v.z * s);
      c.scale(s, s);
      function line(a: Point, b: Point, color: string, width = 1 / s) {
        c.beginPath();
        c.moveTo(a.x, a.z);
        c.lineTo(b.x, b.z);
        c.strokeStyle = color;
        c.lineWidth = width;
        c.stroke();
      }
      function circle(a: Point, r: number, color: string, fill = false) {
        c.beginPath();
        c.arc(a.x, a.z, r, 0, Math.PI * 2);
        c.lineWidth = 1.5 / s;
        c.fillStyle = c.strokeStyle = color;
        fill ? c.fill() : c.stroke();
      }
      const n = Math.ceil(Math.max(w, h) / s);
      for (let i = -n; i <= n; i++) {
        const x = Math.floor(v.x) + i,
          z = Math.floor(v.z) + i,
          col = (k: number) =>
            k === 0 ? "#33505c" : k % 5 ? "#151e29" : "#22313c";
        line({ x, z: v.z - n }, { x, z: v.z + n }, col(x));
        line({ z, x: v.x - n }, { z, x: v.x + n }, col(z));
      }

      const scene =
        hit && end && path.length ? transform(map, hit, path[0], end) : map;
      const preview =
        drawing && end && path.length
          ? segments(outline(tool, path, end), height, color, "preview")
          : [];
      c.lineCap = "round";
      for (const wall of [...scene.walls, ...preview]) {
        const { start: a, end: b } = wall;
        line(a, b, wall.color ?? cyan, Math.max(0.36, 3 / s));
        line(a, b, "#08121eaa", 0.18);
      }
      for (const a of scene.gravityWells) {
        const tint = a.color ?? "#bd8aff";
        circle(a, a.radius, tint);
        circle(a, 0.7, tint);
        circle(a, 0.35, tint, true);
      }
      for (const a of scene.lights) {
        circle(a, 0.45, a.color);
        circle(a, 0.2, a.color, true);
      }
      for (const a of scene.decor) {
        if (a.kind === "Halo") {
          circle(a, 0.85, a.color);
          circle(a, 0.65, a.color);
        } else {
          c.save();
          c.translate(a.x, a.z);
          c.rotate(Math.PI / 4);
          c.fillStyle = a.color;
          c.fillRect(-0.42, -0.42, 0.84, 0.84);
          c.restore();
        }
      }
      for (const a of pulses) {
        const t = (now - a.time) / 1500;
        if (t >= 0 && t < 1) {
          c.globalAlpha = 1 - t;
          circle(a, 12 * t, amber);
          c.globalAlpha = 1;
        }
      }
      c.translate(pose.x, pose.z);
      c.rotate(pose.rotation);
      c.beginPath();
      c.moveTo(0, 0);
      const half = pose.halfFov ?? 0.75;
      c.arc(0, 0, 5, -Math.PI / 2 - half, -Math.PI / 2 + half);
      c.closePath();
      c.fillStyle = "#54ffdb35";
      c.fill();
      circle({ x: 0, z: 0 }, 0.32, "#67ffcf", true);
      line({ x: 0, z: 0 }, { x: 0, z: -0.86 }, "#67ffcf", 0.12);
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", cancel);
    };
  }, [map, tool, color, height, snap, drawing]);
  return (
    <section className="blueprint">
      <canvas ref={canvas} className="w-full h-full cursor-crosshair" />
      <Toolbox
        settings={settings}
        change={(next) => set({ ...settings, ...next })}
      />
      <div className="zoom">
        {[Plus, Minus, LocateFixed].map((Icon, i) => (
          <button
            key={i}
            title={["Zoom in", "Zoom out", "Recenter"][i]}
            onClick={() =>
              i === 2
                ? Object.assign(view.current, { x: 0, z: 0, scale: 1 })
                : zoom(i ? 0.8 : 1.25)
            }
          >
            <Icon size={16} />
          </button>
        ))}
      </div>

      <small>
        {hint}
        {drawing && <span> / {height} m</span>}
      </small>
    </section>
  );
}
