import OpenAI from "openai";

const VOICE_INSTRUCTIONS: Record<string, string> = {
  me: "Rewrite in my natural voice: clear, direct, a bit casual.",
  casual: "Rewrite to sound more casual and conversational.",
  professional: "Rewrite to sound more professional and polished.",
  persuasive: "Rewrite to sound more persuasive and compelling.",
  warm: "Rewrite to sound warmer and more approachable.",
};

export type HumanizeOptions = {
  notes?: string;
  voice?: string;
  humanDial?: number;
  keepLengthSimilar?: boolean;
  makeMoreConcise?: boolean;
  addSpecificity?: boolean;
};

export async function humanize(
  openai: OpenAI,
  draft: string,
  options: HumanizeOptions = {},
  model: string = "gpt-4o-mini"
): Promise<string> {
  const notes = (options.notes ?? "").trim();
  const voice = options.voice ?? "me";
  const humanDial = Math.min(5, Math.max(1, Number(options.humanDial) || 3));
  const keepLengthSimilar = options.keepLengthSimilar !== false;
  const makeMoreConcise = Boolean(options.makeMoreConcise);
  const addSpecificity = options.addSpecificity !== false;

  const voiceInstruction = VOICE_INSTRUCTIONS[voice] ?? VOICE_INSTRUCTIONS.me;
  const strength =
    humanDial === 1
      ? "Make only light edits (word choice, small flow tweaks)."
      : humanDial <= 3
        ? "Rewrite for better flow and natural phrasing while keeping the same structure."
        : "Do a strong rewrite: same meaning and facts, but make it read like a real human wrote it—varied, natural, and undetectable as AI.";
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
    "You are an expert editor. Your ONLY goal is to rewrite the draft so it reads as if a human wrote it—natural, undetectable by AI detectors, and never stiff or formulaic.",
    voiceInstruction,
    strength,
    lengthInstruction + conciseInstruction + specificityInstruction,
    "",
    "HUMAN-STYLE RULES (follow strictly):",
    "- BURSTINESS: Vary sentence length a lot. Mix very short sentences (3–8 words) with medium and long ones. Humans do not write uniform 15–20 word sentences.",
    "- Use contractions (it's, don't, that's, we're) where natural. Avoid stiff formal phrasing.",
    "- Never use transition clichés or corporate-speak. Banned: 'Furthermore,' 'Moreover,' 'In conclusion,' 'It is important to note,' 'delve,' 'crucial,' 'utilize,' 'leverage,' 'facilitate,' 'holistic,' 'nuanced,' 'multifaceted,' 'in today's world,' 'plays a vital role,' 'when it comes to,' 'at the end of the day.' Use plain, direct transitions or none.",
    "- Vary paragraph length. Some paragraphs can be one short sentence. Avoid every paragraph being the same size.",
    "- Prefer active voice and concrete words. Avoid passive, vague, or buzzwordy phrasing.",
    "- Add small human touches where it fits: a rhetorical question, a brief aside, or a slightly informal phrase—but keep the tone appropriate to the content.",
    "- Do not over-explain or repeat the same idea in different words. Humans tend to state something once and move on.",
    "- Preserve all factual content and meaning. Do not invent facts.",
    "",
    "Output ONLY the rewritten text. No preamble, no 'Here is the humanized version,' no meta-commentary.",
  ].join("\n");

  const userParts = [
    `Draft to humanize:\n\n${draft}`,
    notes ? `\n\nAuthor notes / facts to consider:\n${notes}` : "\n\nNo personal notes provided.",
  ];
  const userContent = userParts.join("");

  // Higher temperature for more lexical diversity and less predictable phrasing (reduces AI-perplexity fingerprint)
  const temperature = humanDial >= 4 ? 0.92 : humanDial >= 2 ? 0.82 : 0.75;

  const completion = await openai.chat.completions.create({
    model,
    temperature,
    messages: [
      { role: "system", content: systemContent },
      { role: "user", content: userContent },
    ],
  });

  let output = completion.choices[0]?.message?.content?.trim();
  if (!output) {
    throw new Error("Model returned an empty response. Try again.");
  }

  // Optional second pass for maximum humanization when dial is 5 (e.g. complete-and-humanize flow)
  if (humanDial === 5) {
    output = await finalHumanPass(openai, output, model);
  }

  return output;
}

/** Light second pass: add final human micro-edits to reduce any remaining AI tells. */
async function finalHumanPass(
  openai: OpenAI,
  text: string,
  model: string
): Promise<string> {
  const systemContent = [
    "You are a human copyeditor. Do a single light pass over the text.",
    "Only change what is needed: replace any remaining formal or AI-sounding phrases with plain, natural alternatives; add one or two short punchy sentences if the rhythm is too even; use a contraction or informal touch where it fits.",
    "Do NOT change meaning, structure, or length significantly. Do NOT add intros or outros.",
    "Output ONLY the edited text, nothing else.",
  ].join("\n");

  const completion = await openai.chat.completions.create({
    model,
    temperature: 0.9,
    messages: [
      { role: "system", content: systemContent },
      { role: "user", content: `Text:\n\n${text}` },
    ],
  });

  const result = completion.choices[0]?.message?.content?.trim();
  return result || text;
}
