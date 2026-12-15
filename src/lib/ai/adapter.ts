import { MockAIProvider } from "@/lib/ai/mock-provider";
import {
  AIProvider,
  type AIAnalysisRequest,
  type AIAnalysisResult,
} from "@/lib/ai/provider";
import type { AIFact, AIFactType } from "@/lib/db";

/**
 * Selects the AI provider.
 *
 * A real provider is only used when `VISUALSTUDY_AI_API_KEY` is configured on
 * the server. Otherwise the clearly-labelled MockAIProvider is used so mock
 * output is never mistaken for real AI output. API keys are read only on the
 * server and are never exposed to the frontend.
 */

export class RealAIProvider implements AIProvider {
  readonly name = "Real AI Provider";
  readonly isMock = false;

  private readonly endpoint: string | undefined;
  private readonly apiKey: string | undefined;

  constructor() {
    // Server-side only: these environment variables are never sent to the client.
    this.endpoint =
      typeof process !== "undefined" && process.env.VISUALSTUDY_AI_ENDPOINT
        ? process.env.VISUALSTUDY_AI_ENDPOINT
        : undefined;
    this.apiKey =
      typeof process !== "undefined" && process.env.VISUALSTUDY_AI_API_KEY
        ? process.env.VISUALSTUDY_AI_API_KEY
        : undefined;
  }

  isConfigured(): boolean {
    return Boolean(this.endpoint && this.apiKey);
  }

  async analyze(request: AIAnalysisRequest): Promise<AIAnalysisResult> {
    if (!this.isConfigured()) {
      throw new Error("Real AI provider is not configured");
    }

    const response = await fetch(this.endpoint!, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: "visual-study-analysis",
        input: request,
      }),
    });

    if (!response.ok) {
      throw new Error(`AI provider responded ${response.status}`);
    }

    const data = (await response.json()) as { facts?: AIFactLike[] };
    const facts: AIFact[] = (data.facts ?? []).map((f, index) => ({
      id: `${request.chapterId}-real-${index}`,
      type: (f.type ?? "fact") as AIFactType,
      text: f.text ?? "",
      pageNumber: f.pageNumber ?? 0,
      sectionReference: f.sectionReference,
      sourceText: f.sourceText,
    }));

    return { provider: this.name, facts };
  }
}

type AIFactLike = {
  type?: string;
  text?: string;
  pageNumber?: number;
  sectionReference?: string;
  sourceText?: string;
};

let cachedProvider: AIProvider | null = null;

export function getProvider(): AIProvider {
  if (cachedProvider) return cachedProvider;
  const real = new RealAIProvider();
  cachedProvider = real.isConfigured() ? real : new MockAIProvider();
  return cachedProvider;
}

export function isMockProvider(): boolean {
  return !new RealAIProvider().isConfigured();
}
