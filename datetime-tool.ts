// 通常会話で凪に渡す「今の日時を確かめる」道具。
// モデルは自分では今の時刻を知らないので、聞かれたときだけこの道具で確かめさせる。
export const datetimeFunctionTool = {
  type: "function",
  function: {
    name: "get_current_datetime",
    description:
      "今の日付・曜日・時刻（日本時間）を確かめる。今日の日付、何曜日か、今何時かを聞かれたときだけ使う。",
    parameters: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
} as const;

const tokyoFormatter = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

// 例: 2026年12月12日(土) 15:04（日本時間）
// now を受け取れるようにして、テストでは決まった時刻を渡す。
export function formatCurrentDatetime(now: Date = new Date()): string {
  const parts = Object.fromEntries(
    tokyoFormatter.formatToParts(now).map((part) => [part.type, part.value]),
  );
  return `${parts.year}年${parts.month}月${parts.day}日(${parts.weekday}) ${parts.hour}:${parts.minute}（日本時間）`;
}
