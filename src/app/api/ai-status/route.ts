import { NextResponse } from "next/server";
import { getProvider } from "@/lib/ai/adapter";

const DEFAULT_MODEL = "nvidia/nemotron-3.5-lightning-30b-a3b";

export async function GET() {
  const provider = getProvider();
  return NextResponse.json({
    provider: provider.name,
    isMock: provider.isMock,
    configured: !provider.isMock,
    model: process.env.NVIDIA_MODEL || DEFAULT_MODEL,
  });
}

export async function POST() {
  const provider = getProvider();

  if (provider.isMock) {
    return NextResponse.json(
      {
        success: false,
        message: "No real AI provider is configured. Add NVIDIA_API_KEY to the server environment and restart the app.",
        provider: provider.name,
      },
      { status: 503 }
    );
  }

  try {
    await provider.analyze({
      chapterId: "00000000-0000-4000-8000-000000000001",
      title: "VisualStudy connection test",
      pages: [
        {
          pageNumber: 1,
          textContent: "Connection test. Return one short fact confirming the request was received.",
        },
      ],
    });

    return NextResponse.json({
      success: true,
      message: "The configured AI provider responded successfully.",
      provider: provider.name,
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: "The AI provider could not complete the test request. Check the server key, model availability, and provider limits.",
        provider: provider.name,
      },
      { status: 502 }
    );
  }
}
