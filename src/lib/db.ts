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
}

export interface Page {
  id: number;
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

export class VisualStudyDB extends Dexie {
  chapters!: Table<Chapter, string>;
  pages!: Table<Page, number>;

  constructor() {
    super("VisualStudyDB");
    this.version(1).stores({
      chapters: "id, title, subject, status, createdAt, updatedAt",
      pages: "++id, chapterId, pageNumber",
    });
  }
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
