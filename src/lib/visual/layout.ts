/**
 * Layout generation for the Visual Encoding Engine.
 *
 * Each strategy produces a different spatial arrangement so the resulting
 * composition is distinctive and reconstructable from memory:
 *   concept-map   - radial cluster around a central idea
 *   process       - left-to-right flow
 *   comparison    - two opposed columns
 *   hierarchy     - top-down tree
 *   illustration  - labelled parts around a centre
 *   timeline      - horizontal time axis
 *   relationship-map - scattered nodes linked by relationships
 */

import type {
  EncodedPlan,
  LayoutResult,
  LaidOutNode,
} from "@/lib/visual/types";

const NODE_PADDING = 80;
const LEVEL_HEIGHT = 100;

function measureText(label: string, fontSize: number): { w: number; h: number } {
  // Rough estimate so nodes are sized to their terminology.
  const chars = label.length;
  const w = Math.max(60, chars * (fontSize * 0.55) + 24);
  const h = fontSize + 16;
  return { w, h };
}

export function nodeDims(node: { label: string; size: string }) {
  const fontSize = node.size === "large" ? 18 : node.size === "medium" ? 15 : 12;
  return measureText(node.label, fontSize);
}

function placeRadial(
  nodes: LaidOutNode[],
  centre: { x: number; y: number },
  radius: number
): LaidOutNode[] {
  const central = nodes.find((n) => n.size === "large" && n.type === "concept");
  const others = nodes.filter((n) => n !== central);

  if (central) {
    central.x = centre.x;
    central.y = centre.y;
  }

  const effectiveRadius = radius || (others.length * 30 + 100);
  const angleStep = others.length ? (2 * Math.PI) / others.length : 0;
  others.forEach((node, i) => {
    const angle = i * angleStep - Math.PI / 2;
    const offsetRadius = effectiveRadius + (node.size === "large" ? 60 : 0);
    node.x = centre.x + Math.cos(angle) * offsetRadius;
    node.y = centre.y + Math.sin(angle) * offsetRadius;
  });

  return nodes;
}

function placeProcess(nodes: LaidOutNode[], startX: number, y: number) {
  let x = startX;
  for (const node of nodes) {
    const { w } = nodeDims(node);
    node.x = x + w / 2;
    node.y = y;
    x += w + NODE_PADDING;
  }
  return nodes;
}

function placeComparison(nodes: LaidOutNode[], leftX: number, rightX: number, topY: number) {
  let leftY = topY;
  let rightY = topY;
  for (const node of nodes) {
    const { w, h } = nodeDims(node);
    if (leftY <= rightY) {
      node.x = leftX + w / 2;
      node.y = leftY + h / 2;
      leftY += h + NODE_PADDING;
    } else {
      node.x = rightX + w / 2;
      node.y = rightY + h / 2;
      rightY += h + NODE_PADDING;
    }
  }
  return nodes;
}

function placeHierarchy(
  nodes: LaidOutNode[],
  startX: number,
  topY: number
) {
  let level = 0;
  let levelCount = 0;
  const perLevel = 3;
  let x = startX;
  const y = topY;

  for (const node of nodes) {
    if (levelCount >= perLevel) {
      level += 1;
      levelCount = 0;
      x = startX;
    }
    const { w } = nodeDims(node);
    node.x = x + w / 2;
    node.y = y + level * LEVEL_HEIGHT;
    x += w + NODE_PADDING;
    levelCount += 1;
  }
  return nodes;
}

function placeIllustration(nodes: LaidOutNode[], centre: { x: number; y: number }, radius: number) {
  // Labelled parts arranged around a central point like a scientific diagram.
  const startAngle = -Math.PI / 2;
  nodes.forEach((node, i) => {
    const angle = startAngle + (i * (2 * Math.PI)) / Math.max(nodes.length, 1);
    const r = radius + (node.size === "large" ? 50 : 0);
    node.x = centre.x + Math.cos(angle) * r;
    node.y = centre.y + Math.sin(angle) * r;
  });
  return nodes;
}

function placeTimeline(nodes: LaidOutNode[], startX: number, y: number, spacing: number) {
  let x = startX;
  for (const node of nodes) {
    node.x = x;
    node.y = y;
    x += spacing;
  }
  return nodes;
}

function placeRelationshipMap(nodes: LaidOutNode[], width: number, height: number) {
  // Scattered but deterministic positions so the map is reproducible.
  const cols = Math.ceil(Math.sqrt(nodes.length));
  const cellW = width / cols;
  const cellH = height / Math.ceil(nodes.length / cols);
  nodes.forEach((node, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    node.x = col * cellW + cellW / 2;
    node.y = row * cellH + cellH / 2;
  });
  return nodes;
}

function bounds(nodes: LaidOutNode[]): { width: number; height: number } {
  if (nodes.length === 0) return { width: 700, height: 500 };
  const minX = Math.min(...nodes.map((n) => n.x));
  const maxX = Math.max(...nodes.map((n) => n.x));
  const minY = Math.min(...nodes.map((n) => n.y));
  const maxY = Math.max(...nodes.map((n) => n.y));
  const pad = 80;
  return {
    width: Math.max(700, maxX - minX + pad * 2),
    height: Math.max(500, maxY - minY + pad * 2),
  };
}

export function layout(plan: EncodedPlan): LayoutResult {
  const { structure, nodes, edges, title, palette } = plan;

  // Give every node a starting position so bounds are defined.
  const laidOut: LaidOutNode[] = nodes.map((n) => ({ ...n, x: 0, y: 0 }));

  switch (structure) {
    case "concept-map": {
      placeRadial(laidOut, { x: 400, y: 300 }, 170);
      break;
    }
    case "process": {
      placeProcess(laidOut, 60, 260);
      break;
    }
    case "comparison": {
      placeComparison(laidOut, 120, 520, 80);
      break;
    }
    case "hierarchy": {
      placeHierarchy(laidOut, 80, 80);
      break;
    }
    case "illustration": {
      placeIllustration(laidOut, { x: 400, y: 300 }, 150);
      break;
    }
    case "timeline": {
      placeTimeline(laidOut, 80, 300, 160);
      break;
    }
    case "relationship-map": {
      const { width, height } = bounds(laidOut);
      placeRelationshipMap(laidOut, width, height);
      break;
    }
  }

  // Normalise so nothing is negative and fits a comfortable canvas.
  const { width, height } = bounds(laidOut);
  const offsetX = 60;
  const offsetY = 60;
  for (const node of laidOut) {
    node.x += offsetX;
    node.y += offsetY;
  }

  return {
    structure,
    title,
    nodes: laidOut,
    edges,
    width: width + offsetX * 2,
    height: height + offsetY * 2,
    palette,
  };
}
