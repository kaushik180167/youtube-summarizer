import { NextRequest, NextResponse } from "next/server";
import { fetchTranscript } from "youtube-transcript";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

function normalizeYouTubeUrl(url: string) {
  try {
    const parsed = new URL(url);

    // Convert youtu.be/VIDEO_ID to youtube.com/watch?v=VIDEO_ID
    if (parsed.hostname === "youtu.be") {
      const videoId = parsed.pathname.substring(1);

      if (videoId) {
        return `https://www.youtube.com/watch?v=${videoId}`;
      }
    }

    return url;
  } catch {
    return url;
  }
}

function getPrompt(mode: "normal" | "deep") {
  if (mode === "normal") {
    return `
You are an expert video summarizer.

Analyze the complete YouTube video.

Create a clear and concise summary.

Include:

# 📌 Overview

A simple explanation of what the video is about.

# 🧠 Main Points

List the most important points from the video.

# 💡 Key Takeaways

List the most useful things the viewer should remember.

IMPORTANT:
- Only use information actually present in the video.
- Do not invent information.
- Keep the summary concise.
- Use clear Markdown formatting.
`;
  }

  return `
You are an expert academic note-taking assistant.

Analyze the COMPLETE YouTube video in detail.

This is DEEP SEARCH mode.

The user wants detailed study and research notes.

Extract ALL important information from the video.

Structure the response using these sections:

# 📚 Complete Overview

Give a detailed explanation of what the video teaches.

# 🧠 Core Concepts

Explain every important concept clearly.

# 📖 Important Definitions

List important terms and their definitions.

# 📐 Formulas & Equations

Extract every formula, equation, mathematical relationship,
or calculation mentioned in the video.

Preserve formulas accurately.

# ⚙️ Algorithms / Processes

For every algorithm or process mentioned:
- Name
- Purpose
- Steps
- Important conditions
- Complexity, if mentioned

# 💡 Important Examples

Include useful examples explained in the video.

# 🔍 Key Technical Details

Include technical details that a student or researcher should
not miss.

# ⚠️ Important Points

List facts, warnings, exceptions, limitations and common mistakes
mentioned in the video.

# 🎯 Exam-Focused Points

Identify information particularly useful for exams,
interviews or revision.

# ❓ Potential Exam Questions

Generate questions based ONLY on information contained
in the video.

Include:
- Short-answer questions
- Conceptual questions
- Long-answer questions
- Numerical/formula-based questions when applicable

# 📝 Quick Revision

Finish with a compact revision section containing the
most important things to remember.

IMPORTANT RULES:

- Do NOT invent information.
- Do NOT add facts that are not present in the video.
- Do NOT unnecessarily remove technical details.
- Preserve formulas accurately.
- Use clear Markdown headings and bullet points.
- If a section does not apply, omit it.

`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const { url, mode } = body;

    if (!url) {
      return NextResponse.json(
        { error: "YouTube URL is required." },
        { status: 400 }
      );
    }

    if (mode !== "normal" && mode !== "deep") {
      return NextResponse.json(
        { error: "Invalid summary mode." },
        { status: 400 }
      );
    }

    const youtubeUrl = normalizeYouTubeUrl(url);
    const prompt = getPrompt(mode);

    /*
     * =========================================================
     * METHOD 1 — DIRECT YOUTUBE VIDEO UNDERSTANDING
     * =========================================================
     *
     * Gemini receives the YouTube video directly.
     *
     * This does NOT require the video to have captions.
     */

    const models = [
      "gemini-3.8-flash",
      "gemini-3.7-flash",
      "gemini-3.5-flash-lite",
    ];

    for (const model of models) {
      try {
        console.log(`Trying direct video analysis with ${model}...`);

        const interaction = await ai.interactions.create({
          model,
          input: [
            {
              type: "text",
              text: prompt,
            },
            {
              type: "video",
              uri: youtubeUrl,
            },
          ],
        });

        const summary = interaction.output_text;

        if (summary) {
          console.log(`Direct video analysis succeeded with ${model}`);

          return NextResponse.json({
            success: true,
            summary,
            mode,
            method: "direct-video",
          });
        }
      } catch (error) {
        console.log(
          `Direct video analysis failed with ${model}:`,
          error
        );
      }
    }

    /*
     * =========================================================
     * METHOD 2 — TRANSCRIPT FALLBACK
     * =========================================================
     *
     * If direct video analysis fails, try the transcript.
     *
     * This works only when a transcript/caption is available.
     */

    try {
      console.log("Trying transcript fallback...");

      const transcript = await fetchTranscript(url);

      if (transcript && transcript.length > 0) {
        const transcriptText = transcript
          .map((item) => item.text)
          .join(" ");

        if (transcriptText.trim()) {
          const transcriptPrompt = `
${prompt}

The following is the transcript of the video:

TRANSCRIPT:
${transcriptText}
`;

          for (const model of models) {
            try {
              console.log(
                `Trying transcript with ${model}...`
              );

              const response = await ai.models.generateContent({
                model,
                contents: transcriptPrompt,
              });

              const summary = response.text;

              if (summary) {
                console.log(
                  `Transcript fallback succeeded with ${model}`
                );

                return NextResponse.json({
                  success: true,
                  summary,
                  mode,
                  method: "transcript",
                });
              }
            } catch (error) {
              console.log(
                `Transcript model ${model} failed:`,
                error
              );
            }
          }
        }
      }
    } catch (error) {
      console.log(
        "Transcript unavailable:",
        error
      );
    }

    /*
     * =========================================================
     * BOTH METHODS FAILED
     * =========================================================
     */

    return NextResponse.json(
      {
        error:
          "We couldn't process this YouTube video right now. Please make sure the video is public and try again.",
      },
      { status: 503 }
    );
  } catch (error) {
    console.error("Summarization error:", error);

    return NextResponse.json(
      {
        error:
          "Something went wrong while processing the video.",
      },
      { status: 500 }
    );
  }
}