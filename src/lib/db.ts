import { Dexie, Table } from "dexie";

export type ChapterStatus = "extracting" | "extracted" | "error";

export interface Chapter {
  id: string;
  title: string;
  subject: string;
  fileName: string;
  fileSize: number;
  totalPages: number;
  status: ChapterStatus;
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
  // Statistics populated by AI analysis and diagram operations
  topicCount?: number;
  definitionCount?: number;
  factCount?: number;
  diagramCount?: number;
}

export interface Page {
  id: string;
  chapterId: string;
  pageNumber: number;
  textContent: string;
  textExtracted: boolean;
  isScanned: boolean;
  extractionError?: string;
  wordCount: number;
  createdAt: Date;
}

export interface ExtractionStats {
  totalPages: number;
  extractedPages: number;
  scannedPages: number;
  errorPages: number;
  totalWords: number;
}

export type AIProviderKind = "mock" | "real";

export type AIFactType =
  | "definition"
  | "terminology"
  | "fact"
  | "example"
  | "concept"
  | "relationship";

export interface AIFact {
  id: string;
  type: AIFactType;
  text: string;
  pageNumber: number;
  sectionReference?: string;
  sourceText?: string;
}

export interface Analysis {
  id: string;
  chapterId: string;
  provider: AIProviderKind;
  status: "pending" | "completed" | "error";
  facts: AIFact[];
  createdAt: Date;
  updatedAt: Date;
  errorMessage?: string;
}

export interface DiagramNodeData {
  id: string;
  label: string;
  type: string;
  shape: string;
  size: string;
  color: string;
  sourcePage: number;
  sourceSection?: string;
  sourceText?: string;
  position?: { x: number; y: number };
}

export interface DiagramEdgeData {
  id: string;
  source: string;
  target: string;
  label?: string;
  style: string;
  color: string;
}

export interface Diagram {
  id: string;
  chapterId: string;
  title: string;
  structure: string;
  nodes: DiagramNodeData[];
  edges: DiagramEdgeData[];
  isOriginal: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class VisualStudyDB extends Dexie {
  chapters!: Table<Chapter, string>;
  pages!: Table<Page, string>;
  analyses!: Table<Analysis, string>;
  diagrams!: Table<Diagram, string>;

  constructor() {
    super("VisualStudyDB");
    this.version(1).stores({
      chapters: "id, title, subject, status, createdAt, updatedAt",
      pages: "id, chapterId, pageNumber",
    });
    // Version 2 adds AI analysis results, preserving original extracted text
    // separately from AI-generated analysis. Migration runs automatically for
    // existing databases; new databases are created at version 2.
    this.version(2).stores({
      chapters: "id, title, subject, status, createdAt, updatedAt",
      pages: "id, chapterId, pageNumber",
      analyses: "id, chapterId, provider, status, createdAt",
    });
    // Version 3 adds autosaved diagrams (user-edited and original AI-generated).
    this.version(3).stores({
      chapters: "id, title, subject, status, createdAt, updatedAt",
      pages: "id, chapterId, pageNumber",
      analyses: "id, chapterId, provider, status, createdAt",
      diagrams: "id, chapterId, isOriginal, updatedAt",
    });
    // Version 4 adds per-chapter statistics and forgotten concepts tracking.
    this.version(4).stores({
      chapters: "id, title, subject, status, createdAt, updatedAt, topicCount, definitionCount, factCount, diagramCount",
      forgottenConcepts: "id, chapterId, topic, expectedAnswer, sourceRef, timesPractised, lastPractised, timesFailed, lastFailed",
    });
  }
}

export function blankDiagram(input: {
  chapterId: string;
  title: string;
  structure: string;
  nodes: DiagramNodeData[];
  edges: DiagramEdgeData[];
}): Diagram {
  const now = new Date();
  return {
    id: crypto.randomUUID(),
    chapterId: input.chapterId,
    title: input.title,
    structure: input.structure,
    nodes: input.nodes,
    edges: input.edges,
    isOriginal: true,
    createdAt: now,
    updatedAt: now,
  };
}

export async function saveDiagram(diagram: Diagram): Promise<Diagram> {
  const now = new Date();
  const stored = {
    ...diagram,
    updatedAt: now,
  };
  await db.diagrams.put(stored);
  return stored;
}

export async function getDiagramsForChapter(
  chapterId: string
): Promise<Diagram[]> {
  return db.diagrams.where("chapterId").equals(chapterId).toArray();
}

export async function getDiagram(id: string): Promise<Diagram | null> {
  const existing = await db.diagrams.get(id);
  return existing ?? null;
}

export const db = new VisualStudyDB();

export function blankStats(): ExtractionStats {
  return {
    totalPages: 0,
    extractedPages: 0,
    scannedPages: 0,
    errorPages: 0,
    totalWords: 0,
  };
}

export function computeStats(pages: Page[]): ExtractionStats {
  const totalWords = pages.reduce(
    (sum, p) => sum + (p.textExtracted ? p.wordCount : 0),
    0
  );
  return {
    totalPages: pages.length,
    extractedPages: pages.filter((p) => p.textExtracted && !p.isScanned).length,
    scannedPages: pages.filter((p) => p.isScanned).length,
    errorPages: pages.filter((p) => !p.textExtracted && !p.isScanned).length,
    totalWords,
  };
}

/** Compute per-chapter overview statistics from stored analyses and diagrams. */
export function computeChapterOverview(
  chapterId: string,
  analyses: Analysis[],
  diagrams: Diagram[],
  allPages: Page[]
): {
  topicCount: number;
  definitionCount: number;
  factCount: number;
  diagramCount: number;
  recalledTopics: string[];
} {
  // Count facts by type from analyses
  let topicCount = 0;
  let definitionCount = 0;
  let factCount = 0;

  for (const analysis of analyses) {
    for (const fact of analysis.facts) {
      factCount += 1;
      if (fact.type === "definition") {
        definitionCount += 1;
      }
      if (fact.type === "concept" || fact.type === "terminology") {
        topicCount += 1;
      }
    }
  }

  // Count diagrams
  const diagramCount = diagrams.filter((d) => d.chapterId === chapterId).length;

  // Recall topics from progress (forgotten concepts)
  // We'll return an empty array; the forgotten concepts table
  // will be populated by M7/M9 integration.
  const recalledTopics: string[] = [];

  return { topicCount, definitionCount, factCount, diagramCount, recalledTopics };
}

export async function saveAnalysis(input: {
  chapterId: string;
  provider: AIProviderKind;
  facts: AIFact[];
}): Promise<Analysis> {
  const now = new Date();
  const existing = await db.analyses.where("chapterId").equals(input.chapterId).first();
  const analysis: Analysis = {
    id: existing?.id ?? crypto.randomUUID(),
    chapterId: input.chapterId,
    provider: input.provider,
    status: "completed",
    facts: input.facts,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await db.analyses.put(analysis);
  return analysis;
}

export async function getAnalysis(chapterId: string): Promise<Analysis | null> {
  const existing = await db.analyses
    .where("chapterId")
    .equals(chapterId)
    .first();
  return existing ?? null;
}
