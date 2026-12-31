import {
  BrickWall,
  Pencil,
  RectangleHorizontal,
  Circle,
  Triangle,
  Hexagon,
  Star,
  Orbit,
  Lightbulb,
  Gem,
  CircleDot,
  Move,
  Eraser,
  Hand,
  Radio,
} from "lucide-react";
import { distance, type Point, type Wall, type MapData } from "./world";

export const drawTools = {
  Wall: BrickWall,
  Sketch: Pencil,
  Room: RectangleHorizontal,
  Circle,
  Triangle,
  Hexagon,
  Star,
};
export const objects = {
  Beacon: Lightbulb,
  Vortex: Orbit,
  Crystal: Gem,
  Halo: CircleDot,
};
export const tools = {
  ...drawTools,
  ...objects,
  Move,
  Erase: Eraser,
  Pan: Hand,
  Ping: Radio,
};
export type Tool = keyof typeof tools;
export const colors = {
  Cyan: "#46eaff",
  Amber: "#ffad48",
  Rose: "#ff538f",
  Violet: "#b581ff",
  Mint: "#4bffb7",
};
export const lengthBetween = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.z - b.z);
export function outline(tool: Tool, path: Point[], end: Point): Point[] {
  const a = path[0],
    r = lengthBetween(a, end);
  if (tool === "Sketch") return [...path, end];
  if (!r) return [];
  if (tool === "Wall") return [a, end];
  if (tool === "Room")
    return a.x === end.x || a.z === end.z
      ? []
      : [a, { x: end.x, z: a.z }, end, { x: a.x, z: end.z }, a];
  const count =
    tool === "Triangle"
      ? 3
      : tool === "Hexagon"
        ? 6
        : tool === "Star"
          ? 10
          : 28;
  const angle = Math.atan2(end.z - a.z, end.x - a.x);
  const points = Array.from({ length: count }, (_, i) => {
    const t = angle + (2 * Math.PI * i) / count,
      d = tool === "Star" && i % 2 ? r * 0.48 : r;
    return { x: a.x + d * Math.cos(t), z: a.z + d * Math.sin(t) };
  });
  return [...points, points[0]];
}
export function segments(
  points: Point[],
  height: number,
  color: string,
  group: string,
): Wall[] {
  return points
    .slice(1)
    .flatMap((end, i) =>
      lengthBetween(points[i], end) > 0.001
        ? [{ start: points[i], end, height, color, group }]
        : [],
    );
}
export function target(map: MapData, q: Point, tolerance: number) {
  for (const key of ["decor", "lights", "gravityWells"] as const) {
    const item = map[key].find(
      (a) =>
        lengthBetween(a, q) <=
        Math.max(tolerance, "radius" in a ? a.radius : 0.55),
    );
    if (item) return { key, item };
  }
  let hit: Wall | undefined;
  for (const wall of map.walls) {
    const d = distance(q, wall);
    if (d <= tolerance) {
      hit = wall;
      tolerance = d;
    }
  }
  if (hit) return { key: "walls" as const, item: hit };
}
export type Target = ReturnType<typeof target>;
export function transform(
  map: MapData,
  hit: NonNullable<Target>,
  from: Point,
  to?: Point,
): MapData {
  const shift = (a: Point) => ({
    x: a.x + (to?.x ?? from.x) - from.x,
    z: a.z + (to?.z ?? from.z) - from.z,
  });
  if (hit.key === "walls") {
    const item = hit.item;
    return {
      ...map,
      walls: map.walls.flatMap((w) =>
        w === item || (item.group && w.group === item.group)
          ? to
            ? [{ ...w, start: shift(w.start), end: shift(w.end) }]
            : []
          : [w],
      ),
    };
  }
  return {
    ...map,
    [hit.key]: map[hit.key].flatMap((a) =>
      a === hit.item ? (to ? [{ ...a, ...shift(a) }] : []) : [a],
    ),
  };
}
