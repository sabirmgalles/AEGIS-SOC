/**
 * Provider-agnostic LLM client for AEGIS AI.
 * Reads LLM_PROVIDER / LLM_API_KEY / LLM_MODEL from env — swapping providers
 * never touches call sites in app/api/ai/*, only the branch below.
 */
export interface LlmMessage {
  role: "user" | "assistant";
  content: string;
}

export interface LlmResponse {
  text: string;
  model: string;
}

export async function callLlm(params: {
  system: string;
  messages: LlmMessage[];
  maxTokens?: number;
}): Promise<LlmResponse> {
  const provider = process.env.LLM_PROVIDER ?? "anthropic";
  const apiKey = process.env.LLM_API_KEY;
  const model = process.env.LLM_MODEL ?? "claude-sonnet-4-6";

  if (!apiKey) {
    throw new Error("LLM_API_KEY is not set — AEGIS AI cannot reach a model provider.");
  }

  switch (provider) {
    case "anthropic": {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model,
          max_tokens: params.maxTokens ?? 1024,
          system: params.system,
          messages: params.messages,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`LLM provider error (${res.status}): ${errText}`);
      }

      const data = await res.json();
      const text = (data.content ?? [])
        .filter((block: { type: string }) => block.type === "text")
        .map((block: { text: string }) => block.text)
        .join("\n");

      return { text, model };
    }
    default:
      throw new Error(`LLM provider "${provider}" is not wired yet — add the integration in lib/ai/llm-client.ts`);
  }
}
