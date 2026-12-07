import pino from "pino";

export function describeError(err: unknown): { errorType: string; message: string } {
  return err instanceof Error
    ? { errorType: err.name, message: err.message }
    : { errorType: "UnknownError", message: String(err) };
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
