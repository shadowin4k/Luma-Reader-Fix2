import { Router } from "express";
import OpenAI from "openai";

const router = Router();

const openaiClient = new OpenAI({
  baseURL: process.env["AI_INTEGRATIONS_OPENAI_BASE_URL"],
  apiKey: process.env["AI_INTEGRATIONS_OPENAI_API_KEY"] ?? "placeholder",
});

interface ScanHistoryItem {
  id: string;
  text: string;
  wordCount: number;
  language: string;
  title: string;
  createdAt: string;
}

const scanHistory: ScanHistoryItem[] = [];

router.post("/reader/scan", async (req, res) => {
  const { imageBase64, mimeType } = req.body as {
    imageBase64: string;
    mimeType: string;
  };

  if (!imageBase64 || !mimeType) {
    res.status(400).json({ error: "imageBase64 and mimeType are required" });
    return;
  }

  try {
  const completion = await openaiClient.chat.completions.create({
    model: "gpt-5.2",
    max_completion_tokens: 8192,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `You are an expert OCR system. Extract ALL text from this image exactly as it appears. 
Preserve paragraph breaks and structure. 
Also detect the language.
Also identify a short title (the first heading, book title, or first sentence).

Respond in this exact JSON format:
{
  "text": "<all extracted text>",
  "language": "<detected language in English, e.g. English, Spanish, French>",
  "title": "<short title or first line, max 60 chars>"
}

If no text is found, return: {"text": "", "language": "Unknown", "title": "No text found"}`,
          },
          {
            type: "image_url",
            image_url: {
              url: `data:${mimeType};base64,${imageBase64}`,
              detail: "high",
            },
          },
        ],
      },
    ],
  });

  const raw = completion.choices[0]?.message?.content ?? "{}";
  let parsed: { text: string; language: string; title: string };

  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    parsed = JSON.parse(jsonMatch?.[0] ?? "{}");
  } catch {
    parsed = { text: raw, language: "Unknown", title: raw.slice(0, 60) };
  }

  const id = Date.now().toString() + Math.random().toString(36).substring(2, 9);
  const wordCount = parsed.text
    ? parsed.text.split(/\s+/).filter(Boolean).length
    : 0;

  const result: ScanHistoryItem = {
    id,
    text: parsed.text ?? "",
    wordCount,
    language: parsed.language ?? "Unknown",
    title: parsed.title ?? parsed.text?.slice(0, 60) ?? "Untitled",
    createdAt: new Date().toISOString(),
  };

  scanHistory.unshift(result);
  if (scanHistory.length > 50) scanHistory.splice(50);

  res.json(result);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: `Scan failed: ${msg}` });
  }
});

router.post("/reader/speak", async (req, res) => {
  const {
    text,
    voice = "nova",
    speed = 1.0,
  } = req.body as {
    text: string;
    voice?: string;
    speed?: number;
  };

  if (!text) {
    res.status(400).json({ error: "text is required" });
    return;
  }

  try {
    const validVoices = ["alloy", "echo", "fable", "onyx", "nova", "shimmer"];
    const safeVoice = validVoices.includes(voice) ? voice : "nova";
    const safeText = text.slice(0, 4096);

    const response = await openaiClient.chat.completions.create({
      model: "gpt-audio",
      modalities: ["text", "audio"],
      audio: { voice: safeVoice, format: "mp3" },
      messages: [
        {
          role: "system",
          content:
            "You are a text-to-speech reader. Read the user's text aloud exactly as written, word for word, with no additions, omissions, or commentary. Do not paraphrase. Do not say anything before or after the text.",
        },
        {
          role: "user",
          content: safeText,
        },
      ],
    } as Parameters<typeof openaiClient.chat.completions.create>[0]);

    const audioData = (response.choices[0]?.message as { audio?: { data?: string } })?.audio?.data;
    if (!audioData) {
      res.status(500).json({ error: "No audio returned from model" });
      return;
    }

    const wordCount = safeText.split(/\s+/).filter(Boolean).length;
    const wordsPerMinute = 150 * (speed ?? 1);
    const durationEstimate = (wordCount / wordsPerMinute) * 60;

    res.json({ audioBase64: audioData, durationEstimate });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: `TTS failed: ${msg}` });
  }
});

router.get("/reader/history", (_req, res) => {
  res.json(scanHistory);
});

router.delete("/reader/history", (_req, res) => {
  scanHistory.splice(0, scanHistory.length);
  res.status(204).end();
});

router.delete("/reader/history/:id", (req, res) => {
  const idx = scanHistory.findIndex((item) => item.id === req.params["id"]);
  if (idx === -1) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  scanHistory.splice(idx, 1);
  res.status(204).end();
});

export default router;
