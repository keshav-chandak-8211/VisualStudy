/**
 * Shared types for the Visual Encoding Engine.
 *
 * The engine is intentionally split into three maintainable modules:
 *   encoding  - decides which visual structure fits the facts and builds nodes/edges
 *   layout    - computes distinct spatial coordinates for each structure
 *   render    - draws the laid-out nodes/edges as an SVG composition
 *
 * Original extracted text and source references are preserved on every node
 * and edge so terminology and citations travel with the visual.
 */

export type VisualStructure =
  | "concept-map"
  | "process"
  | "comparison"
  | "hierarchy"
  | "illustration"
  | "timeline"
  | "relationship-map";

export type NodeShape = "circle" | "rect" | "hexagon" | "diamond" | "tag";

export type NodeSize = "small" | "medium" | "large";

export type EdgeStyle =
  | "flow"
  | "relates"
  | "part-of"
  | "example-of"
  | "compares"
  | "leads-to";

export interface VisualNode {
  id: string;
  label: string; // exact textbook terminology
  type: string; // definition | terminology | fact | example | concept | relationship
  shape: NodeShape;
  size: NodeSize;
  color: string;
  sourcePage: number;
  sourceSection?: string;
  sourceText?: string;
}

export interface VisualEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
  style: EdgeStyle;
  color: string;
}

export interface EncodedPlan {
  structure: VisualStructure;
  title: string;
  nodes: VisualNode[];
  edges: VisualEdge[];
  palette: string[];
}

export interface LaidOutNode extends VisualNode {
  x: number;
  y: number;
}

export interface LayoutResult {
  structure: VisualStructure;
  title: string;
  nodes: LaidOutNode[];
  edges: VisualEdge[];
  width: number;
  height: number;
  palette: string[];
}

export interface EncodingOptions {
  preferredStructure?: VisualStructure;
  maxNodes?: number;
}
