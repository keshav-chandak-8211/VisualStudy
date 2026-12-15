"use client";

import type { LayoutResult } from "@/lib/visual/types";
import { nodeDims } from "@/lib/visual/layout";

/**
 * Renders a laid-out visual plan as an SVG composition.
 *
 * Edges are drawn first so they sit behind nodes. Each node is drawn as a
 * shaped, coloured container holding exact textbook terminology, with its
 * source page shown as a small reference cue. Colour and shape carry meaning
 * so the composition is distinctive and reconstructable from memory.
 */

interface VisualCompositionProps {
  layout: LayoutResult;
  showSourceRefs?: boolean;
}

export function VisualComposition({
  layout,
  showSourceRefs = true,
}: VisualCompositionProps) {
  const { nodes, edges, width, height, palette } = layout;

  return (
    <div className="w-full max-w-4xl">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="w-full max-w-[700px] aspect-auto"
        role="img"
        aria-label={layout.title}
      >
        <defs>
          <marker
            id="arrow"
            markerWidth="8"
            markerHeight="8"
            refX="7"
            refY="3.5"
            orient="auto"
          >
            <polygon points="0 0, 8 3.5, 0 7" fill="#94a3b8" />
          </marker>
          {palette.map((colour, i) => (
            <radialGradient
              key={`palette-${i}`}
              id={`grade-${i}`}
              cx="30%"
              cy="30%"
              r="70%"
            >
              <stop offset="0%" stopColor={colour} stopOpacity="0.9" />
              <stop offset="100%" stopColor={colour} stopOpacity="0.55" />
            </radialGradient>
          ))}
        </defs>

        {/* Edges first, behind nodes. */}
        {edges.map((edge) => {
          const from = nodes.find((n) => n.id === edge.from);
          const to = nodes.find((n) => n.id === edge.to);
          if (!from || !to) return null;

          const stroke =
            edge.style === "relates" ? "#94a3b8" : edge.color ?? "#64748b";
          const strokeDash =
            edge.style === "relates" ? "4,4" : edge.style === "part-of" ? "2,2" : "none";

          return (
            <path
              key={edge.id}
              d={`M ${from.x} ${from.y} L ${to.x} ${to.y}`}
              stroke={stroke}
              strokeWidth={edge.style === "flow" ? 2.5 : 1.5}
              strokeDasharray={strokeDash}
              markerEnd={edge.style === "flow" || edge.style === "leads-to" ? "url(#arrow)" : "none"}
              fill="none"
              className="transition-opacity hover:opacity-80"
            />
          );
        })}

        {/* Nodes. */}
        {nodes.map((node) => {
          const { w, h } = nodeDims(node);
          const x = node.x - w / 2;
          const y = node.y - h / 2;
          const fill = node.color;

          return (
            <g key={node.id} className="cursor-pointer transition-transform hover:scale-105">
              {node.shape === "circle" && (
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={Math.max(w, h) / 2 + 8}
                  fill={fill}
                />
              )}
              {node.shape === "rect" && (
                <rect x={x} y={y} width={w} height={h} rx={10} fill={fill} />
              )}
              {node.shape === "hexagon" && (
                <polygon
                  points={hexPoints(x, y, w, h)}
                  fill={fill}
                />
              )}
              {node.shape === "diamond" && (
                <polygon
                  points={`${node.x} ${y}, ${x + w} ${node.y}, ${node.x} ${y + h}, ${x} ${node.y}`}
                  fill={fill}
                />
              )}
              {node.shape === "tag" && (
                <polygon
                  points={tagPoints(x, y, w, h)}
                  fill={fill}
                />
              )}
              <text
                x={node.x}
                y={node.y + 5}
                textAnchor="middle"
                fill="#ffffff"
                fontSize={node.size === "large" ? 16 : node.size === "medium" ? 14 : 12}
                fontWeight="600"
                letterSpacing="0.2"
                pointerEvents="none"
              >
                {node.label}
              </text>
              {showSourceRefs && node.sourcePage && (
                <text
                  x={node.x}
                  y={y + h + 14}
                  textAnchor="middle"
                  fill="#64748b"
                  fontSize={10}
                  pointerEvents="none"
                >
                  p. {node.sourcePage}{node.sourceSection ? ` · ${node.sourceSection}` : ""}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      <p className="mt-3 text-xs text-slate-500 text-center">
        {layout.title} — {nodes.length} idea{nodes.length !== 1 ? "s" : ""} ·
        {layout.structure}
      </p>
    </div>
  );
}

function hexPoints(x: number, y: number, w: number, h: number): string {
  const cx = x + w / 2;
  const r = Math.min(w, h) / 2;
  return [
    `${cx} ${y}`,
    `${cx + r * 0.75} ${y + r * 0.5}`,
    `${cx + r * 0.75} ${y + r * 1.5}`,
    `${cx} ${y + h}`,
    `${cx - r * 0.75} ${y + r * 1.5}`,
    `${cx - r * 0.75} ${y + r * 0.5}`,
  ].join(",");
}

function tagPoints(x: number, y: number, w: number, h: number): string {
  return `${x + 12} ${y}, ${x + w} ${y}, ${x + w} ${y + h}, ${x} ${y + h}, ${x} ${y + h / 2}`;
}
