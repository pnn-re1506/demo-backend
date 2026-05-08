import type { Conversation } from "@/types/chat";

export function getDisplayName(
  participantId: string,
  conversation: Conversation,
  fallback?: string
): string {
  return conversation.nicknames?.[participantId] ?? fallback ?? "Unknown";
}

export function getTooltipLabel(
  participantId: string,
  conversation: Conversation,
  displayName?: string
): string {
  const nickname = conversation.nicknames?.[participantId];
  const fallback = displayName ?? "Unknown";
  return nickname ? `${nickname} (${fallback})` : fallback;
}
