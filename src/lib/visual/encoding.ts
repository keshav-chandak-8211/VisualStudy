import type { AIFact } from "@/lib/db";
import type {
  EncodedPlan,
  NodeShape,
  NodeSize,
  VisualStructure,
  EncodingOptions,
  VisualNode,
  VisualEdge,
} from "@/lib/visual/types";

/**
 * Distinctive, restrained colour palette keyed by fact type. Colours carry
 * meaning (e.g. definitions are emerald, examples are violet) so the learner
 * can use colour as a recall cue.
 */
const TYPE_COLOURS: Record<string, string> = {
  definition: "#059669",
  terminology: "#0ea5e9",
  fact: "#b45309",
  example: "#7c3aed",
  concept: "#1d4ed8",
  relationship: "#dc2626",
};

const TYPE_SHAPES: Record<string, NodeShape> = {
  definition: "rect",
  terminology: "hexagon",
  fact: "circle",
  example: "tag",
  concept: "rect",
  relationship: "diamond",
};

const TYPE_SIZES: Record<string, NodeSize> = {
  concept: "large",
  definition: "medium",
  relationship: "medium",
  terminology: "small",
  fact: "small",
  example: "small",
};

/**
 * Colour cycles used when a structure needs more colours than fact types.
 */
const STRUCTURE_PALETTES: Record<VisualStructure, string[]> = {
  "concept-map": ["#1d4ed8", "#059669", "#b45309", "#7c3aed", "#dc2626"],
  process: ["#1d4ed8", "#2563eb", "#3b82f6", "#60a5fa", "#93c5fd"],
  comparison: ["#dc2626", "#059669", "#b91c1c", "#047857"],
  hierarchy: ["#1d4ed8", "#3b82f6", "#60a5fa", "#93c5fd", "#bfdbfe"],
  illustration: ["#0ea5e9", "#059669", "#b45309", "#7c3aed"],
  timeline: ["#b45309", "#d97706", "#f59e0b", "#fbbf24"],
  "relationship-map": ["#7c3aed", "#a855f7", "#c084fc", "#d8b4fe"],
};

function colourFor(type: string): string {
  return TYPE_COLOURS[type] ?? "#64748b";
}

function shapeFor(type: string): NodeShape {
  return TYPE_SHAPES[type] ?? "rect";
}

function sizeFor(type: string): NodeSize {
  return TYPE_SIZES[type] ?? "small";
}

/**
 * Heuristically select the visual structure that best fits the facts.
 */
function selectStructure(
  facts: AIFact[],
  preferred?: string
): VisualStructure {
  if (preferred && isValidStructure(preferred)) return preferred;

  const counts: Record<string, number> = {};
  for (const f of facts) counts[f.type] = (counts[f.type] ?? 0) + 1;

  const total = facts.length;
  if (total === 0) return "relationship-map";

  const relationshipShare = (counts.relationship ?? 0) / total;
  const conceptShare = (counts.concept ?? 0) / total;
  const definitionShare = (counts.definition ?? 0) / total;
  const terminologyShare = (counts.terminology ?? 0) / total;
  const exampleShare = (counts.example ?? 0) / total;
  const factShare = (counts.fact ?? 0) / total;

  // Very dense relationships → concept map
  if (relationshipShare > 0.4 && conceptShare > 0.2) return "concept-map";
  // Some relationships + concepts → relationship map
  if (counts.relationship > 0 && counts.concept > 0) return "relationship-map";
  // Many examples relative to facts + good definition presence → illustration
  if (counts.example > counts.fact && definitionShare > 0.2) return "illustration";
  // Definitions dominate + conceptual structure → hierarchy
  if (counts.definition > counts.fact && conceptShare > 0) return "hierarchy";
  // Strong relationship thread → process
  if (relationshipShare > 0.3 && exampleShare < 0.2) return "process";
  // Mostly terminology/facts → relationship map
  if (terminologyShare > 0.5 || factShare > 0.5) return "relationship-map";
  // Default fallback
  return "relationship-map";
}

function isValidStructure(value: string): value is VisualStructure {
  return [
    "concept-map",
    "process",
    "comparison",
    "hierarchy",
    "illustration",
    "timeline",
    "relationship-map",
  ].includes(value);
}

function nodeId(fact: AIFact, index: number): string {
  return `node-${fact.pageNumber}-${index}`;
}

/**
 * Encode structured facts into a visual plan: a structure, labelled nodes,
 * meaningful edges and a colour palette. Source references are preserved on
 * every node and edge.
 */
export function encodeFacts(
  facts: AIFact[],
  options: EncodingOptions = {}
): EncodedPlan {
  const structure = selectStructure(facts, options.preferredStructure);
  const palette = STRUCTURE_PALETTES[structure];

  // Cap nodes so the composition stays legible and memorable.
  const maxNodes = options.maxNodes ?? 24;
  const limited = facts.slice(0, maxNodes);

  const nodes: VisualNode[] = limited.map((fact, index) => ({
    id: nodeId(fact, index),
    label: fact.text,
    type: fact.type,
    shape: shapeFor(fact.type),
    size: sizeFor(fact.type),
    color: colourFor(fact.type),
    sourcePage: fact.pageNumber,
    sourceSection: fact.sectionReference,
    sourceText: fact.sourceText,
  }));

  const edges: VisualEdge[] = buildEdges(limited, nodes);

  return {
    structure,
    title: "Visual summary",
    nodes,
    edges,
    palette,
  };
}

function buildEdges(
  facts: AIFact[],
  nodes: VisualNode[]
): VisualEdge[] {
  const edges: VisualEdge[] = [];
  const byId = new Map(nodes.map((n) => [n.label, n]));

  // Connect consecutive facts on the same page as a flow.
  for (let i = 1; i < facts.length; i += 1) {
    const prev = facts[i - 1];
    const curr = facts[i];
    if (prev.pageNumber === curr.pageNumber) {
      const from = nodeId(prev, i - 1);
      const to = nodeId(curr, i);
      edges.push({
        id: `edge-${from}-${to}`,
        from,
        to,
        label: undefined,
        style: "flow",
        color: "#94a3b8",
      });
    }
  }

  // Connect examples to the concept they illustrate (heuristic keyword match).
  for (const fact of facts) {
    if (fact.type === "example") {
      const target = findRelatedConcept(fact, facts, byId);
      if (target) {
        edges.push({
          id: `edge-example-${nodeId(fact, facts.indexOf(fact))}-${target.id}`,
          from: nodeId(fact, facts.indexOf(fact)),
          to: target.id,
          label: "example of",
          style: "example-of",
          color: "#7c3aed",
        });
      }
    }
  }

  return edges;
}

function findRelatedConcept(
  fact: AIFact,
  facts: AIFact[],
  byId: Map<string, VisualNode>
): VisualNode | undefined {
  // Very light heuristic: an example relates to the nearest preceding concept.
  const idx = facts.indexOf(fact);
  for (let i = idx - 1; i >= 0; i -= 1) {
    if (facts[i].type === "concept" || facts[i].type === "terminology") {
      return byId.get(facts[i].text) ?? undefined;
    }
  }
  return undefined;
}
