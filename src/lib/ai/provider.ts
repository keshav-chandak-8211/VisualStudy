import type { AIFact } from "@/lib/db";

/**
 * Provider-independent AI analysis adapter interface.
 *
 * VisualStudy keeps all user documents and diagrams local. The only data that
 * may leave the browser is the extracted chapter text, and only when the user
 * runs AI analysis against a configured provider. The provider and API key are
 * handled exclusively on the server; the frontend never sees a key.
 */

export interface AIAnalysisRequest {
  chapterId: string;
  title: string;
  pages: Array<{
    pageNumber: number;
    textContent: string;
  }>;
}

export interface AIAnalysisResult {
  provider: string;
  facts: AIFact[];
}

export interface AIProvider {
  readonly name: string;
  readonly isMock: boolean;
  analyze(request: AIAnalysisRequest): Promise<AIAnalysisResult>;
}

export type AIModelId = "nvidia/nemotron-3.5-lightning-30b-a3b" | string;
