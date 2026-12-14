import type { Page } from "@/lib/db";
import { computeStats } from "@/lib/db";

/**
 * Browser-based PDF text extraction using pdf.js.
 *
 * All processing happens in the browser. Uploaded PDF bytes never leave the
 * client; only the extracted text is stored locally in IndexedDB.
 *
 * The pdf.js worker is loaded from the same origin via the public copy of the
 * worker script so no user data is transmitted anywhere.
 */

const PDF_VERSION = "6.5.438";

let pdfjsLib: typeof import("pdfjs-dist/legacy/build/pdf.js") | null = null;

async function loadPdfjs() {
  if (pdfjsLib) return pdfjsLib;
  const mod = await import("pdfjs-dist/legacy/build/pdf.js");
  pdfjsLib = mod as typeof import("pdfjs-dist/legacy/build/pdf.js");

  // Configure the pdf.js worker so text extraction runs off the main thread.
  // The worker is served from the app origin (public folder copy bundled by
  // Next.js). Keep user documents local: only the worker library is fetched.
  // Serve the pdf.js worker from the app origin so uploaded PDF bytes never
  // leave the client. Only the worker library itself is fetched.
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.mjs";

  return pdfjsLib;
}

function countWords(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

export interface ExtractedPage {
  pageNumber: number;
  textContent: string;
  textExtracted: boolean;
  isScanned: boolean;
  extractionError?: string;
  wordCount: number;
}

export interface ExtractionResult {
  totalPages: number;
  pages: ExtractedPage[];
  stats: ReturnType<typeof computeStats> & { pages: ExtractedPage[] };
}

/**
 * Extract text page-by-page from a PDF File. Page numbers are preserved.
 * Scanned/image-only pages are detected when a page yields no extractable text.
 */
export async function extractPdfPages(file: File): Promise<ExtractionResult> {
  const lib = await loadPdfjs();
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await lib.getDocument({ data: arrayBuffer }).promise;
  const totalPages = pdf.numPages;

  const pages: ExtractedPage[] = [];

  for (let pageNumber = 1; pageNumber <= totalPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    let textContent = "";
    let isScanned = false;
    let extractionError: string | undefined;

    try {
      const textContentObj = await page.getTextContent();
      const items = textContentObj.items as Array<{ str?: string }>;
      textContent = items.map((item) => item.str ?? " ").join(" ");
      textContent = textContent.replace(/\s+/g, " ").trim();

      // A page with no text items is treated as scanned / image-only.
      if (!textContent) {
        isScanned = true;
      }
    } catch (err) {
      extractionError = err instanceof Error ? err.message : "Extraction failed";
      isScanned = true;
    }

    pages.push({
      pageNumber,
      textContent,
      textExtracted: !isScanned && !!textContent,
      isScanned,
      extractionError,
      wordCount: countWords(textContent),
    });

    // Release page resources to keep memory bounded for long chapters.
    (page as unknown as { cleanup?: () => void }).cleanup?.();
  }

  pdf.destroy?.();

  const stats = computeStats(
    pages.map((p) => ({
      ...p,
      chapterId: "",
      id: 0,
      createdAt: new Date(),
    }))
  );

  return {
    totalPages,
    pages,
    stats: { ...stats, pages },
  };
}

export async function renderPageToCanvas(
  file: File,
  pageNumber: number,
  canvas: HTMLCanvasElement,
  scale = 1.5
): Promise<void> {
  const lib = await loadPdfjs();
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await lib.getDocument({ data: arrayBuffer }).promise;
  try {
    const page = await pdf.getPage(pageNumber);
    const viewport = page.getViewport({ scale });
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const renderCtx = canvas.getContext("2d");
    if (!renderCtx) throw new Error("Canvas 2D context not available");
    await page.render({
      canvasContext: renderCtx,
      viewport,
    }).promise;
  } finally {
    pdf.destroy?.();
  }
}
