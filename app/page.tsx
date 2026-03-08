"use client";

import { useState, useMemo } from "react";

export default function Home() {
  const [draft, setDraft] = useState("");
  const [notes, setNotes] = useState("");
  const [voice, setVoice] = useState("me");
  const [humanDial, setHumanDial] = useState(3);
  const [keepLengthSimilar, setKeepLengthSimilar] = useState(true);
  const [makeMoreConcise, setMakeMoreConcise] = useState(false);
  const [addSpecificity, setAddSpecificity] = useState(true);
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const draftLen = useMemo(() => draft.length, [draft]);
  const outputLen = useMemo(() => output.length, [output]);

  async function handleHumanize() {
    setError("");
    setSuccess("");
    if (!draft.trim()) {
      setError("Paste a draft first.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/humanize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          draft,
          notes,
          voice,
          humanDial,
          keepLengthSimilar,
          makeMoreConcise,
          addSpecificity,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.output) {
        throw new Error(data.error || "Failed to humanize text.");
      }
      setOutput(data.output);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    setError("");
    setSuccess("");
    if (!output.trim()) return;
    try {
      await navigator.clipboard.writeText(output);
      setSuccess("Copied output.");
    } catch {
      setError("Copy failed. You can manually copy from the output box.");
    }
  }

  return (
    <main
      style={{
        maxWidth: 900,
        margin: "0 auto",
        padding: 24,
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: "1.75rem", fontWeight: 700, margin: "0 0 4px 0" }}>
          Humanizer
        </h1>
        <p style={{ color: "#666", margin: 0 }}>
          Paste draft. Pick tone. Humanize. Copy.
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 24,
          marginBottom: 24,
        }}
      >
        <section
          style={{
            background: "#fafafa",
            border: "1px solid #e5e5e5",
            borderRadius: 12,
            padding: 20,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
            <label htmlFor="draft" style={{ fontWeight: 500 }}>
              Paste AI draft
            </label>
            <span style={{ color: "#888", fontSize: 14 }}>{draftLen} chars</span>
          </div>
          <textarea
            id="draft"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Paste your draft here..."
            style={{
              width: "100%",
              minHeight: 160,
              padding: 12,
              border: "1px solid #e1e1e1",
              borderRadius: 8,
              resize: "vertical",
              fontFamily: "inherit",
              fontSize: 14,
              boxSizing: "border-box",
            }}
          />
          <label htmlFor="notes" style={{ display: "block", fontWeight: 500, marginTop: 12 }}>
            My personal notes / facts I want included (optional)
          </label>
          <textarea
            id="notes"
            className="small"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional facts, context, voice clues, examples..."
            style={{
              width: "100%",
              minHeight: 60,
              padding: 12,
              border: "1px solid #e1e1e1",
              borderRadius: 8,
              resize: "vertical",
              fontFamily: "inherit",
              fontSize: 14,
              marginTop: 6,
              boxSizing: "border-box",
            }}
          />
          <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="checkbox"
                id="length"
                checked={keepLengthSimilar}
                onChange={(e) => setKeepLengthSimilar(e.target.checked)}
              />
              Keep length similar
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="checkbox"
                id="concise"
                checked={makeMoreConcise}
                onChange={(e) => setMakeMoreConcise(e.target.checked)}
              />
              Make more concise
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="checkbox"
                id="specific"
                checked={addSpecificity}
                onChange={(e) => setAddSpecificity(e.target.checked)}
              />
              Add specificity where possible (without inventing facts)
            </label>
          </div>
        </section>

        <section
          style={{
            background: "#fafafa",
            border: "1px solid #e5e5e5",
            borderRadius: 12,
            padding: 20,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
            <label htmlFor="output" style={{ fontWeight: 500 }}>
              Result
            </label>
            <span style={{ color: "#888", fontSize: 14 }}>{outputLen} chars</span>
          </div>
          <textarea
            id="output"
            value={output}
            readOnly
            placeholder="Humanized output appears here..."
            style={{
              width: "100%",
              minHeight: 160,
              padding: 12,
              border: "1px solid #e1e1e1",
              borderRadius: 8,
              resize: "vertical",
              fontFamily: "inherit",
              fontSize: 14,
              boxSizing: "border-box",
              background: "#fff",
            }}
          />
          <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={handleCopy}
              disabled={!output.trim()}
              style={buttonStyle(!output.trim())}
            >
              Copy output
            </button>
            <button
              type="button"
              onClick={() => {
                if (output.trim()) {
                  setDraft(output);
                  setOutput("");
                  setSuccess("Moved output to input.");
                  setError("");
                }
              }}
              disabled={!output.trim()}
              style={buttonStyle(!output.trim())}
            >
              Swap
            </button>
            <button
              type="button"
              onClick={() => {
                setDraft("");
                setNotes("");
                setOutput("");
                setError("");
                setSuccess("");
                setVoice("me");
                setHumanDial(3);
                setKeepLengthSimilar(true);
                setMakeMoreConcise(false);
                setAddSpecificity(true);
              }}
              style={buttonStyle(false)}
            >
              Clear
            </button>
          </div>
          {error && <p style={{ color: "#c00", marginTop: 10, marginBottom: 0 }}>{error}</p>}
          {success && <p style={{ color: "#0a0", marginTop: 10, marginBottom: 0 }}>{success}</p>}
        </section>
      </div>

      <section
        style={{
          background: "#fafafa",
          border: "1px solid #e5e5e5",
          borderRadius: 12,
          padding: 20,
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 20,
          }}
        >
          <div>
            <label htmlFor="voice" style={{ display: "block", fontWeight: 500, marginBottom: 6 }}>
              Voice preset
            </label>
            <select
              id="voice"
              value={voice}
              onChange={(e) => setVoice(e.target.value)}
              style={{
                width: "100%",
                border: "1px solid #e1e1e1",
                borderRadius: 10,
                padding: 10,
                fontFamily: "inherit",
              }}
            >
              <option value="me">Me (default)</option>
              <option value="casual">More casual</option>
              <option value="professional">More professional</option>
              <option value="persuasive">More persuasive</option>
              <option value="warm">More warm</option>
            </select>
          </div>
          <div>
            <label htmlFor="dial" style={{ display: "block", fontWeight: 500, marginBottom: 6 }}>
              Human-ness dial: {humanDial}
            </label>
            <input
              id="dial"
              type="range"
              min={1}
              max={5}
              value={humanDial}
              onChange={(e) => setHumanDial(Number(e.target.value))}
              style={{ width: "100%" }}
            />
            <p style={{ color: "#666", marginTop: 6, marginBottom: 0, fontSize: 14 }}>
              1 = light edit, 3 = rewrite for flow, 5 = strong rewrite same meaning
            </p>
          </div>
        </div>
        <div style={{ marginTop: 12 }}>
          <button
            type="button"
            onClick={handleHumanize}
            disabled={loading}
            style={{
              ...buttonStyle(false),
              background: "#000",
              color: "#fff",
            }}
          >
            {loading ? "Humanizing..." : "Humanize"}
          </button>
        </div>
      </section>
    </main>
  );
}

function buttonStyle(disabled: boolean) {
  return {
    padding: "10px 16px",
    borderRadius: 10,
    border: "1px solid #e1e1e1",
    background: "#fff",
    cursor: disabled ? "not-allowed" : "pointer",
    fontFamily: "inherit",
    fontSize: 14,
    opacity: disabled ? 0.6 : 1,
  };
}
