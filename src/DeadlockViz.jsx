import { useState, useEffect, useRef, useCallback } from "react";
import { COLORS } from "./constants/colors.js";
import { SCENARIOS } from "./constants/scenarios.js";
import { detectDeadlock } from "./utils/deadlockDetection.js";
import { checkCoffman } from "./utils/coffmanConditions.js";
import { Sidebar } from "./components/Sidebar.jsx";
import { Canvas } from "./components/Canvas.jsx";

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

  const addLog = (msg) =>
    setLog((l) => [`${new Date().toLocaleTimeString()}: ${msg}`, ...l.slice(0, 49)]);

  const { hasCycle, cycleNodes, waitFor } = detectDeadlock(processes, resources, edges);
  const coffman = checkCoffman(processes, resources, edges);
  const allocEdges = edges.filter((e) => e.type === "alloc");

  // Auto-update process statuses
  useEffect(() => {
    setProcesses((procs) =>
      procs.map((p) => {
        if (cycleNodes.includes(p.id)) return { ...p, status: "blocked" };
        if (edges.some((e) => e.type === "request" && e.from === p.id))
          return { ...p, status: "waiting" };
        return { ...p, status: "running" };
      })
    );
  }, [edges, cycleNodes.join(",")]);

  // ── Drag nodes ──
  const handleNodeMouseDown = useCallback(
    (e, id, type) => {
      const svg = svgRef.current;
      const pt = svg.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const svgP = pt.matrixTransform(svg.getScreenCTM().inverse());
      const worldX = (svgP.x - pan.x) / zoom;
      const worldY = (svgP.y - pan.y) / zoom;
      const node =
        type === "process"
          ? processes.find((p) => p.id === id)
          : resources.find((r) => r.id === id);
      dragOffset.current = { dx: worldX - node.x, dy: worldY - node.y };
      setDragging({ id, type });
    },
    [processes, resources, pan, zoom]
  );

  const handleMouseMove = useCallback(
    (e) => {
      if (dragging) {
        const svg = svgRef.current;
        const pt = svg.createSVGPoint();
        pt.x = e.clientX;
        pt.y = e.clientY;
        const svgP = pt.matrixTransform(svg.getScreenCTM().inverse());
        const worldX = (svgP.x - pan.x) / zoom - dragOffset.current.dx;
        const worldY = (svgP.y - pan.y) / zoom - dragOffset.current.dy;
        if (dragging.type === "process") {
          setProcesses((ps) =>
            ps.map((p) =>
              p.id === dragging.id ? { ...p, x: worldX, y: worldY } : p
            )
          );
        } else {
          setResources((rs) =>
            rs.map((r) =>
              r.id === dragging.id ? { ...r, x: worldX, y: worldY } : r
            )
          );
        }
      } else if (isPanning && panStartRef.current) {
        const newPanX =
          panStartRef.current.panX + (e.clientX - panStartRef.current.mouseX);
        const newPanY =
          panStartRef.current.panY + (e.clientY - panStartRef.current.mouseY);
        setPan({ x: newPanX, y: newPanY });
      }
    },
    [dragging, isPanning, pan, zoom]
  );

  const handleMouseUp = () => {
    setDragging(null);
    setIsPanning(false);
    panStartRef.current = null;
  };

  const handleSvgMouseDown = (e) => {
    if (e.button !== 0) return;
    const isBgClick =
      e.target === svgRef.current ||
      (e.target.tagName === "rect" && e.target.getAttribute("data-bg"));

    if (isBgClick) {
      setIsPanning(true);
      panStartRef.current = {
        mouseX: e.clientX,
        mouseY: e.clientY,
        panX: pan.x,
        panY: pan.y,
      };
    }
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.05 : 0.95;
    setZoom((z) => Math.min(3, Math.max(0.3, z * factor)));
  };

  // ── Node click for edge creation ──
  const handleNodeClick = (id, type) => {
    if (!edgeMode) {
      setSelected({ id, type });
      return;
    }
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
      if (src.type !== "process" || type !== "resource") {
        addLog("Request edge: Process → Resource only");
        return;
      }
      const exists = edges.some(
        (e) =>
          e.type === "request" &&
          e.from === src.id &&
          e.to === id
      );
      if (exists) {
        addLog("Edge already exists");
        return;
      }
      const newEdge = {
        id: `e${Date.now()}`,
        from: src.id,
        to: id,
        type: "request",
      };
      setEdges((es) => [...es, newEdge]);
      addLog(`Request edge: ${src.id} → ${id}`);
    } else {
      if (src.type !== "resource" || type !== "process") {
        addLog("Alloc edge: Resource → Process only");
        return;
      }
      const res = resources.find((r) => r.id === src.id);
      const used = edges.filter(
        (e) => e.type === "alloc" && e.from === src.id
      ).length;
      if (used >= res.instances) {
        addLog(`${src.id} has no free instances`);
        return;
      }
      const exists = edges.some(
        (e) =>
          e.type === "alloc" &&
          e.from === src.id &&
          e.to === id
      );
      if (exists) {
        addLog("Edge already exists");
        return;
      }
      const newEdge = {
        id: `e${Date.now()}`,
        from: src.id,
        to: id,
        type: "alloc",
      };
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
    const next = Math.max(0, ...ids) + 1;
    const np = {
      id: `P${next}`,
      x: 150 + Math.random() * 300,
      y: 150 + Math.random() * 200,
      status: "running",
    };
    setProcesses((ps) => [...ps, np]);
    addLog(`Added ${np.id}`);
  };

  const addResource = () => {
    const ids = resources.map((r) => parseInt(r.id.replace("R", "")));
    const next = Math.max(0, ...ids) + 1;
    const nr = {
      id: `R${next}`,
      x: 400 + Math.random() * 200,
      y: 150 + Math.random() * 200,
      instances: 1,
    };
    setResources((rs) => [...rs, nr]);
    addLog(`Added ${nr.id}`);
  };

  const deleteSelected = () => {
    if (!selected) return;
    if (selected.type === "process") {
      setProcesses((ps) => ps.filter((p) => p.id !== selected.id));
      setEdges((es) =>
        es.filter((e) => e.from !== selected.id && e.to !== selected.id)
      );
      addLog(`Deleted ${selected.id}`);
    } else {
      setResources((rs) => rs.filter((r) => r.id !== selected.id));
      setEdges((es) =>
        es.filter((e) => e.from !== selected.id && e.to !== selected.id)
      );
      addLog(`Deleted ${selected.id}`);
    }
    setSelected(null);
  };

  const releaseSelected = () => {
    if (!selected) return;
    if (selected.type === "process") {
      const removed = edges.filter(
        (e) => e.type === "alloc" && e.to === selected.id
      ).length;
      setEdges((es) =>
        es.filter((e) => !(e.type === "alloc" && e.to === selected.id))
      );
      addLog(`Released ${removed} resource(s) from ${selected.id}`);
    }
  };

  const terminateProcess = (pid) => {
    setProcesses((ps) => ps.filter((p) => p.id !== pid));
    setEdges((es) =>
      es.filter((e) => e.from !== pid && e.to !== pid)
    );
    addLog(`Terminated ${pid} (deadlock recovery)`);
  };

  const resetGraph = () => {
    setProcesses([]);
    setResources([]);
    setEdges([]);
    setSelected(null);
    setEdgeSrc(null);
    setEdgeMode(null);
    addLog("Graph reset");
  };

  const changeInstances = (rid, delta) => {
    setResources((rs) =>
      rs.map((r) => {
        if (r.id !== rid) return r;
        const newI = Math.max(1, r.instances + delta);
        const used = edges.filter(
          (e) => e.type === "alloc" && e.from === rid
        ).length;
        if (delta < 0 && newI < used) {
          addLog("Cannot reduce below allocated count");
          return r;
        }
        return { ...r, instances: newI };
      })
    );
  };

  // Sidebar handlers
  const handleRequestMode = () => {
    setEdgeMode("request");
    setEdgeSrc(null);
    addLog("Click a Process, then a Resource");
  };

  const handleAllocMode = () => {
    setEdgeMode("alloc");
    setEdgeSrc(null);
    addLog("Click a Resource, then a Process");
  };

  const handleZoomIn = () => setZoom((z) => Math.min(3, z * 1.2));
  const handleZoomOut = () => setZoom((z) => Math.max(0.3, z / 1.2));
  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div
      style={{
        display: "flex",
        height: "100vh",
        background: COLORS.bg,
        color: COLORS.text,
        fontFamily: "Inter, system-ui, sans-serif",
        overflow: "hidden",
      }}
    >
      <Sidebar
        tab={tab}
        setTab={setTab}
        selected={selected}
        edgeMode={edgeMode}
        edgeSrc={edgeSrc}
        log={log}
        processes={processes}
        resources={resources}
        edges={edges}
        onLoadScenario={loadScenario}
        onAddProcess={addProcess}
        onAddResource={addResource}
        onRequestMode={handleRequestMode}
        onAllocMode={handleAllocMode}
        onDeleteSelected={deleteSelected}
        onReleaseSelected={releaseSelected}
        onChangeInstances={changeInstances}
        onResetGraph={resetGraph}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onResetView={handleResetView}
        hasCycle={hasCycle}
        cycleNodes={cycleNodes}
        coffman={coffman}
        allocEdges={allocEdges}
        waitFor={waitFor}
        onTerminateProcess={terminateProcess}
      />

      <Canvas
        svgRef={svgRef}
        zoom={zoom}
        pan={pan}
        processes={processes}
        resources={resources}
        edges={edges}
        cycleNodes={cycleNodes}
        allocEdges={allocEdges}
        selected={selected}
        hasCycle={hasCycle}
        edgeMode={edgeMode}
        edgeSrc={edgeSrc}
        handleSvgMouseDown={handleSvgMouseDown}
        handleMouseMove={handleMouseMove}
        handleMouseUp={handleMouseUp}
        handleWheel={handleWheel}
        handleNodeMouseDown={handleNodeMouseDown}
        handleNodeClick={handleNodeClick}
      />
    </div>
  );
}
