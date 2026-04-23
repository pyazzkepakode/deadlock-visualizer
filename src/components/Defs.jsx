import React from "react";
import { COLORS } from "../constants/colors.js";

export function Defs() {
  return (
    <defs>
      {["request", "alloc", "cycle"].map((t) => (
        <marker
          key={t}
          id={`arrow-${t}`}
          markerWidth="10"
          markerHeight="7"
          refX="9"
          refY="3.5"
          orient="auto"
        >
          <polygon
            points="0 0, 10 3.5, 0 7"
            fill={t === "cycle" ? COLORS.cycle : t === "request" ? COLORS.edge_request : COLORS.edge_alloc}
          />
        </marker>
      ))}
    </defs>
  );
}
