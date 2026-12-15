import { describe, it, expect } from "vitest";
import { encodeFacts } from "@/lib/visual/encoding";
import type { AIFact } from "@/lib/db";

const facts: AIFact[] = [
  {
    id: "f1",
    type: "concept",
    text: "Chemical reaction",
    pageNumber: 6,
    sectionReference: "1.1",
    sourceText: "A chemical reaction forms new substances.",
  },
  {
    id: "f2",
    type: "definition",
    text: "Combination reaction",
    pageNumber: 8,
    sectionReference: "1.2.1",
    sourceText: "Two or more substances combine to form a single new substance.",
  },
  {
    id: "f3",
    type: "example",
    text: "CaCO3 → CaO + CO2",
    pageNumber: 9,
    sectionReference: "1.2.2",
    sourceText: "Calcium carbonate decomposes on heating.",
  },
];

describe("encodeFacts", () => {
  it("produces a plan with nodes, edges, structure and palette", () => {
    const plan = encodeFacts(facts);

    expect(plan.nodes.length).toBe(3);
    expect(plan.edges.length).toBeGreaterThanOrEqual(0);
    expect([
      "concept-map",
      "process",
      "comparison",
      "hierarchy",
      "illustration",
      "timeline",
      "relationship-map",
    ]).toContain(plan.structure);
    expect(plan.palette.length).toBeGreaterThan(0);
  });

  it("preserves source references on nodes", () => {
    const plan = encodeFacts(facts);
    const node = plan.nodes[0];
    expect(node.sourcePage).toBe(6);
    expect(node.sourceSection).toBe("1.1");
    expect(typeof node.label).toBe("string");
    expect(typeof node.color).toBe("string");
  });

  it("respects maxNodes", () => {
    const plan = encodeFacts(facts, { maxNodes: 2 });
    expect(plan.nodes.length).toBe(2);
  });

  it("handles an empty fact list", () => {
    const plan = encodeFacts([]);
    expect(plan.nodes).toEqual([]);
    expect(plan.edges).toEqual([]);
  });
});
