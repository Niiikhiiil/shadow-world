import { useMemo, useEffect } from "react";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Wall } from "../state/world";

// Batch the segments so curved walls don't require a draw call per edge.
export function Structures({ walls }: { walls: Wall[] }) {
  const geometry = useMemo(() => {
    if (!walls.length) return null;
    const boxes: T.BoxGeometry[] = [],
      edges: T.EdgesGeometry[] = [];
    for (const { start: a, end: b, height, color } of walls) {
      const box = new T.BoxGeometry(
        Math.hypot(b.x - a.x, b.z - a.z),
        height,
        0.36,
      );
      box.rotateY(-Math.atan2(b.z - a.z, b.x - a.x));
      box.translate((a.x + b.x) / 2, height / 2, (a.z + b.z) / 2);
      const lines = new T.EdgesGeometry(box);
      const tint = new T.Color(color ?? "#42edff");
      const rgb = new Float32Array(lines.attributes.position.count * 3);
      for (let i = 0; i < rgb.length; i += 3) tint.toArray(rgb, i);
      lines.setAttribute("color", new T.BufferAttribute(rgb, 3));
      boxes.push(box);
      edges.push(lines);
    }
    return { body: mergeGeometries(boxes), outline: mergeGeometries(edges) };
  }, [walls]);
  useEffect(
    () => () => {
      geometry?.body.dispose();
      geometry?.outline.dispose();
    },
    [geometry],
  );
  if (!geometry) return null;
  return (
    <>
      <mesh castShadow receiveShadow>
        <primitive object={geometry.body} attach="geometry" />
        <meshStandardMaterial color="#113049" metalness={0.38} />
      </mesh>
      <lineSegments>
        <primitive object={geometry.outline} attach="geometry" />
        <lineBasicMaterial vertexColors toneMapped={false} />
      </lineSegments>
    </>
  );
}
