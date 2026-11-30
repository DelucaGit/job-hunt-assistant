import os from "node:os";
import { query } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import type { JobAd, MessageDraftRequest, MessageWriter, VoiceExample, WrittenMessage } from "@/core";

const writtenMessageSchema = z.object({
  subject: z.string(),
  body: z.string().min(1),
});

const outputSchema = z.toJSONSchema(writtenMessageSchema, { target: "draft-7" });

const systemPrompt = [
  "You write one short, personal first message from a job-seeking developer to one person at a company.",
  "Use only the facts you are given and facts you find on public web pages about the company or the Job Ad. Never invent facts about the sender, the recipient or the company. If little is known about the recipient, lean on the Job Ad and the company.",
  "Connect one real project or experience of the sender to the Job Ad or the company, concretely.",
  "Sound like a real person: plain, warm, direct, a few short paragraphs, no buzzwords, no flattery, no em dashes, no lists, no phrases like 'I hope this finds you well' or 'I am excited to'.",
  "End with a simple, low-pressure question, and sign with the sender's first name.",
  "Never log in anywhere. Only use web search and web fetch on public pages.",
].join("\n");

function describeJobAd(jobAd: JobAd): string {
  return [
    `Title: ${jobAd.title}`,
    `Employer: ${jobAd.employerName}`,
    `Location: ${jobAd.location ?? "not given"}`,
    `Ad: ${jobAd.adUrl}`,
    `Text:\n${jobAd.description ?? "not stored; fetch the ad page if you need it"}`,
  ].join("\n");
}

function describeResearch(request: MessageDraftRequest): string {
  const facts = request.contactResearch ?? [];
  if (facts.length === 0) return "None gathered.";
  return facts.map((fact) => `- ${fact.fact} (source: ${fact.sourceUrl})`).join("\n");
}

function describeOwnMessages(request: MessageDraftRequest): string {
  const messages = request.aboutMe.ownMessages;
  if (messages.length === 0) return "None yet.";
  return messages.map((message) => `---\n${message}`).join("\n");
}

function describeVoiceExample(example: VoiceExample, index: number): string {
  const heading = `### Example ${index + 1}`;
  if (example.editedFrom === null) return `${heading} (sent almost as drafted)\n${example.text}`;
  return [
    `${heading} (heavily edited by the sender: learn from what they changed)`,
    `Draft they were given:\n${example.editedFrom}`,
    `What they actually sent:\n${example.text}`,
  ].join("\n");
}

function describeVoiceExamples(request: MessageDraftRequest): string {
  const examples = request.voiceExamples ?? [];
  if (examples.length === 0) return "None yet.";
  return examples.map(describeVoiceExample).join("\n\n");
}

function describeRewrite(request: MessageDraftRequest): string[] {
  const { rewrite } = request;
  if (!rewrite) return [];
  return [
    "## Rewrite the current draft",
    rewrite.instruction
      ? `Rewrite the current draft below following this instruction from the sender: ${rewrite.instruction}`
      : "Rewrite the current draft below for the Channel and language above, keeping its content.",
    "Keep everything the instruction does not ask you to change. The sender may have edited it, so keep their wording where you can.",
    `Current subject: ${rewrite.currentDraft.subject}`,
    `Current message:\n${rewrite.currentDraft.body}`,
    "",
  ];
}

function describeEarlierMessages(request: MessageDraftRequest): string {
  const messages = request.earlierMessagesToContact ?? [];
  if (messages.length === 0) return "None. This is the first message.";
  return messages.map((message) => `--- ${message.channel}, sent ${message.sentAt}\n${message.body}`).join("\n");
}

function channelInstruction(request: MessageDraftRequest): string {
  const language = `in ${request.language}`;
  switch (request.channel) {
    case "Email":
      return `Write an Email with a subject line, ${language}.`;
    case "Connection Note":
      return `Write a LinkedIn Connection Note ${language}: one or two sentences, at most ${request.maximumLength} characters including spaces, and an empty subject.`;
    case "LinkedIn Message":
      return `Write a LinkedIn Message ${language} to someone who just accepted the sender's connection request: a few short paragraphs and an empty subject.`;
  }
}

function followUpInstruction(request: MessageDraftRequest): string[] {
  if ((request.earlierMessagesToContact ?? []).length === 0) return [];
  return [
    "The sender has written to this person before (see Earlier messages). Write a follow-up: do not repeat what was said, and do not mention the same project or experience again.",
  ];
}

function promptFor(request: MessageDraftRequest): string {
  const { contact, jobAds, targetProfile } = request;
  return [
    channelInstruction(request),
    ...followUpInstruction(request),
    ...describeRewrite(request),
    jobAds.length > 0
      ? "This is about the Job Ad(s) below: refer to the specific role."
      : "There is no open Job Ad: write a genuine, curious first contact.",
    "",
    "## Recipient",
    `Name: ${contact.name}`,
    `Title: ${contact.title ?? "unknown"}`,
    "",
    "## Earlier messages to this person",
    describeEarlierMessages(request),
    "",
    "## Contact Research",
    describeResearch(request),
    "",
    "## The recipient's LinkedIn profile, pasted by the sender",
    request.pastedProfile ?? "Not pasted.",
    "",
    "## Job Ads",
    jobAds.map(describeJobAd).join("\n\n") || "None.",
    "",
    "## What the sender is looking for",
    `Roles: ${targetProfile.roles.join(", ")}`,
    `Preferred seniority: ${targetProfile.seniority.preferred}`,
    "",
    "## About the sender (the only facts you may state about them)",
    request.aboutMe.text,
    "",
    "## Messages the sender wrote themself (match this voice)",
    describeOwnMessages(request),
    "",
    "## Messages the sender sent recently (match this voice; earlier examples count more)",
    describeVoiceExamples(request),
  ].join("\n");
}

export class ClaudeMessageWriter implements MessageWriter {
  async writeMessage(request: MessageDraftRequest): Promise<WrittenMessage> {
    for await (const message of query({
      prompt: promptFor(request),
      options: {
        model: "sonnet",
        tools: ["WebSearch", "WebFetch"],
        allowedTools: ["WebSearch", "WebFetch"],
        permissionMode: "dontAsk",
        settingSources: [],
        persistSession: false,
        maxTurns: 10,
        systemPrompt,
        outputFormat: { type: "json_schema", schema: outputSchema },
        cwd: os.tmpdir(),
      },
    })) {
      if (message.type === "result") {
        if (message.subtype === "success" && !message.is_error && message.structured_output) {
          return writtenMessageSchema.parse(message.structured_output);
        }
        throw new Error(`Message Draft agent run failed: ${message.subtype}`);
      }
    }
    throw new Error("Message Draft agent run ended without a result");
  }
}
