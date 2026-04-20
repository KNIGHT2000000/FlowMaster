import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useDag, useInterval } from '../hooks/useJobs';

const STATUS_COLORS = {
  SUCCESS: '#10b981', RUNNING: '#3b82f6', FAILED: '#ef4444',
  IDLE: '#64748b', RETRYING: '#f59e0b', PAUSED: '#a855f7', WAITING: '#06b6d4'
};

const STATUS_BG = {
  SUCCESS: 'rgba(16,185,129,0.15)', RUNNING: 'rgba(59,130,246,0.15)',
  FAILED: 'rgba(239,68,68,0.15)', IDLE: 'rgba(100,116,139,0.12)',
  RETRYING: 'rgba(245,158,11,0.15)', PAUSED: 'rgba(168,85,247,0.15)',
  WAITING: 'rgba(6,182,212,0.15)'
};

export default function DagView({ jobs = [] }) {
  const { dag, loading, refetch } = useDag();
  const canvasRef = useRef(null);
  const [hoveredNode, setHoveredNode] = useState(null);
  const [nodePositions, setNodePositions] = useState({});

  useInterval(refetch, 5000);

  // Compute node layout positions using topological layers
  const computeLayout = useCallback((dagData) => {
    if (!dagData || !dagData.nodes) return {};

    const nodes = dagData.nodes;
    const edges = dagData.edges || [];

    // Build dependency map
    const deps = {};
    const dependents = {};
    nodes.forEach(n => {
      deps[n.id] = [];
      dependents[n.id] = [];
    });
    edges.forEach(e => {
      if (deps[e.target]) deps[e.target].push(e.source);
      if (dependents[e.source]) dependents[e.source].push(e.target);
    });

    // Topological sort into layers
    const layers = [];
    const assigned = new Set();
    const inDegree = {};
    nodes.forEach(n => {
      inDegree[n.id] = (deps[n.id] || []).length;
    });

    let queue = nodes.filter(n => inDegree[n.id] === 0).map(n => n.id);
    while (queue.length > 0) {
      layers.push([...queue]);
      queue.forEach(id => assigned.add(id));
      const next = [];
      queue.forEach(id => {
        (dependents[id] || []).forEach(dep => {
          inDegree[dep]--;
          if (inDegree[dep] === 0 && !assigned.has(dep)) {
            next.push(dep);
          }
        });
      });
      queue = next;
    }

    // Assign any unassigned nodes
    nodes.forEach(n => {
      if (!assigned.has(n.id)) {
        if (layers.length === 0) layers.push([]);
        layers[layers.length - 1].push(n.id);
      }
    });

    // Compute positions
    const nodeW = 200;
    const nodeH = 70;
    const layerGapX = 280;
    const nodeGapY = 100;
    const startX = 60;
    const positions = {};

    layers.forEach((layer, layerIdx) => {
      const totalHeight = layer.length * nodeH + (layer.length - 1) * (nodeGapY - nodeH);
      const startY = Math.max(40, (600 - totalHeight) / 2);
      layer.forEach((nodeId, nodeIdx) => {
        positions[nodeId] = {
          x: startX + layerIdx * layerGapX,
          y: startY + nodeIdx * nodeGapY,
          w: nodeW,
          h: nodeH
        };
      });
    });

    return positions;
  }, []);

  useEffect(() => {
    if (dag) {
      setNodePositions(computeLayout(dag));
    }
  }, [dag, computeLayout]);

  // Draw on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !dag) return;

    const ctx = canvas.getContext('2d');
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, rect.width, rect.height);

    // Draw grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.02)';
    ctx.lineWidth = 1;
    for (let x = 0; x < rect.width; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, rect.height); ctx.stroke();
    }
    for (let y = 0; y < rect.height; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(rect.width, y); ctx.stroke();
    }

    // Draw edges
    (dag.edges || []).forEach(edge => {
      const from = nodePositions[edge.source];
      const to = nodePositions[edge.target];
      if (!from || !to) return;

      const startX = from.x + from.w;
      const startY = from.y + from.h / 2;
      const endX = to.x;
      const endY = to.y + to.h / 2;
      const cpX = startX + (endX - startX) * 0.5;

      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.bezierCurveTo(cpX, startY, cpX, endY, endX, endY);

      const sourceNode = dag.nodes.find(n => n.id === edge.source);
      const color = STATUS_COLORS[sourceNode?.status] || '#64748b';

      if (edge.animated) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 4]);
      } else {
        ctx.strokeStyle = color + '60';
        ctx.lineWidth = 2;
        ctx.setLineDash([]);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Arrow head
      const angle = Math.atan2(endY - (startY + endY) / 2, endX - cpX);
      const arrowLen = 8;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(endX, endY);
      ctx.lineTo(endX - arrowLen * Math.cos(angle - 0.4), endY - arrowLen * Math.sin(angle - 0.4));
      ctx.lineTo(endX - arrowLen * Math.cos(angle + 0.4), endY - arrowLen * Math.sin(angle + 0.4));
      ctx.closePath();
      ctx.fill();
    });

    // Draw nodes
    (dag.nodes || []).forEach(node => {
      const pos = nodePositions[node.id];
      if (!pos) return;

      const color = STATUS_COLORS[node.status] || '#64748b';
      const bgColor = STATUS_BG[node.status] || 'rgba(100,116,139,0.12)';
      const isHovered = hoveredNode === node.id;

      // Node shadow
      if (isHovered) {
        ctx.shadowColor = color + '40';
        ctx.shadowBlur = 20;
      }

      // Node background
      ctx.fillStyle = isHovered ? 'rgba(26,32,48,0.95)' : 'rgba(17,21,32,0.9)';
      ctx.strokeStyle = isHovered ? color : color + '40';
      ctx.lineWidth = isHovered ? 2 : 1;

      const r = 10;
      ctx.beginPath();
      ctx.moveTo(pos.x + r, pos.y);
      ctx.lineTo(pos.x + pos.w - r, pos.y);
      ctx.quadraticCurveTo(pos.x + pos.w, pos.y, pos.x + pos.w, pos.y + r);
      ctx.lineTo(pos.x + pos.w, pos.y + pos.h - r);
      ctx.quadraticCurveTo(pos.x + pos.w, pos.y + pos.h, pos.x + pos.w - r, pos.y + pos.h);
      ctx.lineTo(pos.x + r, pos.y + pos.h);
      ctx.quadraticCurveTo(pos.x, pos.y + pos.h, pos.x, pos.y + pos.h - r);
      ctx.lineTo(pos.x, pos.y + r);
      ctx.quadraticCurveTo(pos.x, pos.y, pos.x + r, pos.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;

      // Top accent line
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(pos.x + r, pos.y);
      ctx.lineTo(pos.x + pos.w - r, pos.y);
      ctx.quadraticCurveTo(pos.x + pos.w, pos.y, pos.x + pos.w, pos.y + r);
      ctx.lineTo(pos.x + pos.w, pos.y + 3);
      ctx.lineTo(pos.x, pos.y + 3);
      ctx.lineTo(pos.x, pos.y + r);
      ctx.quadraticCurveTo(pos.x, pos.y, pos.x + r, pos.y);
      ctx.closePath();
      ctx.fill();

      // Status circle
      ctx.beginPath();
      ctx.arc(pos.x + 20, pos.y + 35, 5, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      // Label
      ctx.fillStyle = '#f0f4f8';
      ctx.font = '600 12px Inter, sans-serif';
      ctx.textBaseline = 'middle';
      const displayName = node.label.length > 18 ? node.label.substring(0, 16) + '…' : node.label;
      ctx.fillText(displayName, pos.x + 34, pos.y + 30);

      // Sublabel
      ctx.fillStyle = '#8892a4';
      ctx.font = '500 10px Inter, sans-serif';
      ctx.fillText(`${node.status} • P${node.priority}`, pos.x + 34, pos.y + 50);
    });
  }, [dag, nodePositions, hoveredNode]);

  // Mouse move for hover effect
  const handleMouseMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    let found = null;
    Object.entries(nodePositions).forEach(([nodeId, pos]) => {
      if (x >= pos.x && x <= pos.x + pos.w && y >= pos.y && y <= pos.y + pos.h) {
        found = nodeId;
      }
    });
    setHoveredNode(found);
  };

  if (loading) {
    return (
      <div className="page-loading" style={{ height: '400px' }}>
        <div className="spinner" /> <span>Loading DAG...</span>
      </div>
    );
  }

  return (
    <div>
      <div className="section-header">
        <div>
          <h1 className="section-title" style={{ fontSize: '1.5rem' }}>DAG Dependency Graph</h1>
          <div className="section-subtitle">
            Visualizing {dag?.nodes?.length || 0} jobs and {dag?.edges?.length || 0} dependency edges
          </div>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn btn-ghost btn-sm" onClick={refetch}>🔄 Refresh</button>
        </div>
      </div>

      <div className="dag-container">
        <canvas
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          style={{ width: '100%', height: '100%', cursor: hoveredNode ? 'pointer' : 'default' }}
        />
        <div className="dag-legend">
          {Object.entries(STATUS_COLORS).map(([status, color]) => (
            <div className="dag-legend-item" key={status}>
              <div className="dag-legend-dot" style={{ background: color }} />
              <span>{status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
