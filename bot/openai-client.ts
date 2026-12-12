import OpenAI from "openai";

import { type ReasoningEffort, reasoningEfforts } from "../web-search";

const llmApiKey = process.env.LLM_API_KEY ?? process.env.OPENAI_API_KEY;
const llmModel = process.env.LLM_MODEL?.trim() || "gpt-4o-mini";
// 会話用モデル（gpt-4o-mini など）はウェブ検索ツールに対応していないことがあるので、
// 検索だけ別モデルに分ける。
const searchLlmModel = process.env.SEARCH_MODEL?.trim() || "gpt-4o";

if (!llmApiKey) throw new Error("LLM_API_KEY or OPENAI_API_KEY is not set");

// 推論するモデル（gpt-6-luna など）向けの推論の強さ。未設定なら推論設定を送らない。
// 打ち間違いに早く気づけるよう、知らない値なら起動時に止める。
function readReasoningEffort(name: string): ReasoningEffort | undefined {
  const value = process.env[name]?.trim();
  if (!value) return undefined;
  const effort = reasoningEfforts.find((candidate) => candidate === value);
  if (!effort) throw new Error(`${name} must be one of: ${reasoningEfforts.join(", ")}`);
  return effort;
}

export const openaiClient = new OpenAI({ apiKey: llmApiKey });
export const textModel = llmModel;
export const searchModel = searchLlmModel;
export const textReasoningEffort = readReasoningEffort("LLM_REASONING_EFFORT");
export const searchReasoningEffort = readReasoningEffort("SEARCH_REASONING_EFFORT");
