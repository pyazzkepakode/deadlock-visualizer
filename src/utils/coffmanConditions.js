import { detectDeadlock } from "./deadlockDetection.js";

export function checkCoffman(processes, resources, edges) {
  const allocEdges = edges.filter((e) => e.type === "alloc");
  const reqEdges = edges.filter((e) => e.type === "request");

  const mutualExclusion = resources.some((r) => r.instances === 1 && allocEdges.some((e) => e.from === r.id));
  const holdAndWait = processes.some((p) => {
    const holds = allocEdges.some((e) => e.to === p.id);
    const waits = reqEdges.some((e) => e.from === p.id);
    return holds && waits;
  });
  const noPreemption = true; // assumed always true in RAG model
  const { hasCycle } = detectDeadlock(processes, resources, edges);
  const circularWait = hasCycle;

  return { mutualExclusion, holdAndWait, noPreemption, circularWait };
}
