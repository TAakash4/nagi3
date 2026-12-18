import type OpenAI from "openai";

// Chat Completions の reasoning_effort と、検索の Responses API の reasoning.effort の
// 両方に渡せる値だけを受け付ける。SDK にある xhigh / max は受け付けない。
// 知らない値は起動時に止める。
type ChatReasoningEffort = NonNullable<
  OpenAI.Chat.Completions.ChatCompletionCreateParams["reasoning_effort"]
>;
type SearchReasoningEffort = NonNullable<
  NonNullable<OpenAI.Responses.ResponseCreateParams["reasoning"]>["effort"]
>;

export const reasoningEfforts = [
  "none",
  "minimal",
  "low",
  "medium",
  "high",
] as const satisfies readonly (ChatReasoningEffort & SearchReasoningEffort)[];
export type ReasoningEffort = (typeof reasoningEfforts)[number];

// 未設定・空白は undefined。呼び出し側は推論設定を送らない。
export function parseReasoningEffort(
  name: string,
  raw: string | undefined,
): ReasoningEffort | undefined {
  const value = raw?.trim();
  if (!value) return undefined;
  const effort = reasoningEfforts.find((candidate) => candidate === value);
  if (!effort) throw new Error(`${name} must be one of: ${reasoningEfforts.join(", ")}`);
  return effort;
}

// Chat Completions に載せる推論の強さ。
// 未設定のときは空を返し、reasoning_effort キー自体を送らない。
// none は有効な指定なので、そのまま送る。
export function chatCompletionsReasoning(
  effort: ReasoningEffort | undefined,
): { reasoning_effort?: ReasoningEffort } {
  if (!effort) return {};
  return { reasoning_effort: effort };
}
