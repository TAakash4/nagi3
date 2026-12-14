export const conversationRoles = ["user", "assistant"] as const;
export const memoryTypes = ["value", "principle", "goal", "learning", "profile"] as const;
export const memoryCandidateStatuses = ["pending", "saved", "dismissed"] as const;
export const memorySources = ["approved", "explicit", "legacy"] as const;
export const preferenceSources = ["explicit", "approved", "default"] as const;
export const projectStatuses = ["active", "paused", "completed", "archived"] as const;
export const summaryPeriodTypes = ["daily", "weekly"] as const;

export type ConversationRole = (typeof conversationRoles)[number];
export type MemoryType = (typeof memoryTypes)[number];
export type MemoryCandidateStatus = (typeof memoryCandidateStatuses)[number];
export type MemorySource = (typeof memorySources)[number];
export type PreferenceSource = (typeof preferenceSources)[number];
export type ProjectStatus = (typeof projectStatuses)[number];
export type SummaryPeriodType = (typeof summaryPeriodTypes)[number];
