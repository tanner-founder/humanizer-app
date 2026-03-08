import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const VOICE_INSTRUCTIONS: Record<string, string> = {
  me: "Rewrite in my natural voice: clear, direct, a bit casual.",
  casual: "Rewrite to sound more casual and conversational.",
  professional: "Rewrite to sound more professional and polished.",
  persuasive: "Rewrite to sound more persuasive and compelling.",
  warm: "Rewrite to sound warmer and more approachable.",
};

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

  const notes = (body.notes ?? "").trim();
  const voice = body.voice ?? "me";
  const humanDial = Math.min(5, Math.max(1, Number(body.humanDial) || 3));
  const keepLengthSimilar = body.keepLengthSimilar !== false;
  const makeMoreConcise = Boolean(body.makeMoreConcise);
  const addSpecificity = body.addSpecificity !== false;

  const voiceInstruction = VOICE_INSTRUCTIONS[voice] ?? VOICE_INSTRUCTIONS.me;
  const strength =
    humanDial === 1
      ? "Make only light edits (word choice, small flow tweaks)."
      : humanDial <= 3
        ? "Rewrite for better flow and natural phrasing while keeping the same structure."
        : "Do a stronger rewrite: same meaning and facts, but noticeably more human and varied.";
  const lengthInstruction = keepLengthSimilar
    ? "Keep the overall length similar to the original."
    : "Length can vary if it improves readability.";
  const conciseInstruction = makeMoreConcise
    ? " Make it more concise where possible."
    : "";
  const specificityInstruction = addSpecificity
    ? " Add specificity where it fits (without inventing facts). If something is unknown, use a TODO placeholder."
    : "";

  const systemContent = [
    "You are a skilled editor. Your job is to humanize AI-written or stiff text: make it sound natural, varied, and like a real person wrote it.",
    voiceInstruction,
    strength,
    lengthInstruction + conciseInstruction + specificityInstruction,
    "Requirements: Preserve meaning and factual boundaries. Keep concise and concrete, avoid filler. Use natural, non-repetitive sentence patterns.",
  ].join("\n");

  const userParts = [
    `Draft to humanize:\n\n${draft}`,
    notes ? `\n\nAuthor notes / facts to consider:\n${notes}` : "\n\nNo personal notes provided.",
  ];
  const userContent = userParts.join("");

  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  try {
    const openai = new OpenAI({ apiKey });
    const completion = await openai.chat.completions.create({
      model,
      temperature: 0.7,
      messages: [
        { role: "system", content: systemContent },
        { role: "user", content: userContent },
      ],
    });

    const output = completion.choices[0]?.message?.content?.trim();
    if (!output) {
      return NextResponse.json(
        { error: "Model returned an empty response. Try again." },
        { status: 502 }
      );
    }

    return NextResponse.json({ output });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected server error while calling the model.";
    return NextResponse.json(
      { error: `Humanize request failed: ${message}` },
      { status: 500 }
    );
  }
}
