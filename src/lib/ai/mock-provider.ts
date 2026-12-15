import { AIProvider, type AIAnalysisRequest, type AIAnalysisResult } from "@/lib/ai/provider";
import type { AIFact, AIFactType } from "@/lib/db";

/**
 * Mock AI provider.
 *
 * Used when no real AI provider API key is configured. It derives facts
 * deterministically from the already-extracted chapter text (it does not
 * invent textbook content) and is clearly labelled as mock so it is never
 * mistaken for real AI output.
 */

export class MockAIProvider implements AIProvider {
  readonly name = "Mock AI Provider";
  readonly isMock = true;

  async analyze(request: AIAnalysisRequest): Promise<AIAnalysisResult> {
    const facts: AIFact[] = [];

    for (const page of request.pages) {
      const sentences = this.splitSentences(page.textContent);
      let paragraphIndex = 0;

      for (const sentence of sentences) {
        const trimmed = sentence.trim();
        if (!trimmed) continue;
        paragraphIndex += 1;

        const type = this.classify(trimmed);
        const fact: AIFact = {
          id: `${request.chapterId}-p${page.pageNumber}-para${paragraphIndex}`,
          type,
          text: trimmed,
          pageNumber: page.pageNumber,
          sectionReference: `Page ${page.pageNumber}, paragraph ${paragraphIndex}`,
          sourceText: trimmed,
        };
        facts.push(fact);
      }
    }

    return {
      provider: this.name,
      facts,
    };
  }

  private splitSentences(text: string): string[] {
    return text
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
  }

  private classify(sentence: string): AIFactType {
    const lower = sentence.toLowerCase();
    if (
      lower.includes("is defined as") ||
      lower.includes("refers to") ||
      lower.includes("means ") ||
      lower.includes("definition")
    ) {
      return "definition";
    }
    if (lower.includes("example") || lower.includes("for instance") || lower.includes("such as")) {
      return "example";
    }
    if (
      lower.includes("causes") ||
      lower.includes("leads to") ||
      lower.includes("results in") ||
      lower.includes("because")
    ) {
      return "relationship";
    }
    // Heuristic: capitalized multi-word terms are likely terminology.
    const capitalizedTerms = sentence.match(/\b[A-Z][a-z]+(?:\s[A-Z][a-z]+)+\b/g);
    if (capitalizedTerms && capitalizedTerms.length > 0) {
      return "terminology";
    }
    return "fact";
  }
}
