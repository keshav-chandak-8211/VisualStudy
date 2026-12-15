import { describe, it, expect } from "vitest";
import { blankStats, computeStats } from "@/lib/db";
import type { Page } from "@/lib/db";

describe("blankStats", () => {
  it("returns zeroed stats", () => {
    const stats = blankStats();
    expect(stats).toEqual({
      totalPages: 0,
      extractedPages: 0,
      scannedPages: 0,
      errorPages: 0,
      totalWords: 0,
    });
  });
});

describe("computeStats", () => {
  const page = (overrides: Partial<Page> = {}): Page => ({
    id: "00000000-0000-0000-0000-000000000000",
    chapterId: "c1",
    pageNumber: 1,
    textContent: "some text",
    textExtracted: true,
    isScanned: false,
    wordCount: 2,
    createdAt: new Date(),
    ...overrides,
  });

  it("counts extracted and scanned pages correctly", () => {
    const pages = [
      page({ pageNumber: 1, textExtracted: true, isScanned: false, wordCount: 10 }),
      page({ pageNumber: 2, textExtracted: true, isScanned: false, wordCount: 5 }),
      page({ pageNumber: 3, textExtracted: false, isScanned: true, wordCount: 0 }),
      page({ pageNumber: 4, textExtracted: false, isScanned: false, wordCount: 0 }),
    ];

    const stats = computeStats(pages);

    expect(stats.totalPages).toBe(4);
    expect(stats.extractedPages).toBe(2);
    expect(stats.scannedPages).toBe(1);
    expect(stats.errorPages).toBe(1);
    expect(stats.totalWords).toBe(15);
  });

  it("handles an empty list", () => {
    const stats = computeStats([]);
    expect(stats).toEqual(blankStats());
  });
});
