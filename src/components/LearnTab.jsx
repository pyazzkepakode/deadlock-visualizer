import React from "react";
import { COLORS } from "../constants/colors.js";
import { Section } from "./Section.jsx";

export function LearnTab() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <Section title="What is a Deadlock?">
        <p style={{ fontSize: 12, color: COLORS.subtext, lineHeight: 1.6 }}>
          A deadlock is a state where a group of processes are each waiting for a
          resource held by another process in the group, creating a circular
          dependency that never resolves.
        </p>
      </Section>

      <Section title="Coffman Conditions">
        {[
          [
            "1. Mutual Exclusion",
            "Only one process can use a resource at a time. If another requests it, it must wait.",
          ],
          [
            "2. Hold & Wait",
            "A process holds at least one resource and is waiting for additional resources held by others.",
          ],
          [
            "3. No Preemption",
            "Resources cannot be forcibly taken from a process — only voluntarily released.",
          ],
          [
            "4. Circular Wait",
            "A set of processes P1→P2→…→Pn→P1 where each waits for a resource held by the next.",
          ],
        ].map(([title, desc]) => (
          <div key={title} style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#c4b5fd" }}>
              {title}
            </div>
            <div
              style={{
                fontSize: 11,
                color: COLORS.subtext,
                marginTop: 3,
                lineHeight: 1.5,
              }}
            >
              {desc}
            </div>
          </div>
        ))}
      </Section>

      <Section title="Graph Legend">
        <div style={{ fontSize: 11, display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <svg width={32} height={14}>
              <line
                x1={0}
                y1={7}
                x2={32}
                y2={7}
                stroke={COLORS.edge_request}
                strokeWidth={2}
                strokeDasharray="4 2"
                markerEnd="url(#arrow-request)"
              />
            </svg>
            <span style={{ color: COLORS.subtext }}>Request edge (P→R)</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <svg width={32} height={14}>
              <line
                x1={0}
                y1={7}
                x2={32}
                y2={7}
                stroke={COLORS.edge_alloc}
                strokeWidth={2}
              />
            </svg>
            <span style={{ color: COLORS.subtext }}>Allocation edge (R→P)</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <svg width={32} height={14}>
              <line
                x1={0}
                y1={7}
                x2={32}
                y2={7}
                stroke={COLORS.cycle}
                strokeWidth={3}
              />
            </svg>
            <span style={{ color: COLORS.subtext }}>Deadlock cycle</span>
          </div>
          {[
            ["running", "Process running normally"],
            ["waiting", "Process waiting for resource"],
            ["blocked", "Process in deadlock"],
          ].map(([s, d]) => (
            <div key={s} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <svg width={14} height={14}>
                <circle
                  cx={7}
                  cy={7}
                  r={6}
                  fill="none"
                  stroke={COLORS[s]}
                  strokeWidth={2}
                />
              </svg>
              <span style={{ color: COLORS.subtext }}>{d}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Deadlock Handling Strategies">
        {[
          [
            "Prevention",
            "Ensure at least one Coffman condition never holds (e.g., request all resources at once).",
          ],
          [
            "Avoidance",
            "Use Banker's Algorithm to avoid unsafe states dynamically.",
          ],
          [
            "Detection",
            "Allow deadlocks, then detect and recover (cycle detection in RAG).",
          ],
          [
            "Recovery",
            "Terminate processes or preempt resources to break the cycle.",
          ],
        ].map(([t, d]) => (
          <div key={t} style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#93c5fd" }}>
              {t}
            </div>
            <div
              style={{
                fontSize: 11,
                color: COLORS.subtext,
                marginTop: 2,
                lineHeight: 1.5,
              }}
            >
              {d}
            </div>
          </div>
        ))}
      </Section>
    </div>
  );
}
