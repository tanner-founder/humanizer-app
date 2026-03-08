"use client";

import { useState, useCallback } from "react";

const ACCEPT = ".pdf,.txt,application/pdf,text/plain";
const MAX_FILE_SIZE_MB = 15;
const MAX_FILES = 5;

type AttachedFile = { file: File; extractedText: string | null; error?: string };

async function extractTextFromPdf(file: File): Promise<string> {
  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;
  const buf = await file.arrayBuffer();
  const doc = await pdfjsLib.getDocument(buf).promise;
  const parts: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const text = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ");
    parts.push(text);
  }
  return parts.join("\n\n").trim();
}

async function extractTextFromFile(file: File): Promise<string | null> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) return extractTextFromPdf(file);
  if (name.endsWith(".txt") || file.type === "text/plain") {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve((r.result as string) ?? null);
      r.onerror = () => reject(new Error("Could not read file"));
      r.readAsText(file);
    });
  }
  return null;
}

export default function Home() {
  const [assignment, setAssignment] = useState("");
  const [attachments, setAttachments] = useState<AttachedFile[]>([]);
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [extracting, setExtracting] = useState(false);

  const processFiles = useCallback(async (files: FileList | File[]) => {
    const list = Array.from(files);
    const maxBytes = MAX_FILE_SIZE_MB * 1024 * 1024;
    const toProcess: File[] = [];
    for (const file of list) {
      if (toProcess.length >= MAX_FILES) break;
      const name = file.name.toLowerCase();
      const allowed =
        name.endsWith(".pdf") || name.endsWith(".txt") || file.type === "text/plain";
      if (!allowed) continue;
      toProcess.push(file);
    }
    const newAttachments: AttachedFile[] = await Promise.all(
      toProcess.map(async (file): Promise<AttachedFile> => {
        if (file.size > maxBytes) {
          return { file, extractedText: null, error: "File too large" };
        }
        try {
          const text = await extractTextFromFile(file);
          return { file, extractedText: text };
        } catch {
          return { file, extractedText: null, error: "Could not extract text" };
        }
      })
    );
    setExtracting(true);
    setError("");
    setAttachments((prev) => {
      const combined = [...prev];
      for (const a of newAttachments) {
        if (combined.length >= MAX_FILES) break;
        const exists = combined.some(
          (x) => x.file.name === a.file.name && x.file.size === a.file.size
        );
        if (!exists) combined.push(a);
      }
      return combined.slice(0, MAX_FILES);
    });
    setExtracting(false);
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragActive(false);
      if (e.dataTransfer.files?.length) processFiles(e.dataTransfer.files);
    },
    [processFiles]
  );

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
  }, []);

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  async function handleSubmit() {
    setError("");
    setSuccess("");
    const trimmed = assignment.trim();
    const materialParts = attachments
      .filter((a) => a.extractedText && !a.error)
      .map((a) => `[From: ${a.file.name}]\n${a.extractedText}`);
    const fullAssignment = materialParts.length
      ? `${trimmed}\n\n--- Attached materials ---\n\n${materialParts.join("\n\n")}`
      : trimmed;
    if (!fullAssignment.trim()) {
      setError("Paste an assignment or attach PDF/text materials.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/complete-and-humanize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assignment: fullAssignment }),
      });
      const text = await res.text();
      let data: { output?: string; error?: string };
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        // Server returned non-JSON (e.g. "Internal Server Error" page)
        throw new Error(
          res.ok
            ? "Invalid response from server."
            : "Server error. If you use an API key, check that OPENAI_API_KEY is set and valid."
        );
      }
      if (!res.ok || !data.output) {
        throw new Error(data.error || "Something went wrong.");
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
      setSuccess("Copied.");
    } catch {
      setError("Copy failed.");
    }
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "linear-gradient(180deg, #0f0f0f 0%, #1a1a1a 100%)",
        color: "#e5e5e5",
        fontFamily: '"-apple-system", "BlinkMacSystemFont", "Segoe UI", sans-serif',
        padding: "clamp(24px, 5vw, 48px)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div style={{ width: "100%", maxWidth: 640 }}>
        <label
          htmlFor="assignment"
          style={{
            display: "block",
            fontSize: 13,
            fontWeight: 500,
            color: "#a3a3a3",
            marginBottom: 8,
          }}
        >
          Assignment
        </label>
        <textarea
          id="assignment"
          value={assignment}
          onChange={(e) => setAssignment(e.target.value)}
          placeholder="e.g. Write a 500-word essay on renewable energy..."
          disabled={loading}
          style={{
            width: "100%",
            minHeight: 140,
            padding: 16,
            borderRadius: 12,
            border: "1px solid #333",
            background: "#262626",
            color: "#e5e5e5",
            fontSize: 15,
            lineHeight: 1.5,
            resize: "vertical",
            boxSizing: "border-box",
            fontFamily: "inherit",
            outline: "none",
            transition: "border-color 0.15s, box-shadow 0.15s",
          }}
          onFocus={(e) => {
            e.target.style.borderColor = "#525252";
            e.target.style.boxShadow = "0 0 0 2px rgba(82, 82, 82, 0.25)";
          }}
          onBlur={(e) => {
            e.target.style.borderColor = "#333";
            e.target.style.boxShadow = "none";
          }}
        />

        <p
          style={{
            fontSize: 13,
            color: "#737373",
            margin: "12px 0 8px 0",
          }}
        >
          Or attach PDFs / text files ({MAX_FILES} max, {MAX_FILE_SIZE_MB}MB each)
        </p>
        <div
          onDrop={onDrop}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          style={{
            width: "100%",
            minHeight: 100,
            padding: 20,
            borderRadius: 12,
            border: `2px dashed ${dragActive ? "#525252" : "#333"}`,
            background: dragActive ? "#1f1f1f" : "#1a1a1a",
            color: "#737373",
            fontSize: 14,
            textAlign: "center",
            cursor: "pointer",
            transition: "border-color 0.15s, background 0.15s",
            boxSizing: "border-box",
          }}
          onClick={() => document.getElementById("file-input")?.click()}
        >
          <input
            id="file-input"
            type="file"
            accept={ACCEPT}
            multiple
            style={{ display: "none" }}
            onChange={(e) => {
              const f = e.target.files;
              if (f?.length) processFiles(f);
              e.target.value = "";
            }}
          />
          {dragActive ? "Drop files here…" : "Drag & drop PDFs or .txt here, or click to browse"}
        </div>

        {extracting && (
          <p style={{ color: "#a3a3a3", fontSize: 13, margin: "8px 0 0 0" }}>
            Extracting text from attachments…
          </p>
        )}

        {attachments.length > 0 && (
          <ul
            style={{
              listStyle: "none",
              padding: 0,
              margin: "12px 0 0 0",
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            {attachments.map((a, i) => (
              <li
                key={`${a.file.name}-${a.file.size}-${i}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "10px 12px",
                  borderRadius: 8,
                  background: "#262626",
                  border: "1px solid #333",
                }}
              >
                <span style={{ fontSize: 13, color: "#e5e5e5" }}>
                  {a.file.name}
                  {a.error && (
                    <span style={{ color: "#f87171", marginLeft: 8 }}>{a.error}</span>
                  )}
                  {a.extractedText != null && !a.error && (
                    <span style={{ color: "#737373", marginLeft: 8 }}>
                      (text extracted)
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => removeAttachment(i)}
                  disabled={loading}
                  style={{
                    padding: "4px 10px",
                    borderRadius: 6,
                    border: "1px solid #404040",
                    background: "transparent",
                    color: "#a3a3a3",
                    fontSize: 12,
                    cursor: loading ? "not-allowed" : "pointer",
                    fontFamily: "inherit",
                  }}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}

        <button
          type="button"
          onClick={handleSubmit}
          disabled={
            loading ||
            (!assignment.trim() && !attachments.some((a) => a.extractedText && !a.error))
          }
          style={{
            width: "100%",
            marginTop: 16,
            padding: "14px 20px",
            borderRadius: 12,
            border: "none",
            background:
              loading ||
              (!assignment.trim() && !attachments.some((a) => a.extractedText && !a.error))
                ? "#404040"
                : "#fff",
            color:
              loading ||
              (!assignment.trim() && !attachments.some((a) => a.extractedText && !a.error))
                ? "#737373"
                : "#0f0f0f",
            fontSize: 15,
            fontWeight: 600,
            cursor:
              loading ||
              (!assignment.trim() && !attachments.some((a) => a.extractedText && !a.error))
                ? "not-allowed"
                : "pointer",
            fontFamily: "inherit",
            transition: "background 0.15s, opacity 0.15s",
            opacity:
              !assignment.trim() && !attachments.some((a) => a.extractedText && !a.error)
                ? 0.6
                : 1,
          }}
        >
          {loading ? "Completing & humanizing…" : "Complete & humanize"}
        </button>

        <div style={{ marginTop: 28 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 8,
            }}
          >
            <label
              htmlFor="output"
              style={{
                fontSize: 13,
                fontWeight: 500,
                color: "#a3a3a3",
              }}
            >
              Result
            </label>
            {output && (
              <button
                type="button"
                onClick={handleCopy}
                style={{
                  padding: "6px 12px",
                  borderRadius: 8,
                  border: "1px solid #404040",
                  background: "transparent",
                  color: "#a3a3a3",
                  fontSize: 13,
                  fontWeight: 500,
                  cursor: "pointer",
                  fontFamily: "inherit",
                }}
              >
                Copy
              </button>
            )}
          </div>
          <textarea
            id="output"
            value={output}
            readOnly
            placeholder="Result will appear here..."
            style={{
              width: "100%",
              minHeight: 200,
              padding: 16,
              borderRadius: 12,
              border: "1px solid #333",
              background: "#262626",
              color: "#e5e5e5",
              fontSize: 15,
              lineHeight: 1.5,
              resize: "vertical",
              boxSizing: "border-box",
              fontFamily: "inherit",
            }}
          />
        </div>

        {error && (
          <p style={{ color: "#f87171", marginTop: 12, marginBottom: 0, fontSize: 14 }}>
            {error}
          </p>
        )}
        {success && (
          <p style={{ color: "#86efac", marginTop: 12, marginBottom: 0, fontSize: 14 }}>
            {success}
          </p>
        )}
      </div>
    </main>
  );
}
