import pino from "pino";

export type DescribedError = {
  errorType: string;
  message: string;
  status?: number;
  code?: string;
  type?: string;
  requestId?: string;
};

// OpenAI の 401 メッセージは鍵そのもの（sk-...）を含む。ログや返信に残さない。
export function redactSecrets(value: string): string {
  return value
    .replace(/sk-[A-Za-z0-9_-]{8,}/g, "[redacted]")
    .replace(/\bBearer\s+\S+/gi, "[redacted]");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readStatus(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isInteger(value)) return undefined;
  if (value < 100 || value > 599) return undefined;
  return value;
}

function readSafeString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 300) return undefined;
  const redacted = redactSecrets(trimmed);
  if (!redacted || redacted === "[redacted]") return undefined;
  return redacted;
}

function readRequestId(source: Record<string, unknown>): string | undefined {
  return readSafeString(source.requestID)
    ?? readSafeString(source.requestId)
    ?? readSafeString(source.request_id);
}

// status / code / type / requestId だけを拾う。headers とレスポンス本文（error）は写さない。
function pickApiFields(source: Record<string, unknown>): Omit<DescribedError, "errorType" | "message"> {
  const details: Omit<DescribedError, "errorType" | "message"> = {};
  const status = readStatus(source.status);
  if (status !== undefined) details.status = status;
  const code = readSafeString(source.code);
  if (code !== undefined) details.code = code;
  const type = readSafeString(source.type);
  if (type !== undefined) details.type = type;
  const requestId = readRequestId(source);
  if (requestId !== undefined) details.requestId = requestId;
  return details;
}

// Error.message は非列挙なので、pino に Error をそのまま渡すと message が落ちるか
// err の下にネストし、列挙可能な headers まで一緒に出る。平らな object に写す。
export function describeError(err: unknown): DescribedError {
  if (err instanceof Error) {
    return {
      errorType: err.name || "Error",
      message: redactSecrets(err.message),
      ...pickApiFields(err as unknown as Record<string, unknown>),
    };
  }
  if (isRecord(err)) {
    const name = typeof err.name === "string" && err.name.trim() ? err.name.trim() : "UnknownError";
    const message = typeof err.message === "string" ? redactSecrets(err.message) : "UnknownError";
    return { errorType: name, message, ...pickApiFields(err) };
  }
  return { errorType: "UnknownError", message: redactSecrets(String(err)) };
}

export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  redact: [
    "TELEGRAM_BOT_TOKEN",
    "LLM_API_KEY",
    "OPENAI_API_KEY",
    "*.token",
    "*.apiKey",
  ],
});
