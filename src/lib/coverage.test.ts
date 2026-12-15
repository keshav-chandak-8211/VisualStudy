import { describe, it, expect } from "vitest";
import { computeCoverage } from "@/lib/coverage";
import type { AIFact } from "@/lib/db";
import type { DiagramNodeData } from "@/lib/db";

const facts: AIFact[] = [
  {
    id: "f1",
    type: "definition",
    text: "Chemical reaction",
    pageNumber: 6,
    sectionReference: "1.1",
    sourceText: "A chemical reaction forms new substances.",
  },
  {
    id: "f2",
    type: "terminology",
    text: "Combination reaction",
    pageNumber: 8,
    sectionReference: "1.2.1",
    sourceText: "Two substances combine.",
  },
  {
    id: "f3",
    type: "example",
    text: "CaCO3 → CaO + CO2",
    pageNumber: 9,
    sectionReference: "1.2.2",
    sourceText: "Calcium carbonate decomposes.",
  },
];

const node = (label: string, type: string): DiagramNodeData => ({
  id: "n1",
  label,
  type,
  shape: "rect",
  size: "medium",
  color: "#059669",
  sourcePage: 1,
});

describe("computeCoverage", () => {
  it("reports 100% coverage when all facts are represented", () => {
    const nodes = facts.map((f) => node(f.text, f.type));
    const report = computeCoverage(facts, nodes);

    expect(report.totalFacts).toBe(3);
    expect(report.representedFacts).toBe(3);
    expect(report.missingFacts).toEqual([]);
    expect(report.coveragePercentage).toBe(100);
    expect(report.complete).toBe(true);
  });

  it("identifies missing facts", () => {
    const nodes = [node("Chemical reaction", "definition")];
    const report = computeCoverage(facts, nodes);

    expect(report.representedFacts).toBe(1);
    expect(report.missingFacts.length).toBe(2);
    expect(report.missingByType.terminology?.length).toBe(1);
    expect(report.missingByType.example?.length).toBe(1);
    expect(report.coveragePercentage).toBe(33);
    expect(report.complete).toBe(false);
  });

  it("matches case-insensitively and trims whitespace", () => {
    const nodes = [node("  chemical reaction  ", "definition")];
    const report = computeCoverage(facts, nodes);

    expect(report.representedFacts).toBe(1);
  });

  it("handles an empty fact list", () => {
    const report = computeCoverage([], []);

    expect(report.totalFacts).toBe(0);
    expect(report.coveragePercentage).toBe(0);
    expect(report.complete).toBe(true);
  });

  it("handles an empty diagram", () => {
    const report = computeCoverage(facts, []);

    expect(report.representedFacts).toBe(0);
    expect(report.missingFacts.length).toBe(3);
    expect(report.complete).toBe(false);
  });
});
