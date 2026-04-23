import { useState, useEffect, useRef, useCallback } from "react";

// ─── Constants ────────────────────────────────────────────────────────────────
const PROCESS_RADIUS = 32;
const RESOURCE_W = 72;
const RESOURCE_H = 48;
const COLORS = {
  running: "#22c55e",
  waiting: "#f97316",
  blocked: "#ef4444",
  nodeBg: "#1e293b",
  edge_request: "#60a5fa",
  edge_alloc: "#a78bfa",
  cycle: "#fbbf24",
  bg: "#0f172a",
  panel: "#1e293b",
  border: "#334155",
  text: "#f1f5f9",
  subtext: "#94a3b8",
};

// ─── Deadlock Detection ───────────────────────────────────────────────────────
function detectDeadlock(processes, resources, edges) {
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

// ─── Coffman Conditions Check ─────────────────────────────────────────────────
function checkCoffman(processes, resources, edges) {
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

// ─── Scenarios ────────────────────────────────────────────────────────────────
const SCENARIOS = {
  noDeadlock: {
    name: "No Deadlock",
    processes: [
      { id: "P1", x: 200, y: 180, status: "running" },
      { id: "P2", x: 200, y: 340, status: "running" },
    ],
    resources: [
      { id: "R1", x: 500, y: 180, instances: 2 },
      { id: "R2", x: 500, y: 340, instances: 2 },
    ],
    edges: [
      { id: "e1", from: "R1", to: "P1", type: "alloc" },
      { id: "e2", from: "P2", to: "R2", type: "request" },
    ],
  },
  simpleDeadlock: {
    name: "Simple Deadlock",
    processes: [
      { id: "P1", x: 200, y: 260, status: "blocked" },
      { id: "P2", x: 500, y: 260, status: "blocked" },
    ],
    resources: [
      { id: "R1", x: 350, y: 140, instances: 1 },
      { id: "R2", x: 350, y: 380, instances: 1 },
    ],
    edges: [
      { id: "e1", from: "R1", to: "P1", type: "alloc" },
      { id: "e2", from: "R2", to: "P2", type: "alloc" },
      { id: "e3", from: "P1", to: "R2", type: "request" },
      { id: "e4", from: "P2", to: "R1", type: "request" },
    ],
  },
  complexDeadlock: {
    name: "Complex Deadlock",
    processes: [
      { id: "P1", x: 150, y: 200, status: "blocked" },
      { id: "P2", x: 400, y: 120, status: "blocked" },
      { id: "P3", x: 600, y: 280, status: "blocked" },
      { id: "P4", x: 350, y: 400, status: "waiting" },
    ],
    resources: [
      { id: "R1", x: 280, y: 160, instances: 1 },
      { id: "R2", x: 520, y: 160, instances: 1 },
      { id: "R3", x: 480, y: 360, instances: 1 },
      { id: "R4", x: 220, y: 340, instances: 2 },
    ],
    edges: [
      { id: "e1", from: "R1", to: "P1", type: "alloc" },
      { id: "e2", from: "R2", to: "P2", type: "alloc" },
      { id: "e3", from: "R3", to: "P3", type: "alloc" },
      { id: "e4", from: "R4", to: "P4", type: "alloc" },
      { id: "e5", from: "P1", to: "R2", type: "request" },
      { id: "e6", from: "P2", to: "R3", type: "request" },
      { id: "e7", from: "P3", to: "R1", type: "request" },
      { id: "e8", from: "P4", to: "R3", type: "request" },
    ],
  },
  starvation: {
    name: "Starvation",
    processes: [
      { id: "P1", x: 160, y: 180, status: "running" },
      { id: "P2", x: 160, y: 320, status: "running" },
      { id: "P3", x: 530, y: 250, status: "waiting" },
    ],
    resources: [
      { id: "R1", x: 350, y: 250, instances: 1 },
    ],
    edges: [
      { id: "e1", from: "R1", to: "P1", type: "alloc" },
      { id: "e2", from: "P2", to: "R1", type: "request" },
      { id: "e3", from: "P3", to: "R1", type: "request" },
    ],
  },
};

// ─── SVG Arrow Marker ─────────────────────────────────────────────────────────
function Defs() {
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

// ─── Edge Component ───────────────────────────────────────────────────────────
function Edge({ edge, processes, resources, cycleNodes, selected }) {
  const fromNode =
    edge.type === "request"
      ? processes.find((p) => p.id === edge.from)
      : resources.find((r) => r.id === edge.from);
  const toNode =
    edge.type === "request"
      ? resources.find((r) => r.id === edge.to)
      : processes.find((p) => p.id === edge.to);

  if (!fromNode || !toNode) return null;

  const inCycle =
    edge.type === "alloc"
      ? cycleNodes.includes(edge.to)
      : cycleNodes.includes(edge.from);

  const color = inCycle ? COLORS.cycle : edge.type === "request" ? COLORS.edge_request : COLORS.edge_alloc;
  const markerType = inCycle ? "cycle" : edge.type;

  // Compute edge endpoints accounting for node shapes
  let x1 = fromNode.x, y1 = fromNode.y, x2 = toNode.x, y2 = toNode.y;
  const dx = x2 - x1, dy = y2 - y1;
  const dist = Math.sqrt(dx * dx + dy * dy) || 1;
  const nx = dx / dist, ny = dy / dist;

  // From: process circle or resource rect
  if (edge.type === "request") {
    x1 += nx * PROCESS_RADIUS;
    y1 += ny * PROCESS_RADIUS;
    // To: resource rect edge
    const hw = RESOURCE_W / 2, hh = RESOURCE_H / 2;
    const tx = -nx, ty = -ny;
    const sx = tx !== 0 ? hw / Math.abs(tx) : Infinity;
    const sy = ty !== 0 ? hh / Math.abs(ty) : Infinity;
    const s = Math.min(sx, sy);
    x2 -= nx * s;
    y2 -= ny * s;
  } else {
    // From: resource rect
    const hw = RESOURCE_W / 2, hh = RESOURCE_H / 2;
    const sx = nx !== 0 ? hw / Math.abs(nx) : Infinity;
    const sy = ny !== 0 ? hh / Math.abs(ny) : Infinity;
    const s = Math.min(sx, sy);
    x1 += nx * s;
    y1 += ny * s;
    // To: process circle
    x2 -= nx * PROCESS_RADIUS;
    y2 -= ny * PROCESS_RADIUS;
  }

  return (
    <g>
      <line
        x1={x1} y1={y1} x2={x2} y2={y2}
        stroke={color}
        strokeWidth={inCycle ? 3 : selected ? 2.5 : 1.8}
        strokeDasharray={edge.type === "request" ? "6 3" : "none"}
        markerEnd={`url(#arrow-${markerType})`}
        opacity={0.9}
        filter={inCycle ? "url(#glow)" : "none"}
      />
    </g>
  );
}

// ─── Process Node ─────────────────────────────────────────────────────────────
function ProcessNode({ proc, cycleNodes, onDrag, selected, onClick }) {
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

// ─── Resource Node ────────────────────────────────────────────────────────────
function ResourceNode({ res, cycleNodes, allocEdges, onDrag, selected, onClick }) {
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

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function DeadlockViz() {
  const [processes, setProcesses] = useState(SCENARIOS.simpleDeadlock.processes);
  const [resources, setResources] = useState(SCENARIOS.simpleDeadlock.resources);
  const [edges, setEdges] = useState(SCENARIOS.simpleDeadlock.edges);
  const [selected, setSelected] = useState(null); // {id, type}
  const [edgeSrc, setEdgeSrc] = useState(null);
  const [edgeMode, setEdgeMode] = useState(null); // 'request' | 'alloc'
  const [tab, setTab] = useState("controls"); // controls | analysis | learn
  const [log, setLog] = useState(["Loaded: Simple Deadlock scenario"]);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(null);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState(null);
  const svgRef = useRef();
  const dragOffset = useRef(null);
  const panStartRef = useRef(null);

  const addLog = (msg) => setLog((l) => [`${new Date().toLocaleTimeString()}: ${msg}`, ...l.slice(0, 49)]);

  const { hasCycle, cycleNodes, waitFor } = detectDeadlock(processes, resources, edges);
  const coffman = checkCoffman(processes, resources, edges);
  const allocEdges = edges.filter((e) => e.type === "alloc");

  // Auto-update process statuses
  useEffect(() => {
    setProcesses((procs) =>
      procs.map((p) => {
        if (cycleNodes.includes(p.id)) return { ...p, status: "blocked" };
        if (edges.some((e) => e.type === "request" && e.from === p.id)) return { ...p, status: "waiting" };
        return { ...p, status: "running" };
      })
    );
  }, [edges, cycleNodes.join(",")]);

  // ── Drag nodes ──
  const handleNodeMouseDown = useCallback((e, id, type) => {
    const svg = svgRef.current;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const svgP = pt.matrixTransform(svg.getScreenCTM().inverse());
    const worldX = (svgP.x - pan.x) / zoom;
    const worldY = (svgP.y - pan.y) / zoom;
    const node = type === "process" ? processes.find((p) => p.id === id) : resources.find((r) => r.id === id);
    dragOffset.current = { dx: worldX - node.x, dy: worldY - node.y };
    setDragging({ id, type });
  }, [processes, resources, pan, zoom]);

  const handleMouseMove = useCallback((e) => {
    if (dragging) {
      const svg = svgRef.current;
      const pt = svg.createSVGPoint();
      pt.x = e.clientX; pt.y = e.clientY;
      const svgP = pt.matrixTransform(svg.getScreenCTM().inverse());
      const worldX = (svgP.x - pan.x) / zoom - dragOffset.current.dx;
      const worldY = (svgP.y - pan.y) / zoom - dragOffset.current.dy;
      if (dragging.type === "process") {
        setProcesses((ps) => ps.map((p) => p.id === dragging.id ? { ...p, x: worldX, y: worldY } : p));
      } else {
        setResources((rs) => rs.map((r) => r.id === dragging.id ? { ...r, x: worldX, y: worldY } : r));
      }
    } else if (isPanning && panStartRef.current) {
      const newPanX = panStartRef.current.panX + (e.clientX - panStartRef.current.mouseX);
      const newPanY = panStartRef.current.panY + (e.clientY - panStartRef.current.mouseY);
      setPan({ x: newPanX, y: newPanY });
    }
  }, [dragging, isPanning, pan, zoom]);

  const handleMouseUp = () => { 
    setDragging(null);
    setIsPanning(false);
    panStartRef.current = null;
  };

  const handleSvgMouseDown = (e) => {
    if (e.button !== 0) return;
    const isBgClick = e.target === svgRef.current || (e.target.tagName === "rect" && e.target.getAttribute("data-bg"));
    
    if (isBgClick) {
      setIsPanning(true);
      panStartRef.current = { mouseX: e.clientX, mouseY: e.clientY, panX: pan.x, panY: pan.y };
    }
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.05 : 0.95;
    setZoom((z) => Math.min(3, Math.max(0.3, z * factor)));
  };

  // ── Node click for edge creation ──
  const handleNodeClick = (id, type) => {
    if (!edgeMode) { setSelected({ id, type }); return; }
    if (!edgeSrc) {
      setEdgeSrc({ id, type });
      addLog(`Edge source: ${id}`);
      return;
    }
    // Validate and create edge
    const src = edgeSrc;
    setEdgeSrc(null);
    setEdgeMode(null);

    if (edgeMode === "request") {
      if (src.type !== "process" || type !== "resource") { addLog("Request edge: Process → Resource only"); return; }
      const exists = edges.some((e) => e.type === "request" && e.from === src.id && e.to === id);
      if (exists) { addLog("Edge already exists"); return; }
      const newEdge = { id: `e${Date.now()}`, from: src.id, to: id, type: "request" };
      setEdges((es) => [...es, newEdge]);
      addLog(`Request edge: ${src.id} → ${id}`);
    } else {
      if (src.type !== "resource" || type !== "process") { addLog("Alloc edge: Resource → Process only"); return; }
      const res = resources.find((r) => r.id === src.id);
      const used = edges.filter((e) => e.type === "alloc" && e.from === src.id).length;
      if (used >= res.instances) { addLog(`${src.id} has no free instances`); return; }
      const exists = edges.some((e) => e.type === "alloc" && e.from === src.id && e.to === id);
      if (exists) { addLog("Edge already exists"); return; }
      const newEdge = { id: `e${Date.now()}`, from: src.id, to: id, type: "alloc" };
      setEdges((es) => [...es, newEdge]);
      addLog(`Alloc edge: ${src.id} → ${id}`);
    }
  };

  const loadScenario = (key) => {
    const s = SCENARIOS[key];
    setProcesses(s.processes);
    setResources(s.resources);
    setEdges(s.edges);
    setSelected(null);
    setEdgeSrc(null);
    setEdgeMode(null);
    addLog(`Loaded scenario: ${s.name}`);
  };

  const addProcess = () => {
    const ids = processes.map((p) => parseInt(p.id.replace("P", "")));
    const next = (Math.max(0, ...ids) + 1);
    const np = { id: `P${next}`, x: 150 + Math.random() * 300, y: 150 + Math.random() * 200, status: "running" };
    setProcesses((ps) => [...ps, np]);
    addLog(`Added ${np.id}`);
  };

  const addResource = () => {
    const ids = resources.map((r) => parseInt(r.id.replace("R", "")));
    const next = (Math.max(0, ...ids) + 1);
    const nr = { id: `R${next}`, x: 400 + Math.random() * 200, y: 150 + Math.random() * 200, instances: 1 };
    setResources((rs) => [...rs, nr]);
    addLog(`Added ${nr.id}`);
  };

  const deleteSelected = () => {
    if (!selected) return;
    if (selected.type === "process") {
      setProcesses((ps) => ps.filter((p) => p.id !== selected.id));
      setEdges((es) => es.filter((e) => e.from !== selected.id && e.to !== selected.id));
      addLog(`Deleted ${selected.id}`);
    } else {
      setResources((rs) => rs.filter((r) => r.id !== selected.id));
      setEdges((es) => es.filter((e) => e.from !== selected.id && e.to !== selected.id));
      addLog(`Deleted ${selected.id}`);
    }
    setSelected(null);
  };

  const releaseSelected = () => {
    if (!selected) return;
    if (selected.type === "process") {
      const removed = edges.filter((e) => e.type === "alloc" && e.to === selected.id).length;
      setEdges((es) => es.filter((e) => !(e.type === "alloc" && e.to === selected.id)));
      addLog(`Released ${removed} resource(s) from ${selected.id}`);
    }
  };

  const terminateProcess = (pid) => {
    setProcesses((ps) => ps.filter((p) => p.id !== pid));
    setEdges((es) => es.filter((e) => e.from !== pid && e.to !== pid));
    addLog(`Terminated ${pid} (deadlock recovery)`);
  };

  const resetGraph = () => {
    setProcesses([]); setResources([]); setEdges([]);
    setSelected(null); setEdgeSrc(null); setEdgeMode(null);
    addLog("Graph reset");
  };

  const changeInstances = (rid, delta) => {
    setResources((rs) => rs.map((r) => {
      if (r.id !== rid) return r;
      const newI = Math.max(1, r.instances + delta);
      const used = edges.filter((e) => e.type === "alloc" && e.from === rid).length;
      if (delta < 0 && newI < used) { addLog("Cannot reduce below allocated count"); return r; }
      return { ...r, instances: newI };
    }));
  };

  const cursorStyle = edgeMode ? "crosshair" : "default";

  return (
    <div style={{ display: "flex", height: "100vh", background: COLORS.bg, color: COLORS.text, fontFamily: "Inter, system-ui, sans-serif", overflow: "hidden" }}>
      {/* ── Sidebar ── */}
      <div style={{ width: 280, background: COLORS.panel, borderRight: `1px solid ${COLORS.border}`, display: "flex", flexDirection: "column", flexShrink: 0 }}>
        {/* Header */}
        <div style={{ padding: "16px 20px", borderBottom: `1px solid ${COLORS.border}` }}>
          <div style={{ fontSize: 18, fontWeight: 700, color: "#a78bfa" }}>🔒 DeadlockViz</div>
          <div style={{ fontSize: 11, color: COLORS.subtext, marginTop: 2 }}>Resource Allocation Graph</div>
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", borderBottom: `1px solid ${COLORS.border}` }}>
          {["controls", "analysis", "learn"].map((t) => (
            <button key={t} onClick={() => setTab(t)}
              style={{ flex: 1, padding: "8px 0", background: tab === t ? "#312e81" : "transparent", border: "none", color: tab === t ? "#a78bfa" : COLORS.subtext, fontSize: 11, cursor: "pointer", textTransform: "capitalize", fontWeight: tab === t ? 700 : 400 }}>
              {t === "controls" ? "🎛 Controls" : t === "analysis" ? "🔍 Analysis" : "📚 Learn"}
            </button>
          ))}
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: 14 }}>
          {tab === "controls" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {/* Scenarios */}
              <Section title="Scenarios">
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                  {Object.entries(SCENARIOS).map(([k, s]) => (
                    <Btn key={k} onClick={() => loadScenario(k)} color="#1e3a8a">{s.name}</Btn>
                  ))}
                </div>
              </Section>

              {/* Graph Nodes */}
              <Section title="Add Nodes">
                <div style={{ display: "flex", gap: 6 }}>
                  <Btn onClick={addProcess} color="#14532d">+ Process</Btn>
                  <Btn onClick={addResource} color="#581c87">+ Resource</Btn>
                </div>
              </Section>

              {/* Edge Mode */}
              <Section title="Add Edges">
                <div style={{ display: "flex", gap: 6 }}>
                  <Btn onClick={() => { setEdgeMode("request"); setEdgeSrc(null); addLog("Click a Process, then a Resource"); }}
                    color={edgeMode === "request" ? "#1d4ed8" : "#1e3a8a"}>
                    {edgeMode === "request" ? "▶ Request" : "Request"}
                  </Btn>
                  <Btn onClick={() => { setEdgeMode("alloc"); setEdgeSrc(null); addLog("Click a Resource, then a Process"); }}
                    color={edgeMode === "alloc" ? "#6d28d9" : "#3b0764"}>
                    {edgeMode === "alloc" ? "▶ Alloc" : "Allocate"}
                  </Btn>
                </div>
                {edgeMode && (
                  <div style={{ fontSize: 11, color: COLORS.cycle, marginTop: 4 }}>
                    {edgeSrc ? `Source: ${edgeSrc.id} — now click target` : `Click ${edgeMode === "request" ? "a Process" : "a Resource"} first`}
                  </div>
                )}
              </Section>

              {/* Selected */}
              {selected && (
                <Section title={`Selected: ${selected.id}`}>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    <Btn onClick={deleteSelected} color="#7f1d1d">🗑 Delete</Btn>
                    {selected.type === "process" && <Btn onClick={releaseSelected} color="#78350f">Release All</Btn>}
                    {selected.type === "resource" && (
                      <>
                        <Btn onClick={() => changeInstances(selected.id, 1)} color="#1e3a5f">+1 Instance</Btn>
                        <Btn onClick={() => changeInstances(selected.id, -1)} color="#1e3a5f">-1 Instance</Btn>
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
                  <Btn onClick={() => setZoom((z) => Math.min(3, z * 1.2))}>🔍+</Btn>
                  <Btn onClick={() => setZoom((z) => Math.max(0.3, z / 1.2))}>🔍-</Btn>
                  <Btn onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}>⌂ Reset</Btn>
                  <Btn onClick={resetGraph} color="#7f1d1d">🗑 Clear</Btn>
                </div>
              </Section>

              {/* Log */}
              <Section title="Action Log">
                <div style={{ maxHeight: 120, overflowY: "auto", fontSize: 10, color: COLORS.subtext, background: "#0f172a", borderRadius: 6, padding: 8 }}>
                  {log.map((l, i) => <div key={i} style={{ marginBottom: 2 }}>{l}</div>)}
                </div>
              </Section>
            </div>
          )}

          {tab === "analysis" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {/* Deadlock Status */}
              <Section title="Deadlock Status">
                <div style={{
                  padding: "10px 14px", borderRadius: 8,
                  background: hasCycle ? "#450a0a" : "#052e16",
                  border: `1px solid ${hasCycle ? "#ef4444" : "#22c55e"}`,
                  fontSize: 13, fontWeight: 700,
                  color: hasCycle ? "#ef4444" : "#22c55e"
                }}>
                  {hasCycle
                    ? `⚠ Deadlock Detected\nProcesses: ${cycleNodes.join(", ")}`
                    : "✓ No Deadlock"}
                </div>
                {hasCycle && (
                  <div style={{ marginTop: 8 }}>
                    <div style={{ fontSize: 11, color: COLORS.subtext, marginBottom: 6 }}>Recovery Options:</div>
                    {cycleNodes.map((pid) => (
                      <Btn key={pid} onClick={() => terminateProcess(pid)} color="#7f1d1d">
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
                  ["Hold & Wait", coffman.holdAndWait, "Process holds resource while waiting"],
                  ["No Preemption", coffman.noPreemption, "Resources cannot be forcibly taken"],
                  ["Circular Wait", coffman.circularWait, "Cycle in wait-for graph"],
                ].map(([name, met, desc]) => (
                  <div key={name} style={{ padding: "7px 10px", marginBottom: 5, borderRadius: 6, background: met ? "#450a0a" : "#1e293b", border: `1px solid ${met ? "#ef4444" : COLORS.border}` }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 600, color: met ? "#fca5a5" : COLORS.subtext }}>
                      <span>{name}</span>
                      <span>{met ? "✓ Met" : "✗ Not Met"}</span>
                    </div>
                    <div style={{ fontSize: 10, color: COLORS.subtext, marginTop: 2 }}>{desc}</div>
                  </div>
                ))}
                {Object.values(coffman).every(Boolean) && (
                  <div style={{ fontSize: 11, color: COLORS.cycle, padding: "6px 8px", background: "#451a03", borderRadius: 6 }}>
                    All 4 conditions met — deadlock is possible!
                  </div>
                )}
              </Section>

              {/* System State */}
              <Section title="Allocations">
                {allocEdges.length === 0 ? <div style={{ fontSize: 11, color: COLORS.subtext }}>None</div> :
                  allocEdges.map((e) => (
                    <div key={e.id} style={{ fontSize: 11, color: "#a78bfa", padding: "2px 0" }}>
                      {e.from} → {e.to}
                    </div>
                  ))
                }
              </Section>

              <Section title="Requests">
                {edges.filter((e) => e.type === "request").length === 0 ? <div style={{ fontSize: 11, color: COLORS.subtext }}>None</div> :
                  edges.filter((e) => e.type === "request").map((e) => (
                    <div key={e.id} style={{ fontSize: 11, color: COLORS.edge_request, padding: "2px 0" }}>
                      {e.from} → {e.to}
                    </div>
                  ))
                }
              </Section>

              {/* Wait-For Graph */}
              <Section title="Wait-For Graph">
                {processes.every((p) => (waitFor[p.id]?.size || 0) === 0)
                  ? <div style={{ fontSize: 11, color: COLORS.subtext }}>No waiting</div>
                  : processes.map((p) =>
                      waitFor[p.id]?.size > 0 ? (
                        <div key={p.id} style={{ fontSize: 11, color: COLORS.waiting, padding: "2px 0" }}>
                          {p.id} waits for: {[...waitFor[p.id]].join(", ")}
                        </div>
                      ) : null
                    )
                }
              </Section>
            </div>
          )}

          {tab === "learn" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <Section title="What is a Deadlock?">
                <p style={{ fontSize: 12, color: COLORS.subtext, lineHeight: 1.6 }}>
                  A deadlock is a state where a group of processes are each waiting for a resource held by another process in the group, creating a circular dependency that never resolves.
                </p>
              </Section>

              <Section title="Coffman Conditions">
                {[
                  ["1. Mutual Exclusion", "Only one process can use a resource at a time. If another requests it, it must wait."],
                  ["2. Hold & Wait", "A process holds at least one resource and is waiting for additional resources held by others."],
                  ["3. No Preemption", "Resources cannot be forcibly taken from a process — only voluntarily released."],
                  ["4. Circular Wait", "A set of processes P1→P2→…→Pn→P1 where each waits for a resource held by the next."],
                ].map(([title, desc]) => (
                  <div key={title} style={{ marginBottom: 10 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: "#c4b5fd" }}>{title}</div>
                    <div style={{ fontSize: 11, color: COLORS.subtext, marginTop: 3, lineHeight: 1.5 }}>{desc}</div>
                  </div>
                ))}
              </Section>

              <Section title="Graph Legend">
                <div style={{ fontSize: 11, display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <svg width={32} height={14}><line x1={0} y1={7} x2={32} y2={7} stroke={COLORS.edge_request} strokeWidth={2} strokeDasharray="4 2" markerEnd="url(#arrow-request)" /></svg>
                    <span style={{ color: COLORS.subtext }}>Request edge (P→R)</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <svg width={32} height={14}><line x1={0} y1={7} x2={32} y2={7} stroke={COLORS.edge_alloc} strokeWidth={2} /></svg>
                    <span style={{ color: COLORS.subtext }}>Allocation edge (R→P)</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <svg width={32} height={14}><line x1={0} y1={7} x2={32} y2={7} stroke={COLORS.cycle} strokeWidth={3} /></svg>
                    <span style={{ color: COLORS.subtext }}>Deadlock cycle</span>
                  </div>
                  {[["running", "Process running normally"], ["waiting", "Process waiting for resource"], ["blocked", "Process in deadlock"]].map(([s, d]) => (
                    <div key={s} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <svg width={14} height={14}><circle cx={7} cy={7} r={6} fill="none" stroke={COLORS[s]} strokeWidth={2} /></svg>
                      <span style={{ color: COLORS.subtext }}>{d}</span>
                    </div>
                  ))}
                </div>
              </Section>

              <Section title="Deadlock Handling Strategies">
                {[
                  ["Prevention", "Ensure at least one Coffman condition never holds (e.g., request all resources at once)."],
                  ["Avoidance", "Use Banker's Algorithm to avoid unsafe states dynamically."],
                  ["Detection", "Allow deadlocks, then detect and recover (cycle detection in RAG)."],
                  ["Recovery", "Terminate processes or preempt resources to break the cycle."],
                ].map(([t, d]) => (
                  <div key={t} style={{ marginBottom: 8 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: "#93c5fd" }}>{t}</div>
                    <div style={{ fontSize: 11, color: COLORS.subtext, marginTop: 2, lineHeight: 1.5 }}>{d}</div>
                  </div>
                ))}
              </Section>
            </div>
          )}
        </div>
      </div>

      {/* ── Main Canvas ── */}
      <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>
        {/* Toolbar */}
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, zIndex: 10, display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", background: "rgba(15,23,42,0.9)", backdropFilter: "blur(6px)", borderBottom: `1px solid ${COLORS.border}` }}>
          <span style={{ fontSize: 12, color: COLORS.subtext }}>
            {processes.length} processes · {resources.length} resources · {edges.length} edges
          </span>
          <span style={{ marginLeft: "auto", fontSize: 12, fontWeight: 700, color: hasCycle ? COLORS.blocked : COLORS.running }}>
            {hasCycle ? `⚠ DEADLOCK: ${cycleNodes.join(", ")}` : "✓ System Safe"}
          </span>
          {edgeMode && (
            <span style={{ fontSize: 12, color: COLORS.cycle, padding: "3px 10px", background: "#451a03", borderRadius: 4 }}>
              Edge Mode: {edgeMode} — {edgeSrc ? `from ${edgeSrc.id}, click target` : "click source node"}
              <button onClick={() => { setEdgeMode(null); setEdgeSrc(null); }}
                style={{ marginLeft: 8, background: "none", border: "none", color: COLORS.subtext, cursor: "pointer", fontSize: 12 }}>✕</button>
            </span>
          )}
        </div>

        <svg
          ref={svgRef}
          width="100%" height="100%"
          style={{ cursor: edgeMode ? "crosshair" : isPanning ? "grabbing" : "grab", paddingTop: 44 }}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onMouseDown={handleSvgMouseDown}
          onWheel={handleWheel}
        >
          <Defs />
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <rect data-bg="true" x="-9999" y="-9999" width="19998" height="19998" fill="transparent" />
          <g transform={`translate(${pan.x},${pan.y + 44}) scale(${zoom})`}>
            {/* Grid */}
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1e293b" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect x="-2000" y="-2000" width="4000" height="4000" fill="url(#grid)" />

            {/* Edges */}
            {edges.map((e) => (
              <Edge key={e.id} edge={e} processes={processes} resources={resources} cycleNodes={cycleNodes} selected={selected?.id === e.id} />
            ))}

            {/* Nodes */}
            {resources.map((r) => (
              <ResourceNode key={r.id} res={r} cycleNodes={cycleNodes} allocEdges={allocEdges} onDrag={handleNodeMouseDown} selected={selected?.id === r.id} onClick={handleNodeClick} />
            ))}
            {processes.map((p) => (
              <ProcessNode key={p.id} proc={p} cycleNodes={cycleNodes} onDrag={handleNodeMouseDown} selected={selected?.id === p.id} onClick={handleNodeClick} />
            ))}
          </g>
        </svg>

        {/* Empty state */}
        {processes.length === 0 && resources.length === 0 && (
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
            <div style={{ fontSize: 48 }}>🔒</div>
            <div style={{ fontSize: 16, color: COLORS.subtext, marginTop: 12 }}>Load a scenario or add nodes to begin</div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── UI Helpers ───────────────────────────────────────────────────────────────
function Section({ title, children }) {
  return (
    <div>
      <div style={{ fontSize: 10, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>{title}</div>
      {children}
    </div>
  );
}

function Btn({ onClick, children, color = "#1e293b" }) {
  return (
    <button onClick={onClick} style={{
      background: color, 
      border: `1px solid rgba(255,255,255,0.1)`, 
      color: "#e2e8f0",
      padding: "6px 10px", 
      borderRadius: 6, 
      fontSize: 11, 
      cursor: "pointer",
      fontWeight: 600, 
      marginBottom: 4, 
      width: "100%", 
      textAlign: "left",
      transition: "all 0.2s ease",
      boxShadow: `0 0 12px ${color}40, inset 0 0 8px ${color}30`,
    }}
      onMouseEnter={(e) => {
        e.currentTarget.style.opacity = "0.9";
        e.currentTarget.style.boxShadow = `0 0 20px ${color}60, inset 0 0 12px ${color}50`;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.opacity = "1";
        e.currentTarget.style.boxShadow = `0 0 12px ${color}40, inset 0 0 8px ${color}30`;
      }}
    >
      {children}
    </button>
  );
}
