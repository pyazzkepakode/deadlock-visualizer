import React from "react";
import { COLORS } from "../constants/colors.js";
import { Defs } from "./Defs.jsx";
import { Edge } from "./Edge.jsx";
import { ProcessNode } from "./ProcessNode.jsx";
import { ResourceNode } from "./ResourceNode.jsx";

export function Canvas({
  svgRef,
  zoom,
  pan,
  processes,
  resources,
  edges,
  cycleNodes,
  allocEdges,
  selected,
  hasCycle,
  edgeMode,
  edgeSrc,
  handleSvgMouseDown,
  handleMouseMove,
  handleMouseUp,
  handleWheel,
  handleNodeMouseDown,
  handleNodeClick,
}) {
  return (
    <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>
      {/* Toolbar */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 10,
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "8px 14px",
          background: "rgba(15,23,42,0.9)",
          backdropFilter: "blur(6px)",
          borderBottom: `1px solid ${COLORS.border}`,
        }}
      >
        <span style={{ fontSize: 12, color: COLORS.subtext }}>
          {processes.length} processes · {resources.length} resources · {edges.length}{" "}
          edges
        </span>
        <span
          style={{
            marginLeft: "auto",
            fontSize: 12,
            fontWeight: 700,
            color: hasCycle ? COLORS.blocked : COLORS.running,
          }}
        >
          {hasCycle
            ? `⚠ DEADLOCK: ${cycleNodes.join(", ")}`
            : "✓ System Safe"}
        </span>
        {edgeMode && (
          <span
            style={{
              fontSize: 12,
              color: COLORS.cycle,
              padding: "3px 10px",
              background: "#451a03",
              borderRadius: 4,
            }}
          >
            Edge Mode: {edgeMode} —{" "}
            {edgeSrc
              ? `from ${edgeSrc.id}, click target`
              : "click source node"}
          </span>
        )}
      </div>

      <svg
        ref={svgRef}
        width="100%"
        height="100%"
        style={{ cursor: edgeMode ? "crosshair" : "grab", paddingTop: 44 }}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onMouseDown={handleSvgMouseDown}
        onWheel={handleWheel}
      >
        <Defs />
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <rect data-bg="true" x="-9999" y="-9999" width="19998" height="19998" fill="transparent" />
        <g transform={`translate(${pan.x},${pan.y + 44}) scale(${zoom})`}>
          {/* Grid */}
          <defs>
            <pattern
              id="grid"
              width="40"
              height="40"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="#1e293b"
                strokeWidth="0.5"
              />
            </pattern>
          </defs>
          <rect x="-2000" y="-2000" width="4000" height="4000" fill="url(#grid)" />

          {/* Edges */}
          {edges.map((e) => (
            <Edge
              key={e.id}
              edge={e}
              processes={processes}
              resources={resources}
              cycleNodes={cycleNodes}
              selected={selected?.id === e.id}
            />
          ))}

          {/* Nodes */}
          {resources.map((r) => (
            <ResourceNode
              key={r.id}
              res={r}
              cycleNodes={cycleNodes}
              allocEdges={allocEdges}
              onDrag={handleNodeMouseDown}
              selected={selected?.id === r.id}
              onClick={handleNodeClick}
            />
          ))}
          {processes.map((p) => (
            <ProcessNode
              key={p.id}
              proc={p}
              cycleNodes={cycleNodes}
              onDrag={handleNodeMouseDown}
              selected={selected?.id === p.id}
              onClick={handleNodeClick}
            />
          ))}
        </g>
      </svg>

      {/* Empty state */}
      {processes.length === 0 && resources.length === 0 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
          }}
        >
          <div style={{ fontSize: 48 }}>🔒</div>
          <div style={{ fontSize: 16, color: COLORS.subtext, marginTop: 12 }}>
            Load a scenario or add nodes to begin
          </div>
        </div>
      )}
    </div>
  );
}
