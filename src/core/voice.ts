import type { SentMessage } from "./message-draft";

export type VoiceExample = {
  text: string;
  editedFrom: string | null;
};

export const recentSentMessagesForVoice = 20;
const maximumVoiceExamples = 5;
const heavilyEditedShare = 0.3;

type WeighedSentMessage = {
  sentMessage: SentMessage;
  editShare: number;
};

function wordsOf(text: string): string[] {
  return text.toLowerCase().match(/\S+/g) ?? [];
}

function longestCommonSubsequenceLength(first: string[], second: string[]): number {
  let previousRow = new Array<number>(second.length + 1).fill(0);
  for (const firstWord of first) {
    const row = [0];
    second.forEach((secondWord, index) => {
      row.push(firstWord === secondWord ? previousRow[index] + 1 : Math.max(previousRow[index + 1], row[index]));
    });
    previousRow = row;
  }
  return previousRow[second.length];
}

export function editShareOf(draftBody: string, finalBody: string): number {
  const draftWords = wordsOf(draftBody);
  const finalWords = wordsOf(finalBody);
  const totalWords = draftWords.length + finalWords.length;
  if (totalWords === 0) return 0;
  return 1 - (2 * longestCommonSubsequenceLength(draftWords, finalWords)) / totalWords;
}

function byWeightThenRecency(first: WeighedSentMessage, second: WeighedSentMessage): number {
  return second.editShare - first.editShare || second.sentMessage.sentAt.localeCompare(first.sentMessage.sentAt);
}

function toVoiceExample({ sentMessage, editShare }: WeighedSentMessage): VoiceExample {
  return {
    text: sentMessage.body,
    editedFrom: editShare >= heavilyEditedShare ? sentMessage.draftBody : null,
  };
}

export function chooseVoiceExamples(recentSentMessages: SentMessage[]): VoiceExample[] {
  return recentSentMessages
    .map((sentMessage) => ({ sentMessage, editShare: editShareOf(sentMessage.draftBody, sentMessage.body) }))
    .sort(byWeightThenRecency)
    .slice(0, maximumVoiceExamples)
    .map(toVoiceExample);
}
