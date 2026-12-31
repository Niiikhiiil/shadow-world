import { useSyncExternalStore } from "react";
export type Point = { x: number; z: number };
export type Wall = {
  start: Point;
  end: Point;
  height: number;
  color?: string;
  group?: string;
};
export type Spatial = {
  decor: (Point & { kind: "Crystal" | "Halo"; color: string })[];
  walls: Wall[];
  gravityWells: (Point & {
    strength: number;
    radius: number;
    color?: string;
  })[];
  lights: (Point & { color: string; intensity: number })[];
  explorerPosition: Point & { rotation: number };
};
export type MapData = Omit<Spatial, "explorerPosition">;
const point = (x: number, z: number) => ({ x, z });
const wall = (x: number, z: number, a: number, b: number, height = 5) => ({
  start: point(x, z),
  end: point(a, b),
  height,
});
export const sample: MapData = {
  decor: [],
  walls: [
    wall(-7, 5, -7, -5),
    wall(-7, -5, -3, -5),
    wall(3, -8, 8, -8, 7),
    wall(8, -8, 8, 4, 7),
    wall(3, 2, 6, 2, 3),
    wall(-4, 1, -2, 1, 3),
    wall(-4, 1, -4, 4, 3),
  ],
  gravityWells: [{ x: 0, z: -3, radius: 1.2, strength: 1 }],
  lights: [
    { x: 2, z: 1, color: "#ff922e", intensity: 42 },
    { x: -5, z: -3, color: "#00eaff", intensity: 60 },
  ],
};
let map = sample;
export let pose: Spatial["explorerPosition"] & { halfFov?: number } = {
  x: 0,
  z: 8,
  rotation: 0,
};
export const pulses: (Point & { time: number })[] = [];
type Stamp = [number, string];
type State = { map: MapData; m: Stamp; pose: typeof pose; p: Stamp };
export type Packet =
  | { kind: "hello" }
  | { kind: "ping"; value: Point }
  | { kind: "state"; value: Partial<State> };
export interface Transport {
  send(packet: Packet): void;
  subscribe(receive: (packet: Packet) => void): () => void;
}
const id = Math.random().toString(36);
let counter = 0,
  m: Stamp = [0, ""],
  p: Stamp = [0, ""];
const next = (): Stamp => [++counter, id];
const newer = (a: Stamp, b: Stamp) =>
  a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]);
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((f) => f());
export function useMap() {
  return useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => {
        listeners.delete(f);
      };
    },
    () => map,
  );
}
const transports = new Set<Transport>();
function send(packet: Packet) {
  transports.forEach((t) => t.send(packet));
}
function ring(value: Point) {
  pulses.push({ ...value, time: performance.now() });
  if (pulses.length > 16) pulses.shift();
}
export function connect(t: Transport) {
  transports.add(t);
  const off = t.subscribe((packet) => {
    if (packet.kind === "hello")
      return t.send({ kind: "state", value: { map, m, pose, p } });
    if (packet.kind === "ping") return ring(packet.value);
    const v = packet.value;
    counter = Math.max(counter, v.m?.[0] ?? 0, v.p?.[0] ?? 0);
    if (v.m && v.map && newer(v.m, m)) {
      m = v.m;
      past.length = future.length = 0;
      map = v.map;
      notify();
    }
    if (v.p && v.pose && newer(v.p, p)) {
      p = v.p;
      pose = v.pose;
    }
  });
  t.send({ kind: "hello" });
  return () => {
    off();
    transports.delete(t);
  };
}
const channel = new BroadcastChannel("shadow-world-sync");
connect({
  send: (v) => channel.postMessage(v),
  subscribe: (f) => {
    channel.onmessage = (e) => f(e.data);
    return () => channel.close();
  },
});

const past: MapData[] = [],
  future: MapData[] = [];
export const canUndo = () => past.length > 0;
export const canRedo = () => future.length > 0;
export function undo() {
  if (past.length) {
    future.push(map);
    publish(past.pop()!);
  }
}
export function redo() {
  if (future.length) {
    past.push(map);
    publish(future.pop()!);
  }
}
export function edit(changes: Partial<MapData>) {
  past.push(map);
  if (past.length > 50) past.shift();
  future.length = 0;
  publish(changes);
}
function publish(changes: Partial<MapData>) {
  map = { ...map, ...changes };
  m = next();
  notify();
  send({ kind: "state", value: { map, m } });
}
export function move(value: typeof pose) {
  pose = value;
  p = next();
  send({ kind: "state", value: { pose, p } });
}
export function ping(value: Point) {
  ring(value);
  send({ kind: "ping", value });
}
export function distance(q: Point, { start: a, end: b }: Wall) {
  const x = b.x - a.x,
    z = b.z - a.z,
    t = Math.max(
      0,
      Math.min(1, ((q.x - a.x) * x + (q.z - a.z) * z) / (x * x + z * z || 1)),
    );
  return Math.hypot(q.x - a.x - t * x, q.z - a.z - t * z);
}

export function connectPeer(peer: WebSocket | RTCDataChannel) {
  if (peer.readyState !== 1 && peer.readyState !== "open")
    throw Error("Connect after the channel opens");
  return connect({
    send(packet) {
      if (peer.readyState === 1 || peer.readyState === "open")
        peer.send(JSON.stringify(packet));
    },
    subscribe(receive) {
      const read = (event: Event) =>
        receive(JSON.parse((event as MessageEvent<string>).data));
      peer.addEventListener("message", read);
      return () => peer.removeEventListener("message", read);
    },
  });
}
