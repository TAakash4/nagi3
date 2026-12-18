import OpenAI from "openai";

import { parseReasoningEffort } from "../reasoning-effort";

const llmApiKey = process.env.LLM_API_KEY ?? process.env.OPENAI_API_KEY;
const llmModel = process.env.LLM_MODEL?.trim() || "gpt-4o-mini";
// 会話用モデル（gpt-4o-mini など）はウェブ検索ツールに対応していないことがあるので、
// 検索だけ別モデルに分ける。
const searchLlmModel = process.env.SEARCH_MODEL?.trim() || "gpt-4o";

if (!llmApiKey) throw new Error("LLM_API_KEY or OPENAI_API_KEY is not set");

export const openaiClient = new OpenAI({ apiKey: llmApiKey });
export const textModel = llmModel;
export const searchModel = searchLlmModel;
// 推論するモデル（gpt-6-luna など）向けの推論の強さ。未設定なら推論設定を送らない。
// 打ち間違いに早く気づけるよう、知らない値なら起動時に止める。
export const textReasoningEffort = parseReasoningEffort(
  "LLM_REASONING_EFFORT",
  process.env.LLM_REASONING_EFFORT,
);
export const searchReasoningEffort = parseReasoningEffort(
  "SEARCH_REASONING_EFFORT",
  process.env.SEARCH_REASONING_EFFORT,
);
