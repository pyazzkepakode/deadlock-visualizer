export const SCENARIOS = {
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
