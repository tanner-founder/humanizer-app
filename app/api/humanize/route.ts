import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { humanize, type HumanizeOptions } from "@/lib/humanize";

export async function POST(request: NextRequest) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OPENAI_API_KEY is not set. Add it in Vercel Environment Variables." },
      { status: 500 }
    );
  }

  let body: {
    draft?: string;
    notes?: string;
    voice?: string;
    humanDial?: number;
    keepLengthSimilar?: boolean;
    makeMoreConcise?: boolean;
    addSpecificity?: boolean;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const draft = (body.draft ?? "").trim();
  if (!draft) {
    return NextResponse.json(
      { error: "Please provide a draft to humanize." },
      { status: 400 }
    );
  }

  const options: HumanizeOptions = {
    notes: body.notes,
    voice: body.voice,
    humanDial: body.humanDial,
    keepLengthSimilar: body.keepLengthSimilar,
    makeMoreConcise: body.makeMoreConcise,
    addSpecificity: body.addSpecificity,
  };

  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  try {
    const openai = new OpenAI({ apiKey });
    const output = await humanize(openai, draft, options, model);
    return NextResponse.json({ output });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected server error while calling the model.";
    return NextResponse.json(
      { error: `Humanize request failed: ${message}` },
      { status: 500 }
    );
  }
}
