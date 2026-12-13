"use client";

import { useRef } from "react";
import { motion } from "framer-motion";
import { C } from "./kit";

export type Vec2 = [number, number];

// A centered 2D plane: data range [-r, r] on both axes, drawn in a `size` px square.
export function usePlane(size: number, r: number) {
  const pad = 16;
  const u = (size - 2 * pad) / (2 * r);
  const px = (v: number[]): Vec2 => [size / 2 + v[0] * u, size / 2 - v[1] * u];
  const fromPx = (x: number, y: number): Vec2 => [(x - size / 2) / u, (size / 2 - y) / u];
  return { size, r, u, px, fromPx };
}

export function Grid({ plane }: { plane: ReturnType<typeof usePlane> }) {
  const { size, r, px } = plane;
  const ticks = [];
  for (let t = -Math.floor(r); t <= Math.floor(r); t++) ticks.push(t);
  return (
    <g>
      {ticks.map((t) => {
        const [x] = px([t, 0]);
        const [, y] = px([0, t]);
        return (
          <g key={t}>
            <line x1={x} x2={x} y1={8} y2={size - 8} stroke={C.grid} strokeWidth={t === 0 ? 1.5 : 1} />
            <line y1={y} y2={y} x1={8} x2={size - 8} stroke={C.grid} strokeWidth={t === 0 ? 1.5 : 1} />
          </g>
        );
      })}
    </g>
  );
}

export function Vec({ plane, from = [0, 0], to, color, width = 2.6, opacity = 1, dashed, label, labelDx = 8, labelDy = -8, animate = true }: {
  plane: ReturnType<typeof usePlane>; from?: number[]; to: number[]; color: string; width?: number; opacity?: number; dashed?: boolean; label?: string; labelDx?: number; labelDy?: number; animate?: boolean;
}) {
  const [x1, y1] = plane.px(from), [x2, y2] = plane.px(to);
  const len = Math.hypot(x2 - x1, y2 - y1);
  const a = Math.atan2(y2 - y1, x2 - x1);
  const h = Math.min(11, len * 0.4);
  const bx = x2 - h * Math.cos(a), by = y2 - h * Math.sin(a);
  const head = `${x2},${y2} ${bx - (h / 2) * Math.sin(a)},${by + (h / 2) * Math.cos(a)} ${bx + (h / 2) * Math.sin(a)},${by - (h / 2) * Math.cos(a)}`;
  const t = animate ? { type: "spring" as const, stiffness: 140, damping: 20 } : { duration: 0 };
  return (
    <motion.g initial={false} animate={{ opacity }}>
      <motion.line initial={false} animate={{ x1, y1, x2: bx, y2: by }} transition={t} stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dashed ? "5 5" : undefined} />
      {len > 2 && <motion.polygon initial={false} animate={{ points: head }} transition={t} fill={color} />}
      {label && <motion.text initial={false} animate={{ x: x2 + labelDx, y: y2 + labelDy }} transition={t} fontSize="13" fill={color} fontFamily="ui-monospace, monospace">{label}</motion.text>}
    </motion.g>
  );
}

// Makes an <svg> report pointer positions in plane coordinates while dragging.
export function useDrag(plane: ReturnType<typeof usePlane>, onMove: (v: Vec2) => void) {
  const ref = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const toData = (e: React.PointerEvent) => {
    const svg = ref.current!;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM()!.inverse());
    const [x, y] = plane.fromPx(p.x, p.y);
    const r = plane.r - 0.15;
    return [Math.max(-r, Math.min(r, x)), Math.max(-r, Math.min(r, y))] as Vec2;
  };
  return {
    ref,
    handlers: {
      onPointerDown: (e: React.PointerEvent) => { dragging.current = true; (e.target as Element).setPointerCapture?.(e.pointerId); onMove(toData(e)); },
      onPointerMove: (e: React.PointerEvent) => { if (dragging.current) onMove(toData(e)); },
      onPointerUp: () => { dragging.current = false; },
      onPointerLeave: () => { dragging.current = false; },
    },
  };
}
