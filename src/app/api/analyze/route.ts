import { NextResponse } from "next/server";
import { z } from "zod";
import { getProvider } from "@/lib/ai/adapter";
import type { AIFact } from "@/lib/db";

const PageSchema = z.object({
  pageNumber: z.number().int().nonnegative(),
  textContent: z.string(),
});

const AnalyzeRequestSchema = z.object({
  chapterId: z.string().uuid(),
  title: z.string().min(1),
  pages: z.array(PageSchema).min(1),
});

type AnalyzeResponse = {
  provider: string;
  isMock: boolean;
  facts: AIFact[];
};

type ErrorResponse = { error: string; issues?: z.ZodIssue[] };

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const parsed = AnalyzeRequestSchema.parse(body);

    const provider = getProvider();
    const result = await provider.analyze({
      chapterId: parsed.chapterId,
      title: parsed.title,
      pages: parsed.pages.map((p) => ({ pageNumber: p.pageNumber, textContent: p.textContent })),
    });

    const response: AnalyzeResponse = {
      provider: result.provider,
      isMock: provider.isMock,
      facts: result.facts,
    };
    return NextResponse.json(response);
  } catch (err) {
    if (err instanceof z.ZodError) {
      const response: ErrorResponse = {
        error: "Invalid request",
        issues: err.issues,
      };
      return NextResponse.json(response, { status: 400 });
    }
    const response: ErrorResponse = {
      error: err instanceof Error ? err.message : "Analysis failed",
    };
    return NextResponse.json(response, { status: 500 });
  }
}
