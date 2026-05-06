export class GeminiClient {
  constructor({ apiKey, model, maxOutputTokens }) {
    this.apiKey = apiKey;
    this.model = model;
    this.maxOutputTokens = maxOutputTokens;
  }

  async respond({ systemPrompt, userPrompt }) {
    const encodedModel = encodeURIComponent(this.model);
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodedModel}:generateContent`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": this.apiKey
        },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: systemPrompt }]
          },
          contents: [
            {
              role: "user",
              parts: [{ text: userPrompt }]
            }
          ],
          generationConfig: {
            maxOutputTokens: this.maxOutputTokens,
            temperature: 0.2
          }
        })
      }
    );

    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = body.error?.message ?? response.statusText;
      throw new Error(`Gemini request failed: ${message}`);
    }

    const text = extractGeminiText(body);
    if (!text) throw new Error("Gemini response did not include text output.");
    return text.trim();
  }
}

export function extractGeminiText(body) {
  return (body.candidates ?? [])
    .flatMap((candidate) => candidate.content?.parts ?? [])
    .map((part) => part.text ?? "")
    .filter(Boolean)
    .join("\n")
    .trim();
}
