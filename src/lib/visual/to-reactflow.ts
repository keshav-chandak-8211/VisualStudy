/**
 * Converts a laid-out visual plan into React Flow-compatible nodes and edges.
 *
 * This keeps the visual encoding/layout modules separate from React Flow, so
 * the editor is just one rendering surface for the engine's plans.
 */

import type { LayoutResult } from "@/lib/visual/types";
import type { DiagramNodeData, DiagramEdgeData } from "@/lib/db";

export interface ReactFlowNode {
  id: string;
  position: { x: number; y: number };
  data: {
    label: string;
    type: string;
    shape: string;
    size: string;
    color: string;
    sourcePage: number;
    sourceSection?: string;
    sourceText?: string;
  };
  style?: React.CSSProperties;
  className?: string;
}

export interface ReactFlowEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
  style?: React.CSSProperties;
  animated?: boolean;
  type?: string;
}

function shapeStyle(shape: string, size: string, color: string) {
  // Node dimensions calculated to comfortably fit labels with room to spare.
  const base = {
    width: size === "large" ? 200 : size === "medium" ? 150 : 120,
    height: size === "large" ? 80 : size === "medium" ? 60 : 50,
    borderRadius: 10,
    border: `2px solid ${color}`,
    background: "rgba(255,255,255,0.9)",
    color: color,
    fontWeight: "600",
    fontSize: size === "large" ? 16 : size === "medium" ? 14 : 13,
    textAlign: "center" as const,
    display: "flex" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    overflow: "hidden" as const,
  } as React.CSSProperties;

  if (shape === "circle") return { ...base, borderRadius: 9999 };
  if (shape === "diamond") return { ...base, clipPath: "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)" };
  return base;
}

export function toReactFlow(layout: LayoutResult): {
  nodes: ReactFlowNode[];
  edges: ReactFlowEdge[];
} {
  const nodes: ReactFlowNode[] = layout.nodes.map((node) => {
    const style = shapeStyle(node.shape, node.size, node.color);
    const maxWidth = (style as { width: number }).width;
    const maxHeight = (style as { height: number }).height;

    const fontSize =
      node.size === "large" ? 18 : node.size === "medium" ? 15 : 12;
    const chars = node.label.length;
    const calculatedWidth = Math.max(60, chars * (fontSize * 0.55) + 24);
    const calculatedHeight = fontSize + 16;

    const w = Math.min(maxWidth, Math.max(60, calculatedWidth));
    const h = Math.min(maxHeight, Math.max(20, calculatedHeight));

    return {
      id: node.id,
      position: { x: node.x - w / 2, y: node.y - h / 2 },
      data: {
        label: node.label,
        type: node.type,
        shape: node.shape,
        size: node.size,
        color: node.color,
        sourcePage: node.sourcePage,
        sourceSection: node.sourceSection,
        sourceText: node.sourceText,
      },
      style: shapeStyle(node.shape, node.size, node.color),
    };
  });

  const edges: ReactFlowEdge[] = layout.edges.map((edge) => {
    const dash =
      edge.style === "relates" ? "4,4" : edge.style === "part-of" ? "2,2" : "none";
    const animated =
      edge.style === "flow" || edge.style === "leads-to";
    return {
      id: edge.id,
      source: edge.from,
      target: edge.to,
      label: edge.label,
      style: {
        stroke: edge.color ?? "#94a3b8",
        strokeWidth: edge.style === "flow" ? 2 : 1.5,
        strokeDasharray: dash,
      },
      animated,
      type: animated ? "step" : undefined,
    };
  });

  return { nodes, edges };
}

export function toDiagramData(
  chapterId: string,
  title: string,
  structure: string,
  nodes: ReactFlowNode[]
): DiagramNodeData[] {
  return nodes.map((n) => ({
    id: n.id,
    label: n.data.label,
    type: n.data.type,
    shape: n.data.shape,
    size: n.data.size,
    color: n.data.color,
    sourcePage: n.data.sourcePage,
    sourceSection: n.data.sourceSection,
    sourceText: n.data.sourceText,
    position: { x: n.position.x, y: n.position.y },
  }));
}

export function diagramEdgesToReactFlow(
  edges: DiagramEdgeData[]
): ReactFlowEdge[] {
  return edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    label: e.label,
    style: {
      stroke: e.color ?? "#94a3b8",
      strokeWidth: 1.5,
      strokeDasharray:
        e.style === "relates" ? "4,4" : e.style === "part-of" ? "2,2" : "none",
    },
  }));
}