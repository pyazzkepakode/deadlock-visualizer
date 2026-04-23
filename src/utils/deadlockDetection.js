export function detectDeadlock(processes, resources, edges) {
  // Build adjacency: for single-instance use RAG cycle detection
  // For multi-instance use simplified banker-like check
  const allMulti = resources.every((r) => r.instances > 1);

  // Build wait-for graph: P waits for P' if P requests R and R is allocated to P'
  const waitFor = {}; // pid -> Set of pids
  processes.forEach((p) => (waitFor[p.id] = new Set()));

  edges.forEach((e) => {
    if (e.type === "request") {
      // P -> R request; find who holds R
      edges.forEach((e2) => {
        if (e2.type === "alloc" && e2.to === e.from && e2.from === e.to) {
          // Actually alloc edges: resource -> process, so e2.from=R, e2.to=P
        }
      });
    }
  });

  // Rebuild: alloc edges: {from: resourceId, to: processId}
  //          request edges: {from: processId, to: resourceId}
  const allocMap = {}; // resourceId -> [processIds]
  const requestMap = {}; // processId -> [resourceIds]
  resources.forEach((r) => (allocMap[r.id] = []));
  processes.forEach((p) => (requestMap[p.id] = []));

  edges.forEach((e) => {
    if (e.type === "alloc") allocMap[e.from] = [...(allocMap[e.from] || []), e.to];
    if (e.type === "request") requestMap[e.from] = [...(requestMap[e.from] || []), e.to];
  });

  // Build wait-for graph
  processes.forEach((p) => {
    (requestMap[p.id] || []).forEach((rid) => {
      (allocMap[rid] || []).forEach((holder) => {
        if (holder !== p.id) waitFor[p.id].add(holder);
      });
    });
  });

  // DFS cycle detection on wait-for graph
  const visited = new Set();
  const recStack = new Set();
  const cycleNodes = new Set();

  function dfs(node, path) {
    visited.add(node);
    recStack.add(node);
    for (const neighbor of waitFor[node] || []) {
      if (!visited.has(neighbor)) {
        if (dfs(neighbor, [...path, node])) return true;
      } else if (recStack.has(neighbor)) {
        // Found cycle
        const cycleStart = [...path, node].indexOf(neighbor);
        [...path, node].slice(cycleStart).forEach((n) => cycleNodes.add(n));
        cycleNodes.add(neighbor);
        return true;
      }
    }
    recStack.delete(node);
    return false;
  }

  let hasCycle = false;
  processes.forEach((p) => {
    if (!visited.has(p.id)) {
      if (dfs(p.id, [])) hasCycle = true;
    }
  });

  return { hasCycle, cycleNodes: [...cycleNodes], waitFor, allMulti };
}
