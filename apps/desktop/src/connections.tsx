import dagre from '@dagrejs/dagre';
import { useId, useMemo, useRef, useState } from 'react';
import type { GraphSnapshot } from './model';

function arrange(snapshot: GraphSnapshot) {
  const graph = new dagre.graphlib.Graph();
  graph.setGraph({ rankdir: 'LR', nodesep: 24, ranksep: 48, marginx: 16, marginy: 16 });
  function vertex(kind: 'node' | 'topic', name: string, type = '') {
    const id = JSON.stringify([kind, name, type]);
    if (!graph.hasNode(id)) {
      graph.setNode(id, { kind, name, type, width: Math.max(80, name.length * 7.4 + 38), height: 34 });
    }
    return id;
  }
  for (const name of snapshot.nodes) vertex('node', name);
  for (const endpoint of snapshot.endpoints) {
    const node = vertex('node', endpoint.node);
    const topic = vertex('topic', endpoint.topic, endpoint.interface);
    const [from, to] = endpoint.role === 'publisher' ? [node, topic] : [topic, node];
    graph.setEdge(from, to, {});
  }
  if (graph.nodeCount()) dagre.layout(graph);
  return graph;
}

export function Connections({ snapshot, onSelect }: { snapshot: GraphSnapshot; onSelect: (kind: 'node' | 'topic', name: string, type: string) => void }) {
  const graph = useMemo(() => arrange(snapshot), [snapshot]);
  const [zoom, setZoom] = useState(1);
  const arrow = useId();
  const drag = useRef<{pointer: number; x: number; y: number; left: number; top: number} | null>(null);
  const [dragging, setDragging] = useState(false);
  if (!graph.nodeCount()) return <p>No other nodes or topic endpoints observed.</p>;
  return <section aria-label="Connection map">
    <div className="map-tools"><span>Nodes (ovals) → topics (boxes) → subscribers</span>
      <label>Zoom <select value={zoom} onChange={e => setZoom(Number(e.target.value))}>
        {[0.5, 0.75, 1, 1.5, 2].map(v => <option key={v} value={v}>{v * 100}%</option>)}
      </select></label></div>
    <div className="graph-viewport" tabIndex={0} aria-label="Scrollable graph"
      data-dragging={dragging}
      onPointerDown={event => {
        if (event.button !== 0 || (event.target as Element).closest('[role="button"]')) return;
        const viewport = event.currentTarget;
        drag.current = {pointer: event.pointerId, x: event.clientX, y: event.clientY,
          left: viewport.scrollLeft, top: viewport.scrollTop};
        viewport.setPointerCapture(event.pointerId);
        setDragging(true);
      }}
      onPointerMove={event => {
        const start = drag.current;
        if (!start || start.pointer !== event.pointerId) return;
        event.currentTarget.scrollLeft = start.left - (event.clientX - start.x);
        event.currentTarget.scrollTop = start.top - (event.clientY - start.y);
      }}
      onPointerUp={event => {
        if (drag.current?.pointer !== event.pointerId) return;
        drag.current = null;
        setDragging(false);
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
      }}
      onLostPointerCapture={() => { drag.current = null; setDragging(false); }}
      onPointerCancel={() => { drag.current = null; setDragging(false); }}>
      <svg role="img" aria-label="ROS node and topic connections" width={graph.graph().width * zoom}
        height={graph.graph().height * zoom} viewBox={`0 0 ${graph.graph().width} ${graph.graph().height}`}>
        <defs><marker id={arrow} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0 0 L8 4 L0 8 Z" fill="var(--muted)"/></marker></defs>
        {graph.edges().map(edge => {
          const from = graph.node(edge.v), to = graph.node(edge.w);
          const points = graph.edge(edge).points.map(({x,y}: {x:number;y:number}, i: number, all: unknown[]) => {
            const end = i === 0 ? from : i === all.length - 1 ? to : null;
            if (end?.kind === 'node') {
              const dx = x - end.x, dy = y - end.y;
              const radius = Math.hypot(2 * dx / end.width, 2 * dy / end.height);
              if (radius) return [end.x + dx / radius, end.y + dy / radius].join(',');
            }
            return [x,y].join(',');
          });
          return <polyline key={JSON.stringify(edge)} data-from={from.name} data-to={to.name}
            points={points.join(' ')} fill="none" stroke="var(--muted)" markerEnd={`url(#${arrow})`}>
            <title>{from.name} → {to.name}</title></polyline>;
        })}
        {graph.nodes().map(id => {
          const n = graph.node(id);
          return <g key={id} role="button" tabIndex={0} aria-label={n.kind + " " + n.name + (n.type ? " " + n.type : "")} onClick={() => onSelect(n.kind, n.name, n.type)} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(n.kind, n.name, n.type); } }} transform={`translate(${n.x} ${n.y})`}>
            <title>{n.kind} {n.name}{n.type && ' · ' + n.type}</title>
            {n.kind === 'node' ? <ellipse rx={n.width/2} ry={n.height/2} fill="var(--tint)" stroke="var(--accent)"/>
              : <rect x={-n.width/2} y={-n.height/2} width={n.width} height={n.height} rx="3" fill="var(--bg)" stroke="var(--muted)"/>}
            <text textAnchor="middle" dominantBaseline="central">{n.name}</text>
          </g>;
        })}
      </svg>
    </div>
  </section>;
}
