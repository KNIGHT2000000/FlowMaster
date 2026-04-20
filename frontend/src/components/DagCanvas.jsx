import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  MarkerType
} from '@xyflow/react';
import { useMemo } from 'react';
import '@xyflow/react/dist/style.css';

const STATUS_COLORS = {
  IDLE: { bg: '#f1f5f9', border: '#94a3b8', text: '#475569' },
  RUNNING: { bg: '#dbeafe', border: '#3b82f6', text: '#1d4ed8' },
  SUCCESS: { bg: '#dcfce7', border: '#22c55e', text: '#15803d' },
  FAILED: { bg: '#fee2e2', border: '#ef4444', text: '#b91c1c' },
  RETRYING: { bg: '#fef9c3', border: '#eab308', text: '#854d0e' },
  PAUSED: { bg: '#f3e8ff', border: '#a855f7', text: '#7e22ce' },
  WAITING: { bg: '#f0f9ff', border: '#0ea5e9', text: '#0369a1' }
};

function CustomJobNode({ data }) {
  const colors = STATUS_COLORS[data.status] || STATUS_COLORS.IDLE;
  return (
    <div
      style={{
        background: colors.bg,
        border: `2px solid ${colors.border}`,
        borderRadius: 10,
        padding: '10px 16px',
        minWidth: 165,
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
        cursor: 'pointer',
        transition: 'transform .15s'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'scale(1.04)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'scale(1)';
      }}
    >
      <div style={{ fontWeight: 700, fontSize: 13, color: colors.text }}>{data.label}</div>
      <div style={{ fontSize: 11, color: colors.border, marginTop: 4 }}>
        {data.group} • P{data.priority}
      </div>
      <div
        style={{
          marginTop: 6,
          display: 'inline-block',
          fontSize: 10,
          background: colors.border,
          color: '#fff',
          padding: '2px 8px',
          borderRadius: 999,
          fontWeight: 600
        }}
      >
        {data.status}
      </div>
    </div>
  );
}

const nodeTypes = { jobNode: CustomJobNode };

function computeTopologicalDepth(nodes, edges) {
  const inDegree = new Map();
  const graph = new Map();
  const depth = new Map();

  nodes.forEach((n) => {
    inDegree.set(n.id, 0);
    graph.set(n.id, []);
    depth.set(n.id, 0);
  });

  edges.forEach((e) => {
    if (graph.has(e.source) && inDegree.has(e.target)) {
      graph.get(e.source).push(e.target);
      inDegree.set(e.target, inDegree.get(e.target) + 1);
    }
  });

  const queue = [];
  for (const [id, d] of inDegree.entries()) {
    if (d === 0) queue.push(id);
  }

  while (queue.length) {
    const current = queue.shift();
    const nextDepth = depth.get(current) + 1;

    for (const dep of graph.get(current)) {
      depth.set(dep, Math.max(depth.get(dep), nextDepth));
      inDegree.set(dep, inDegree.get(dep) - 1);
      if (inDegree.get(dep) === 0) queue.push(dep);
    }
  }

  return depth;
}

function buildLayout(nodes, edges) {
  const depthMap = computeTopologicalDepth(nodes, edges);
  const laneCursor = new Map();

  return nodes.map((node) => {
    const d = depthMap.get(node.id) ?? 0;
    const lane = laneCursor.get(d) ?? 0;
    laneCursor.set(d, lane + 1);

    return {
      id: node.id,
      type: 'jobNode',
      position: { x: d * 270, y: lane * 120 },
      data: node
    };
  });
}

export default function DagCanvas({ dagData, onNodeClick }) {
  const nodes = useMemo(() => {
    const nodes = dagData?.nodes || [];
    const edges = dagData?.edges || [];
    return buildLayout(nodes, edges);
  }, [dagData]);

  const edges = useMemo(
    () =>
      (dagData?.edges || []).map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        animated: e.animated,
        markerEnd: { type: MarkerType.ArrowClosed, color: '#64748b' },
        style: { stroke: e.animated ? '#3b82f6' : '#94a3b8', strokeWidth: 2 }
      })),
    [dagData]
  );

  return (
    <div className="card-panel h-[500px] overflow-hidden p-0">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={(_, node) => onNodeClick?.(node)}
        fitView
        fitViewOptions={{ padding: 0.2 }}
      >
        <Background color="#f1f5f9" gap={24} />
        <Controls />
        <MiniMap
          nodeColor={(n) => STATUS_COLORS[n.data?.status]?.border || '#94a3b8'}
          nodeStrokeWidth={2}
          style={{ borderRadius: 8 }}
        />
      </ReactFlow>
    </div>
  );
}
