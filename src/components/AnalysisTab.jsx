import React from "react";
import { COLORS } from "../constants/colors.js";
import { Section } from "./Section.jsx";
import { Btn } from "./Btn.jsx";

export function AnalysisTab({
  hasCycle,
  cycleNodes,
  coffman,
  allocEdges,
  edges,
  processes,
  waitFor,
  onTerminateProcess,
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {/* Deadlock Status */}
      <Section title="Deadlock Status">
        <div
          className={hasCycle ? "glow-text-red" : "glow-text-green"}
          style={{
            padding: "10px 14px",
            borderRadius: 8,
            background: hasCycle ? "#450a0a" : "#052e16",
            border: `1px solid ${hasCycle ? "#ef4444" : "#22c55e"}`,
            fontSize: 13,
            fontWeight: 700,
            color: hasCycle ? "#ef4444" : "#22c55e",
            whiteSpace: "pre-line"
          }}
        >
          {hasCycle
            ? `⚠ Deadlock Detected\nProcesses: ${cycleNodes.join(", ")}`
            : "✓ No Deadlock"}
        </div>
        {hasCycle && (
          <div style={{ marginTop: 8 }}>
            <div style={{ fontSize: 11, color: COLORS.subtext, marginBottom: 6 }}>
              Recovery Options:
            </div>
            {cycleNodes.map((pid) => (
              <Btn
                key={pid}
                onClick={() => onTerminateProcess(pid)}
                color="#7f1d1d"
              >
                ✕ Terminate {pid}
              </Btn>
            ))}
          </div>
        )}
      </Section>

      {/* Coffman Conditions */}
      <Section title="Coffman Conditions">
        {[
          ["Mutual Exclusion", coffman.mutualExclusion, "Resources held exclusively"],
          [
            "Hold & Wait",
            coffman.holdAndWait,
            "Process holds resource while waiting",
          ],
          [
            "No Preemption",
            coffman.noPreemption,
            "Resources cannot be forcibly taken",
          ],
          ["Circular Wait", coffman.circularWait, "Cycle in wait-for graph"],
        ].map(([name, met, desc]) => (
          <div
            key={name}
            style={{
              padding: "7px 10px",
              marginBottom: 5,
              borderRadius: 6,
              background: met ? "#450a0a" : "#1e293b",
              border: `1px solid ${met ? "#ef4444" : COLORS.border}`,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 12,
                fontWeight: 600,
                color: met ? "#fca5a5" : COLORS.subtext,
              }}
            >
              <span>{name}</span>
              <span>{met ? "✓ Met" : "✗ Not Met"}</span>
            </div>
            <div style={{ fontSize: 10, color: COLORS.subtext, marginTop: 2 }}>
              {desc}
            </div>
          </div>
        ))}
        {Object.values(coffman).every(Boolean) && (
          <div
            style={{
              fontSize: 11,
              color: COLORS.cycle,
              padding: "6px 8px",
              background: "#451a03",
              borderRadius: 6,
            }}
          >
            All 4 conditions met — deadlock is possible!
          </div>
        )}
      </Section>

      {/* System State */}
      <Section title="Allocations">
        {allocEdges.length === 0 ? (
          <div style={{ fontSize: 11, color: COLORS.subtext }}>None</div>
        ) : (
          allocEdges.map((e) => (
            <div key={e.id} style={{ fontSize: 11, color: "#a78bfa", padding: "2px 0" }}>
              {e.from} → {e.to}
            </div>
          ))
        )}
      </Section>

      <Section title="Requests">
        {edges.filter((e) => e.type === "request").length === 0 ? (
          <div style={{ fontSize: 11, color: COLORS.subtext }}>None</div>
        ) : (
          edges
            .filter((e) => e.type === "request")
            .map((e) => (
              <div
                key={e.id}
                style={{
                  fontSize: 11,
                  color: COLORS.edge_request,
                  padding: "2px 0",
                }}
              >
                {e.from} → {e.to}
              </div>
            ))
        )}
      </Section>

      {/* Wait-For Graph */}
      <Section title="Wait-For Graph">
        {processes.every((p) => (waitFor[p.id]?.size || 0) === 0) ? (
          <div style={{ fontSize: 11, color: COLORS.subtext }}>No waiting</div>
        ) : (
          processes.map((p) =>
            waitFor[p.id]?.size > 0 ? (
              <div
                key={p.id}
                style={{ fontSize: 11, color: COLORS.waiting, padding: "2px 0" }}
              >
                {p.id} waits for: {[...waitFor[p.id]].join(", ")}
              </div>
            ) : null
          )
        )}
      </Section>
    </div>
  );
}
