import React from "react";
import { COLORS, PROCESS_RADIUS } from "../constants/colors.js";

export function ProcessNode({ proc, cycleNodes, onDrag, selected, onClick }) {
  const inCycle = cycleNodes.includes(proc.id);
  const color = inCycle ? COLORS.blocked : proc.status === "running" ? COLORS.running : proc.status === "waiting" ? COLORS.waiting : COLORS.blocked;

  return (
    <g
      transform={`translate(${proc.x},${proc.y})`}
      style={{ cursor: "grab" }}
      onMouseDown={(e) => { e.stopPropagation(); onDrag(e, proc.id, "process"); }}
      onClick={(e) => { e.stopPropagation(); onClick(proc.id, "process"); }}
    >
      {inCycle && <circle r={PROCESS_RADIUS + 8} fill="none" stroke={COLORS.cycle} strokeWidth={2} opacity={0.5} />}
      <circle
        r={PROCESS_RADIUS}
        fill={COLORS.nodeBg}
        stroke={selected ? "#fff" : color}
        strokeWidth={selected ? 3 : 2}
        filter={inCycle ? "url(#glow)" : "none"}
      />
      <text y={1} textAnchor="middle" dominantBaseline="middle" fill={color} fontSize={13} fontWeight="bold" fontFamily="monospace">
        {proc.id}
      </text>
      <text y={15} textAnchor="middle" dominantBaseline="middle" fill={COLORS.subtext} fontSize={9} fontFamily="sans-serif">
        {proc.status}
      </text>
    </g>
  );
}
