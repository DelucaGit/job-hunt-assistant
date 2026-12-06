import os from "node:os";
import { query } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import type { AdSummarizer, AdSummary, JobAd } from "@/core";

const adSummarySchema = z.object({
  tasks: z.array(z.string()),
  techStack: z.array(z.string()),
  languages: z.array(z.string()),
});

const outputSchema = z.toJSONSchema(adSummarySchema, { target: "draft-7" });

const systemPrompt = [
  "You summarize job ads for a software developer who wants to see quickly what a role is about.",
  "Use only the ad text you are given. Never add anything the ad does not say.",
  "Leave out everything about culture, team spirit, benefits, perks, salary, the company's history and how to apply.",
  "Write in English, whatever language the ad is in.",
].join("\n");

function promptFor(jobAd: JobAd): string {
  return [
    "Summarize this Job Ad into three lists:",
    "- tasks: what the person will actually do in the role, as short phrases (at most 7, the most important first).",
    "- techStack: every programming language, framework, platform, database, cloud service and tool the ad names, each as its usual short name (for example C#, .NET, React, Azure, Kubernetes). Mark one the ad calls a merit, not a requirement, with \" (merit)\". Empty if the ad names none.",
    "- languages: the spoken languages the ad asks for, such as Swedish or English, with the level when the ad gives one (for example \"Swedish, fluent\"). Empty if the ad names none.",
    "",
    `Title: ${jobAd.title}`,
    `Employer: ${jobAd.employerName}`,
    "",
    "Ad text:",
    jobAd.description ?? "",
  ].join("\n");
}

function cleaned(items: string[]): string[] {
  return items.map((item) => item.trim()).filter((item) => item !== "");
}

export class ClaudeAdSummarizer implements AdSummarizer {
  async summarizeAd(jobAd: JobAd): Promise<AdSummary> {
    for await (const message of query({
      prompt: promptFor(jobAd),
      options: {
        model: "haiku",
        tools: [],
        allowedTools: [],
        permissionMode: "dontAsk",
        settingSources: [],
        persistSession: false,
        maxTurns: 3,
        systemPrompt,
        outputFormat: { type: "json_schema", schema: outputSchema },
        cwd: os.tmpdir(),
      },
    })) {
      if (message.type !== "result") continue;
      if (message.subtype === "success" && !message.is_error && message.structured_output) {
        const summary = adSummarySchema.parse(message.structured_output);
        return { tasks: cleaned(summary.tasks), techStack: cleaned(summary.techStack), languages: cleaned(summary.languages) };
      }
      throw new Error(`Ad Summary agent run failed: ${message.subtype}`);
    }
    throw new Error("Ad Summary agent run ended without a result");
  }
}
