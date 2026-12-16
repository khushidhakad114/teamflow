const AI_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-3.5-flash",
  "gemini-flash-latest",
];

function getAiApiKey() {
  return (process.env.GEMINI_API_KEY || process.env.AI_API_KEY || "").trim();
}

export function isAiConfigured() {
  return getAiApiKey().length > 0;
}

export async function callAiJson({ systemInstruction, prompt, schema }) {
  const apiKey = getAiApiKey();
  if (!apiKey) {
    const err = new Error(
      "AI assistant is not configured yet. Add your AI API key to the environment configuration and restart the server."
    );
    err.code = "MISSING_API_KEY";
    throw err;
  }

  const body = {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.45,
      responseMimeType: "application/json",
      ...(schema ? { responseSchema: schema } : {}),
    },
  };

  if (systemInstruction) {
    body.systemInstruction = {
      parts: [{ text: systemInstruction }],
    };
  }

  let lastError = null;

  for (const model of AI_MODELS) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const response = await fetch(
      `${endpoint}?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const rawMessage = data?.error?.message || "";
      const sanitized = rawMessage.replace(/gemini/gi, "AI").trim();
      const err = new Error(
        sanitized || `AI service returned status ${response.status}.`
      );
      err.code = "AI_API_ERROR";
      lastError = err;

      // Retry on transient overload / rate limit or unavailable model
      if ([404, 429, 500, 502, 503, 504].includes(response.status)) {
        continue;
      }
      throw err;
    }

    const parts = data?.candidates?.[0]?.content?.parts || [];
    const rawText =
      parts.find((p) => !p.thought && typeof p.text === "string")?.text ||
      parts[0]?.text;

    if (!rawText) {
      lastError = new Error(
        "The AI assistant returned an empty response. Please try again."
      );
      continue;
    }

    try {
      return JSON.parse(rawText);
    } catch {
      const cleaned = rawText
        .replace(/^```json\s*/i, "")
        .replace(/```\s*$/i, "")
        .trim();
      return JSON.parse(cleaned);
    }
  }

  throw lastError || new Error("AI assistant is temporarily busy. Please try again.");
}
