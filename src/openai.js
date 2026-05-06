export class OpenAIClient {
  constructor({ apiKey, model, maxOutputTokens }) {
    this.apiKey = apiKey;
    this.model = model;
    this.maxOutputTokens = maxOutputTokens;
  }

  async respond({ systemPrompt, userPrompt }) {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        authorization: `Bearer ${this.apiKey}`,
        "content-type": "application/json"
      },
      body: JSON.stringify({
        model: this.model,
        input: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        max_output_tokens: this.maxOutputTokens
      })
    });

    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = body.error?.message ?? response.statusText;
      throw new Error(`OpenAI request failed: ${message}`);
    }

    const text = extractResponseText(body);
    if (!text) throw new Error("OpenAI response did not include text output.");
    return text.trim();
  }
}

export function extractResponseText(body) {
  if (typeof body.output_text === "string") return body.output_text;

  const parts = [];
  for (const item of body.output ?? []) {
    for (const content of item.content ?? []) {
      if (content.type === "output_text" && content.text) parts.push(content.text);
      if (content.type === "text" && content.text) parts.push(content.text);
    }
  }
  return parts.join("\n").trim();
}
