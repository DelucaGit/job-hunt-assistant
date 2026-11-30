export const ownMessageSeparator = "---";

export function ownMessagesAsText(messages: string[]): string {
  return messages.join(`\n${ownMessageSeparator}\n`);
}
