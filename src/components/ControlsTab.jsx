import React from "react";
import { COLORS } from "../constants/colors.js";
import { SCENARIOS } from "../constants/scenarios.js";
import { Section } from "./Section.jsx";
import { Btn } from "./Btn.jsx";

export function ControlsTab({
  selected,
  edgeMode,
  edgeSrc,
  log,
  processes,
  resources,
  edges,
  onLoadScenario,
  onAddProcess,
  onAddResource,
  onRequestMode,
  onAllocMode,
  onDeleteSelected,
  onReleaseSelected,
  onChangeInstances,
  onResetGraph,
  onZoomIn,
  onZoomOut,
  onResetView,
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {/* Scenarios */}
      <Section title="Scenarios">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
          {Object.entries(SCENARIOS).map(([k, s]) => (
            <Btn key={k} onClick={() => onLoadScenario(k)} color="#1e3a8a">
              {s.name}
            </Btn>
          ))}
        </div>
      </Section>

      {/* Graph Nodes */}
      <Section title="Add Nodes">
        <div style={{ display: "flex", gap: 6 }}>
          <Btn onClick={onAddProcess} color="#14532d">
            + Process
          </Btn>
          <Btn onClick={onAddResource} color="#581c87">
            + Resource
          </Btn>
        </div>
      </Section>

      {/* Edge Mode */}
      <Section title="Add Edges">
        <div style={{ display: "flex", gap: 6 }}>
          <Btn
            onClick={onRequestMode}
            color={edgeMode === "request" ? "#1d4ed8" : "#1e3a8a"}
          >
            {edgeMode === "request" ? "▶ Request" : "Request"}
          </Btn>
          <Btn
            onClick={onAllocMode}
            color={edgeMode === "alloc" ? "#6d28d9" : "#3b0764"}
          >
            {edgeMode === "alloc" ? "▶ Alloc" : "Allocate"}
          </Btn>
        </div>
        {edgeMode && (
          <div style={{ fontSize: 11, color: COLORS.cycle, marginTop: 4 }}>
            {edgeSrc
              ? `Source: ${edgeSrc.id} — now click target`
              : `Click ${edgeMode === "request" ? "a Process" : "a Resource"} first`}
          </div>
        )}
      </Section>

      {/* Selected */}
      {selected && (
        <Section title={`Selected: ${selected.id}`}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            <Btn onClick={onDeleteSelected} color="#7f1d1d">
              🗑 Delete
            </Btn>
            {selected.type === "process" && (
              <Btn onClick={onReleaseSelected} color="#78350f">
                Release All
              </Btn>
            )}
            {selected.type === "resource" && (
              <>
                <Btn onClick={() => onChangeInstances(selected.id, 1)} color="#1e3a5f">
                  +1 Instance
                </Btn>
                <Btn onClick={() => onChangeInstances(selected.id, -1)} color="#1e3a5f">
                  -1 Instance
                </Btn>
              </>
            )}
          </div>
          {selected.type === "resource" && (
            <div style={{ fontSize: 11, color: COLORS.subtext, marginTop: 4 }}>
              Instances: {resources.find((r) => r.id === selected.id)?.instances}
            </div>
          )}
        </Section>
      )}

      {/* Zoom/Reset */}
      <Section title="View">
        <div style={{ display: "flex", gap: 6 }}>
          <Btn onClick={onZoomIn}>🔍+</Btn>
          <Btn onClick={onZoomOut}>🔍-</Btn>
          <Btn onClick={onResetView}>⌂ Reset</Btn>
          <Btn onClick={onResetGraph} color="#7f1d1d">
            🗑 Clear
          </Btn>
        </div>
      </Section>

      {/* Log */}
      <Section title="Action Log">
        <div
          style={{
            maxHeight: 120,
            overflowY: "auto",
            fontSize: 10,
            color: COLORS.subtext,
            background: "#0f172a",
            borderRadius: 6,
            padding: 8,
          }}
        >
          {log.map((l, i) => (
            <div key={i} style={{ marginBottom: 2 }}>
              {l}
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
