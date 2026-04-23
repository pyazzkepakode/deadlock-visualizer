import React from "react";
import { COLORS, RESOURCE_W, RESOURCE_H } from "../constants/colors.js";

export function ResourceNode({ res, cycleNodes, allocEdges, onDrag, selected, onClick }) {
  const inCycle = cycleNodes.some((c) => allocEdges.some((e) => e.from === res.id && e.to === c));
  const allocated = allocEdges.filter((e) => e.from === res.id).length;
  const hw = RESOURCE_W / 2, hh = RESOURCE_H / 2;

  // Draw instance dots
  const dots = [];
  for (let i = 0; i < res.instances; i++) {
    const col = i % 4, row = Math.floor(i / 4);
    dots.push({ x: -hw + 14 + col * 14, y: -6 + row * 12, used: i < allocated });
  }

  return (
    <g
      transform={`translate(${res.x},${res.y})`}
      style={{ cursor: "grab" }}
      onMouseDown={(e) => { e.stopPropagation(); onDrag(e, res.id, "resource"); }}
      onClick={(e) => { e.stopPropagation(); onClick(res.id, "resource"); }}
    >
      {inCycle && <rect x={-hw - 6} y={-hh - 6} width={RESOURCE_W + 12} height={RESOURCE_H + 12} rx={6} fill="none" stroke={COLORS.cycle} strokeWidth={2} opacity={0.5} />}
      <rect
        x={-hw} y={-hh} width={RESOURCE_W} height={RESOURCE_H} rx={4}
        fill={COLORS.nodeBg}
        stroke={selected ? "#fff" : inCycle ? COLORS.cycle : COLORS.border}
        strokeWidth={selected ? 3 : 2}
        filter={inCycle ? "url(#glow)" : "none"}
      />
      <text y={-hh + 12} textAnchor="middle" fill="#a78bfa" fontSize={11} fontWeight="bold" fontFamily="monospace">
        {res.id}
      </text>
      {dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y + 6} r={4} fill={d.used ? "#a78bfa" : "#475569"} />
      ))}
      <text y={hh - 5} textAnchor="middle" fill={COLORS.subtext} fontSize={8} fontFamily="sans-serif">
        {allocated}/{res.instances} used
      </text>
    </g>
  );
}
