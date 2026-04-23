import React from "react";
import { COLORS } from "../constants/colors.js";
import { ControlsTab } from "./ControlsTab.jsx";
import { AnalysisTab } from "./AnalysisTab.jsx";
import { LearnTab } from "./LearnTab.jsx";

export function Sidebar({
  tab,
  setTab,
  // ControlsTab props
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
  // AnalysisTab props
  hasCycle,
  cycleNodes,
  coffman,
  allocEdges,
  waitFor,
  onTerminateProcess,
}) {
  return (
    <div
      style={{
        width: 280,
        background: COLORS.panel,
        borderRight: `1px solid ${COLORS.border}`,
        display: "flex",
        flexDirection: "column",
        flexShrink: 0,
      }}
    >
      {/* Header */}
      <div style={{ padding: "16px 20px", borderBottom: `1px solid ${COLORS.border}` }}>
        <div style={{ fontSize: 18, fontWeight: 700, color: "#a78bfa" }}>
          🔒 DeadlockViz
        </div>
        <div style={{ fontSize: 11, color: COLORS.subtext, marginTop: 2 }}>
          Resource Allocation Graph
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", borderBottom: `1px solid ${COLORS.border}` }}>
        {["controls", "analysis", "learn"].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              flex: 1,
              padding: "8px 0",
              background: tab === t ? "#312e81" : "transparent",
              border: "none",
              color: tab === t ? "#a78bfa" : COLORS.subtext,
              fontSize: 11,
              cursor: "pointer",
              textTransform: "capitalize",
              fontWeight: tab === t ? 700 : 400,
            }}
          >
            {t === "controls" ? "🎛 Controls" : t === "analysis" ? "🔍 Analysis" : "📚 Learn"}
          </button>
        ))}
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: 14 }}>
        {tab === "controls" && (
          <ControlsTab
            selected={selected}
            edgeMode={edgeMode}
            edgeSrc={edgeSrc}
            log={log}
            processes={processes}
            resources={resources}
            edges={edges}
            onLoadScenario={onLoadScenario}
            onAddProcess={onAddProcess}
            onAddResource={onAddResource}
            onRequestMode={onRequestMode}
            onAllocMode={onAllocMode}
            onDeleteSelected={onDeleteSelected}
            onReleaseSelected={onReleaseSelected}
            onChangeInstances={onChangeInstances}
            onResetGraph={onResetGraph}
            onZoomIn={onZoomIn}
            onZoomOut={onZoomOut}
            onResetView={onResetView}
          />
        )}

        {tab === "analysis" && (
          <AnalysisTab
            hasCycle={hasCycle}
            cycleNodes={cycleNodes}
            coffman={coffman}
            allocEdges={allocEdges}
            edges={edges}
            processes={processes}
            waitFor={waitFor}
            onTerminateProcess={onTerminateProcess}
          />
        )}

        {tab === "learn" && <LearnTab />}
      </div>
    </div>
  );
}
