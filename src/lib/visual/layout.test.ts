import { describe, it, expect } from "vitest";
import { encodeFacts } from "@/lib/visual/encoding";
import { layout } from "@/lib/visual/layout";
import type { AIFact } from "@/lib/db";

const facts: AIFact[] = [
  {
    id: "f1",
    type: "concept",
    text: "Photosynthesis",
    pageNumber: 97,
    sourceText: "Plants make food using sunlight.",
  },
  {
    id: "f2",
    type: "definition",
    text: "Autotrophic nutrition",
    pageNumber: 97,
    sourceText: "Organisms make their own food.",
  },
  {
    id: "f3",
    type: "fact",
    text: "Chlorophyll is essential",
    pageNumber: 98,
    sourceText: "Only green parts photosynthesise.",
  },
];

describe("layout", () => {
  it("positions every node within canvas bounds", () => {
    const plan = encodeFacts(facts, { preferredStructure: "hierarchy" });
    const result = layout(plan);

    expect(result.nodes.length).toBe(plan.nodes.length);
    for (const node of result.nodes) {
      expect(node.x).toBeGreaterThanOrEqual(0);
      expect(node.y).toBeGreaterThanOrEqual(0);
      expect(node.x).toBeLessThan(result.width);
      expect(node.y).toBeLessThan(result.height);
    }
    expect(result.width).toBeGreaterThan(0);
    expect(result.height).toBeGreaterThan(0);
  });

  it("produces different structures with different arrangements", () => {
    const concept = layout(
      encodeFacts(facts, { preferredStructure: "concept-map" })
    );
    const process = layout(encodeFacts(facts, { preferredStructure: "process" }));

    expect(concept.structure).toBe("concept-map");
    expect(process.structure).toBe("process");
    // The same facts should lay out differently per structure.
    expect(
      concept.nodes.map((n) => `${n.x},${n.y}`).join("|")
    ).not.toEqual(process.nodes.map((n) => `${n.x},${n.y}`).join("|"));
  });
});
