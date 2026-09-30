"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";

export default function Home() {
  const [url, setUrl] = useState("");
  const [mode, setMode] = useState<"normal" | "deep">("normal");
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const summarizeVideo = async () => {
    if (!url.trim()) {
  setError("Please paste a YouTube URL.");
  return;
}

try {
  const parsedUrl = new URL(url);

  const isYouTube =
    parsedUrl.hostname === "youtube.com" ||
    parsedUrl.hostname === "www.youtube.com" ||
    parsedUrl.hostname === "youtu.be" ||
    parsedUrl.hostname === "www.youtube.com";

  if (!isYouTube) {
    setError("Please enter a valid YouTube URL.");
    return;
  }
} catch {
  setError("Please enter a valid YouTube URL.");
  return;
}

    setLoading(true);
    setError("");
    setSummary("");

    try {
      const response = await fetch("/api/summarize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url,
          mode,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Something went wrong.");
      }

      setSummary(data.summary);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while summarizing."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#0a0a0a] text-white">
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-6 py-10">

        {/* Header */}
        <header className="flex items-center justify-between">
          <div className="text-xl font-bold">
            <span className="text-red-500">▶</span> VideoNote
          </div>

          <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-gray-400">
            AI Video Summarizer
          </div>
        </header>

        {/* Main */}
        <section className="flex flex-1 flex-col items-center justify-center py-16 text-center">

          <div className="mb-5 rounded-full border border-red-500/20 bg-red-500/10 px-4 py-2 text-sm text-red-400">
            🎓 Turn long videos into useful notes
          </div>

          <h1 className="max-w-4xl text-5xl font-bold tracking-tight md:text-6xl">
            Understand YouTube videos
            <span className="block text-red-500">
              in minutes, not hours.
            </span>
          </h1>

          <p className="mt-6 max-w-2xl text-lg text-gray-400">
            Paste a YouTube video and let AI extract the important
            information, concepts, formulas and key points.
          </p>

          {/* URL Input */}
          <div className="mt-10 w-full max-w-3xl">
            <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 shadow-2xl md:flex-row">

              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Paste YouTube video URL..."
                className="h-14 flex-1 rounded-xl bg-white/5 px-5 text-white outline-none placeholder:text-gray-600 focus:ring-2 focus:ring-red-500/50"
              />

              <button
  onClick={summarizeVideo}
  disabled={loading}
  className="flex h-14 items-center justify-center gap-2 rounded-xl bg-red-600 px-8 font-semibold transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
>
  {loading ? (
    <>
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
      Processing...
    </>
  ) : (
    "Summarize"
  )}
</button>

            </div>

            {/* Error */}
            {error && (
              <div className="mt-4 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
                {error}
              </div>
            )}
          </div>

          {/* Modes */}
          <div className="mt-8 grid w-full max-w-3xl gap-4 md:grid-cols-2">

            {/* Normal */}
            <button
              onClick={() => setMode("normal")}
              className={`rounded-2xl border p-6 text-left transition ${
                mode === "normal"
                  ? "border-red-500 bg-red-500/10"
                  : "border-white/10 bg-white/[0.03] hover:border-white/20"
              }`}
            >
              <div className="mb-3 text-3xl">⚡</div>

              <h2 className="text-lg font-semibold">
                Normal Summary
              </h2>

              <p className="mt-2 text-sm leading-6 text-gray-400">
                Get a quick and simple summary of the video.
                Perfect for tutorials, cooking videos, news and general content.
              </p>

              <div className="mt-4 text-xs text-gray-500">
                Quick • Simple • General
              </div>
            </button>

            {/* Deep Search */}
            <button
              onClick={() => setMode("deep")}
              className={`rounded-2xl border p-6 text-left transition ${
                mode === "deep"
                  ? "border-red-500 bg-red-500/10"
                  : "border-white/10 bg-white/[0.03] hover:border-white/20"
              }`}
            >
              <div className="mb-3 text-3xl">🔬</div>

              <h2 className="text-lg font-semibold">
                Deep Search
              </h2>

              <p className="mt-2 text-sm leading-6 text-gray-400">
                Extract detailed concepts, formulas, definitions,
                examples and exam-important information.
              </p>

              <div className="mt-4 text-xs text-gray-500">
                Detailed • Academic • Exam-focused
              </div>
            </button>

          </div>

          {/* Selected Mode */}
          <p className="mt-6 text-sm text-gray-500">
            Selected:{" "}
            <span className="font-medium text-white">
              {mode === "normal"
                ? "Normal Summary"
                : "Deep Search"}
            </span>
          </p>

          {/* Summary Result */}
          {summary && (
            <div className="mt-12 w-full max-w-4xl rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-left md:p-8">

              <div className="mb-6 flex items-center justify-between">
  <h2 className="text-2xl font-bold">
    📝 Summary
  </h2>

  <div className="flex items-center gap-3">
    <button
  onClick={() => {
    const blob = new Blob([summary], {
      type: "text/plain",
    });

    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "VideoNote-Summary.txt";
    link.click();

    URL.revokeObjectURL(link.href);
  }}
  className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-gray-300 transition hover:bg-white/10"
>
  📥 Download
</button>

    <span className="rounded-full bg-red-500/10 px-3 py-1 text-xs text-red-400">
      {mode === "normal"
        ? "Normal"
        : "Deep Search"}
    </span>
  </div>
</div>

              <div className="prose prose-invert max-w-none leading-7 text-gray-300">
  <ReactMarkdown
    components={{
      h1: ({ children }) => (
        <h1 className="mb-4 mt-8 text-3xl font-bold text-white">
          {children}
        </h1>
      ),

      h2: ({ children }) => (
        <h2 className="mb-3 mt-7 text-2xl font-bold text-white">
          {children}
        </h2>
      ),

      h3: ({ children }) => (
        <h3 className="mb-2 mt-6 text-xl font-semibold text-red-400">
          {children}
        </h3>
      ),

      p: ({ children }) => (
        <p className="mb-4 text-gray-300">
          {children}
        </p>
      ),

      ul: ({ children }) => (
        <ul className="mb-5 list-disc space-y-2 pl-6 text-gray-300">
          {children}
        </ul>
      ),

      ol: ({ children }) => (
        <ol className="mb-5 list-decimal space-y-2 pl-6 text-gray-300">
          {children}
        </ol>
      ),

      li: ({ children }) => (
        <li className="pl-1">
          {children}
        </li>
      ),

      strong: ({ children }) => (
        <strong className="font-bold text-white">
          {children}
        </strong>
      ),

      code: ({ children }) => (
        <code className="rounded bg-white/10 px-2 py-1 text-red-300">
          {children}
        </code>
      ),
    }}
  >
    {summary}
  </ReactMarkdown>
</div>

            </div>
          )}

        </section>

        {/* Footer */}
        <footer className="mt-10 text-center text-sm text-gray-600">
          Built for students • Learn faster, revise smarter
        </footer>

      </div>
    </main>
  );
}