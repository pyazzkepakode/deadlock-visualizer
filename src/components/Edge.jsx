import React from "react";
import { COLORS, PROCESS_RADIUS, RESOURCE_W, RESOURCE_H } from "../constants/colors.js";

export function Edge({ edge, processes, resources, cycleNodes, selected }) {
  const fromNode =
    edge.type === "request"
      ? processes.find((p) => p.id === edge.from)
      : resources.find((r) => r.id === edge.from);
  const toNode =
    edge.type === "request"
      ? resources.find((r) => r.id === edge.to)
      : processes.find((p) => p.id === edge.to);

  if (!fromNode || !toNode) return null;

  const inCycle =
    edge.type === "alloc"
      ? cycleNodes.includes(edge.to)
      : cycleNodes.includes(edge.from);

  const color = inCycle ? COLORS.cycle : edge.type === "request" ? COLORS.edge_request : COLORS.edge_alloc;
  const markerType = inCycle ? "cycle" : edge.type;

  // Compute edge endpoints accounting for node shapes
  let x1 = fromNode.x, y1 = fromNode.y, x2 = toNode.x, y2 = toNode.y;
  const dx = x2 - x1, dy = y2 - y1;
  const dist = Math.sqrt(dx * dx + dy * dy) || 1;
  const nx = dx / dist, ny = dy / dist;

  // From: process circle or resource rect
  if (edge.type === "request") {
    x1 += nx * PROCESS_RADIUS;
    y1 += ny * PROCESS_RADIUS;
    // To: resource rect edge
    const hw = RESOURCE_W / 2, hh = RESOURCE_H / 2;
    const tx = -nx, ty = -ny;
    const sx = tx !== 0 ? hw / Math.abs(tx) : Infinity;
    const sy = ty !== 0 ? hh / Math.abs(ty) : Infinity;
    const s = Math.min(sx, sy);
    x2 -= nx * s;
    y2 -= ny * s;
  } else {
    // From: resource rect
    const hw = RESOURCE_W / 2, hh = RESOURCE_H / 2;
    const sx = nx !== 0 ? hw / Math.abs(nx) : Infinity;
    const sy = ny !== 0 ? hh / Math.abs(ny) : Infinity;
    const s = Math.min(sx, sy);
    x1 += nx * s;
    y1 += ny * s;
    // To: process circle
    x2 -= nx * PROCESS_RADIUS;
    y2 -= ny * PROCESS_RADIUS;
  }

  return (
    <g>
      <line
        x1={x1} y1={y1} x2={x2} y2={y2}
        stroke={color}
        strokeWidth={inCycle ? 3 : selected ? 2.5 : 1.8}
        strokeDasharray={edge.type === "request" ? "6 3" : "none"}
        markerEnd={`url(#arrow-${markerType})`}
        opacity={0.9}
        filter={inCycle ? "url(#glow)" : "none"}
      />
    </g>
  );
}
