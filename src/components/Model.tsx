import { useEffect, useRef } from "react";
export function Model() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!.getContext("2d")!;
    c.setTransform(2, 0, 0, 2, 0, 0);
    const cyan = "#49eaff",
      gold = "#ffac54";
    let seed = 59;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    type P = [number, number];
    const p = (x: number, z: number, h = 0): P => [
      410 + (x - z) * 19,
      408 + (x + z) * 9.8 - h,
    ];
    function path(points: P[], stroke: string, width = 1, fill = "") {
      c.beginPath();
      points.forEach((a) => c.lineTo(...a));
      if (fill) {
        c.closePath();
        c.fillStyle = fill;
        c.fill();
      }
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke();
    }
    function glow([x, y]: P, r: number, col: string) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col);
      g.addColorStop(1, col.slice(0, 7) + "00");
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    function oval(
      [x, y]: P,
      r: number,
      k: number,
      color: string,
      angle = 0,
      width = 1,
    ) {
      c.beginPath();
      c.ellipse(x, y, r, r * k, angle, 0, Math.PI * 2);
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    }
    glow([400, 360], 350, "#007f9950");
    for (let i = 0; i < 800; i++) {
      c.fillStyle = rand() < 0.1 ? "#ffb96288" : "#63edff55";
      c.fillRect(rand() * 820, rand() * 700, rand() * 2, 1);
    }
    for (let i = -28; i <= 28; i++)
      for (const a of [1, -1])
        path(
          [
            [0, 408 + i * 19.6 - 212 * a],
            [820, 408 + i * 19.6 + 212 * a],
          ],
          "#2cb8cc18",
          0.8,
        );
    const diamond = (n: number, h: number) => [
      p(-n, -n, h),
      p(n, -n, h),
      p(n, n, h),
      p(-n, n, h),
      p(-n, -n, h),
    ];
    for (const h of [-30, -18, -8, 0])
      path(diamond(10, h), h === 0 ? cyan : "#157087", 1, "#061522");
    for (let i = -10; i <= 10; i++) {
      for (const t of [
        [p(-10, i), p(10, i)],
        [p(i, -10), p(i, 10)],
      ])
        path(t, i % 5 ? "#154050" : "#24768b", 0.8);
      for (let j = -10; j <= 10; j++) {
        const [x, y] = p(i, j);
        c.fillStyle = "#72faff99";
        c.fillRect(x - 1, y - 1, 2, 2);
      }
    }
    function box(x: number, z: number, w: number, d: number, h: number) {
      const a = x + w,
        b = z + d;
      const A = p(x, b, h),
        B = p(a, b, h),
        C = p(a, z, h),
        D = p(x, z, h);
      glow(p(a, b), 80, "#00eeff42");
      path([A, B, p(a, b), p(x, b)], "#39cbe5", 1, "#0c3345");
      path([B, C, p(a, z), p(a, b)], cyan, 1, "#061523");
      for (let i = 0; i < w; i += 0.18)
        path([p(x + i, b, h), p(x + i, b)], "#00dfff25", 0.65);
      for (let i = 5; i < h; i += 6)
        path([p(a, z, i), p(a, b, i), p(x, b, i)], "#34dfff20", 0.65);
      for (let i = 0; i < 90; i++) {
        const u = rand() * w,
          v = rand() * h;
        path([p(x + u, b, v), p(x + u, b, v + rand() * 6)], "#38eaff4d", 0.8);
      }
      c.shadowColor = cyan;
      c.shadowBlur = 12;
      path([A, B, C, D], cyan, 1.45, "#135269");
      path([B, p(a, b), p(a, z)], cyan, 1.4);
      path([p(x, b), p(a, b)], cyan, 1.3);
      c.shadowBlur = 0;
      for (let i = 0.5; i < w; i += 0.5)
        path([p(x + i, z, h), p(x + i, b, h)], "#7afaff66", 0.6);
    }
    box(-8, -7, 6, 1, 135);
    box(-3, -8, 1, 4, 206);
    box(1, -8, 2, 5, 108);
    box(-8, -3, 1, 5, 90);
    box(5, -7, 2, 4, 165);
    box(6, -3, 1, 3, 76);
    box(-6, 4, 5, 1, 74);
    box(-6, 5, 1, 3, 74);
    const center = p(0, 0, 96);
    glow(p(0, 0), 105, "#ff832e50");
    for (let i = 1; i <= 5; i++) oval(p(0, 0), i * 14, 0.51, "#ff9f42aa");
    path([center, p(0, 0)], gold, 1.4);
    glow(center, 125, "#ff751868");
    glow(center, 58, "#ff892ed9");
    c.shadowColor = "#ff811d";
    c.shadowBlur = 14;
    for (let i = 0; i < 11; i++)
      oval(center, 42, 0.13 + i * 0.087, "#ffb456aa", 0.38);
    for (let i = 0; i < 4; i++)
      oval(center, 57 + i * 6, 0.28, gold, -0.38 + i * 0.035, 1.2);
    for (let i = 0; i < 330; i++) {
      const a = rand() * 6.28,
        r = rand() ** 2 * 92;
      c.fillStyle = "#ffe3a6";
      c.fillRect(
        410 + Math.sin(a) * r,
        312 + Math.cos(a) * r,
        rand() * 2.6,
        1.6,
      );
    }
    c.shadowBlur = 0;
    box(5, 1, 3, 1, 62);
    box(5, 2, 1, 4, 62);
    box(0, 7, 4, 1, 34);
    for (const q of [p(-4, 2), p(4, -3), p(3, 6)]) {
      glow(q, 32, "#ff9119a0");
      oval(q, 9, 0.5, gold);
      path([q, [q[0], q[1] - 26]], gold, 2);
      glow([q[0], q[1] - 26], 8, "#fff4beff");
    }
    for (const [x, y] of [
      [104, 197],
      [705, 149],
      [653, 558],
      [196, 584],
    ]) {
      path(
        [
          [x - 6, y],
          [x + 6, y],
        ],
        cyan,
      );
      path(
        [
          [x, y - 6],
          [x, y + 6],
        ],
        cyan,
      );
    }
  }, []);
  return <canvas className="model" width="1640" height="1440" ref={ref} />;
}
