import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { humanize, type HumanizeOptions } from "@/lib/humanize";

export async function POST(request: NextRequest) {
  try {
    return await handleCompleteAndHumanize(request);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected server error.";
    return NextResponse.json(
      { error: `Complete & humanize failed: ${message}` },
      { status: 500 }
    );
  }
}

async function handleCompleteAndHumanize(request: NextRequest) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OPENAI_API_KEY is not set. Add it in Vercel Environment Variables." },
      { status: 500 }
    );
  }

  let body: {
    assignment?: string;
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

  const assignment = (body.assignment ?? "").trim();
  if (!assignment) {
    return NextResponse.json(
      { error: "Please provide an assignment to complete." },
      { status: 400 }
    );
  }

  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  const openai = new OpenAI({ apiKey });

  try {
    // Step 1: Complete the assignment in a human-like way from the start (fewer AI tells to fix later)
    const completionResponse = await openai.chat.completions.create({
      model,
      temperature: 0.82,
      messages: [
        {
          role: "system",
          content: [
            "Complete the assignment fully and thoroughly. Write as a capable human would: natural, varied sentence lengths (mix short and long), contractions where natural, direct language.",
            "Never use: 'Furthermore,' 'Moreover,' 'In conclusion,' 'It is important to note,' 'delve,' 'crucial,' 'utilize,' 'leverage,' 'facilitate,' 'holistic,' 'nuanced,' 'in today's world,' or similar AI-sounding phrases.",
            "Return only the completed work (essay, answers, report, etc.). No meta-commentary, no 'Here is your assignment,' no disclaimers. Match the format requested. Be accurate and substantive.",
          ].join(" "),
        },
        { role: "user", content: assignment },
      ],
    });

    const completedText = completionResponse.choices[0]?.message?.content?.trim();
    if (!completedText) {
      return NextResponse.json(
        { error: "Model returned an empty completion. Try again." },
        { status: 502 }
      );
    }

    // Step 2: Humanize the completed text (default to max strength + second pass for zero AI detection)
    const humanizeOptions: HumanizeOptions = {
      notes: body.notes,
      voice: body.voice,
      humanDial: body.humanDial ?? 5,
      keepLengthSimilar: body.keepLengthSimilar,
      makeMoreConcise: body.makeMoreConcise,
      addSpecificity: body.addSpecificity,
    };

    const output = await humanize(openai, completedText, humanizeOptions, model);
    return NextResponse.json({ output });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected server error.";
    return NextResponse.json(
      { error: `Complete & humanize failed: ${message}` },
      { status: 500 }
    );
  }
}
