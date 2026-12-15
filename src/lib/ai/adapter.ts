import { MockAIProvider } from "@/lib/ai/mock-provider";
import {
  AIProvider,
  type AIAnalysisRequest,
  type AIAnalysisResult,
  type AIModelId,
} from "@/lib/ai/provider";
import type { AIFact, AIFactType } from "@/lib/db";

/**
 * Selects the AI provider.
 *
 * Priority order:
 * 1. Nemotron AI Provider (NVIDIA hosted API) — if NVIDIA_API_KEY is set
 * 2. Real AI Provider (custom endpoint) — if VISUALSTUDY_AI_API_KEY is set
 * 3. Mock AI Provider — used when no real key is configured; clearly labelled
 *    so output is never mistaken for real AI output.
 *
 * API keys are read only on the server and are never exposed to the frontend.
 */

/**
 * NVIDIA Nemotron Real Provider.
 *
 * Uses the NVIDIA hosted API at https://integrate.api.nvidia.com/v1
 * with the chat/completions endpoint. The model ID is configurable via
 * the NVIDIA_MODEL environment variable (defaults to
 * nvidia/nemotron-3.5-lightning-30b-a3b).
 *
 * API key is read from NVIDIA_API_KEY env var on the server only.
 */
export class NemotronAIProvider implements AIProvider {
  readonly name = "Nemotron AI Provider";
  readonly isMock = false;

  private readonly endpoint: string;
  private readonly apiKey: string | undefined;
  private readonly model: AIModelId;

  constructor() {
    this.endpoint = "https://integrate.api.nvidia.com/v1";
    this.model =
      typeof process !== "undefined" &&
      process.env.NVIDIA_MODEL != null
        ? process.env.NVIDIA_MODEL
        : "nvidia/nemotron-3.5-lightning-30b-a3b";
    this.apiKey =
      typeof process !== "undefined" && process.env.NVIDIA_API_KEY
        ? process.env.NVIDIA_API_KEY
        : undefined;
  }

  isConfigured(): boolean {
    return Boolean(this.endpoint && this.apiKey && this.model);
  }

  async analyze(request: AIAnalysisRequest): Promise<AIAnalysisResult> {
    if (!this.isConfigured()) {
      throw new Error("Nemotron AI provider is not configured");
    }

    const response = await fetch(`${this.endpoint}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          {
            role: "system",
            content:
              "You are a helpful AI assistant for VisualStudy, a local-first educational app. " +
              "Extract textbook facts, definitions, terminology, examples and relationships " +
              "from the provided chapter text. Preserve exact CBSE terminology and all " +
              "source references (page numbers, paragraph references). Return structured " +
              "data compatible with the existing AIFact schema. Do not invent or modify " +
              "source references. Be thorough and include even minor testable details.",
          },
          {
            role: "user",
            content:
              `Chapter: ${request.title}\n\n` +
              request.pages
                .map(
                  (p) =>
                    `Page ${p.pageNumber}:\n${p.textContent}\n`
                )
                .join("\n"),
          },
        ],
        temperature: 0.2,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      const errTxt = await response.text();
      throw new Error(
        `Nemotron API responded ${response.status}: ${errTxt}`
      );
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    const content =
      data?.choices?.[0]?.message?.content || "{}";
    let parsed: { facts?: Array<{ type?: string; text?: string; pageNumber?: number; sectionReference?: string; sourceText?: string }> };
    try {
      parsed = JSON.parse(content);
    } catch {
      parsed = {};
    }

    // Extract facts from the structured output, preserving source references
    const facts: AIFact[] = (parsed.facts ?? []).map(
      (f: { type?: string; text?: string; pageNumber?: number; sectionReference?: string; sourceText?: string }, index: number) => ({
      id: `${request.chapterId}-nemotron-${index}`,
      type: (f.type ?? "fact") as AIFactType,
      text: f.text ?? "",
      pageNumber: f.pageNumber ?? request.pages[0]?.pageNumber ?? 0,
      sectionReference: f.sectionReference,
      sourceText: f.sourceText,
    }));

    return { provider: this.name, facts };
  }
}

/**
 * Real AI Provider (custom endpoint).
 *
 * Uses a custom AI endpoint configured via the
 * `VISUALSTUDY_AI_ENDPOINT` and `VISUALSTUDY_AI_API_KEY` environment variables.
 * Kept for backward compatibility.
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

  // Try Nemotron first if configured
  const nemotron = new NemotronAIProvider();
  if (nemotron.isConfigured()) {
    cachedProvider = nemotron;
    return cachedProvider;
  }

  // Fall back to real provider if configured
  const real = new RealAIProvider();
  if (real.isConfigured()) {
    cachedProvider = real;
    return cachedProvider;
  }

  // Fall back to mock provider
  cachedProvider = new MockAIProvider();
  return cachedProvider;
}

export function isMockProvider(): boolean {
  return (
    !(new NemotronAIProvider().isConfigured()) &&
    !(new RealAIProvider().isConfigured())
  );
}