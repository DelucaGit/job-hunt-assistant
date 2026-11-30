import os from "node:os";
import { query } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import { coldContactRoles } from "@/core";
import type {
  Agent,
  Company,
  ContactPerson,
  ContactProfile,
  ContactResearchFact,
  FoundColdContact,
  FoundCompany,
  FoundContact,
  JobAd,
  TargetProfile,
} from "@/core";

const webTools = ["WebSearch", "WebFetch"];

const systemPrompt = `You research people and companies for a developer looking for a job in Sweden.
Use only public web pages through web search and web fetch.
Never log in to LinkedIn or any other site, and never use a logged-in session.
A LinkedIn profile link may be recorded only when a public search result or public page shows it.
Never invent facts. Every research fact must come with the URL of the public page it was read on.
Leave a field null when the public web does not show it.`;

const ResearchFactSchema = z.object({
  fact: z.string(),
  sourceUrl: z.string(),
});

const ContactProfileSchema = z.object({
  linkedInUrl: z.string().nullable(),
  research: z.array(ResearchFactSchema),
});

const FoundContactSchema = ContactProfileSchema.extend({
  name: z.string().nullable(),
  title: z.string().nullable(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
});

const FoundColdContactsSchema = z.object({
  contacts: z.array(FoundContactSchema.extend({ role: z.enum(coldContactRoles) })),
});

const FoundCompaniesSchema = z.object({
  companies: z.array(
    z.object({
      name: z.string(),
      location: z.string().nullable(),
      remote: z.boolean(),
    }),
  ),
});

const publicLinkedInProfilePattern = /^https:\/\/(www\.|[a-z]{2}\.)?linkedin\.com\/in\/[^/?#\s]+\/?$/i;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const webPagePattern = /^https?:\/\/\S+$/i;

function publicLinkedInProfileOrNull(url: string | null): string | null {
  const trimmed = url?.trim() ?? "";
  return publicLinkedInProfilePattern.test(trimmed) ? trimmed : null;
}

function emailOrNull(email: string | null): string | null {
  const trimmed = email?.trim() ?? "";
  return emailPattern.test(trimmed) ? trimmed : null;
}

function sourcedFacts(research: ContactResearchFact[]): ContactResearchFact[] {
  return research
    .map((item) => ({ fact: item.fact.trim(), sourceUrl: item.sourceUrl.trim() }))
    .filter((item) => item.fact !== "" && webPagePattern.test(item.sourceUrl));
}

function toContactProfile(output: z.infer<typeof ContactProfileSchema>): ContactProfile {
  return { linkedInUrl: publicLinkedInProfileOrNull(output.linkedInUrl), research: sourcedFacts(output.research) };
}

function describeJobAd(jobAd: JobAd): string {
  return [
    `Title: ${jobAd.title}`,
    `Employer: ${jobAd.employerName}`,
    `Location: ${jobAd.location ?? "not given"}`,
    `Ad: ${jobAd.adUrl}`,
  ].join("\n");
}

const researchInstructions = `Gather Contact Research: a few short public facts about the person and the company that a personal message could draw on, such as their role, how long they have worked there, talks or posts they have published, the company's products, tech stack or recent news. Each fact needs the URL it was read on.`;

function findContactPrompt(jobAd: JobAd): string {
  return `Find the recruiter or hiring manager for this Job Ad.

${describeJobAd(jobAd)}

Read the ad first; it may name a contact person. Otherwise search the public web for the person most likely responsible for hiring developers for this role at this employer.
If you cannot find a real, named person, return null for name.
Record their public LinkedIn profile link if one shows up in public search results, and their work email if it is published.
${researchInstructions}`;
}

function researchContactPrompt(person: ContactPerson, jobAd: JobAd): string {
  return `This person is named as the contact for a Job Ad.

Name: ${person.name}
Title: ${person.title ?? "not given"}
${describeJobAd(jobAd)}

Find their public LinkedIn profile link if one shows up in public search results.
${researchInstructions}`;
}

function findTargetCompaniesPrompt(targetProfile: TargetProfile): string {
  const locations = targetProfile.locations.map((location) => location.name).join(", ") || "Växjö";
  return `List employers that have their own software developers working in or near ${locations}, Sweden.

The developer is looking for these roles: ${targetProfile.roles.join("; ")}.
Include product companies, consultancies and in-house IT departments where developers work on site in ${locations}.
${targetProfile.includeRemote ? "You may also include a few companies elsewhere in Sweden that hire developers fully remote; mark them remote and give their real location." : "Do not include companies outside these locations."}
Only list real companies you have seen on public web pages. Use each company's usual name. Return at most 30 companies.`;
}

function findColdContactsPrompt(company: Company): string {
  return `Find people at this company whom a developer looking for a job could write to, even though there is no open Job Ad.

Company: ${company.name}
Location: ${company.location ?? "not given"}

Look for real, named people who work there now, in this order of preference:
1. developer manager: head of development, engineering manager, CTO or similar
2. tech lead: tech lead, lead developer or architect
3. it recruiter: a recruiter or talent acquisition person who hires developers
4. developer: a software developer
Return up to three people, each with the role category above that fits them best.
Record their public LinkedIn profile link if one shows up in public search results, and their work email if it is published.
${researchInstructions}`;
}

function toFoundColdContact(output: z.infer<typeof FoundColdContactsSchema>["contacts"][number]): FoundColdContact | null {
  const name = output.name?.trim() ?? "";
  if (name === "") return null;
  return {
    name,
    title: output.title,
    email: emailOrNull(output.email),
    phone: output.phone,
    role: output.role,
    ...toContactProfile(output),
  };
}

export async function runAgent<Schema extends z.ZodType>(prompt: string, schema: Schema): Promise<z.infer<Schema>> {
  const conversation = query({
    prompt,
    options: {
      model: "sonnet",
      tools: webTools,
      allowedTools: webTools,
      disallowedTools: ["Bash", "Read", "Write", "Edit"],
      permissionMode: "dontAsk",
      settingSources: [],
      persistSession: false,
      maxTurns: 20,
      systemPrompt,
      outputFormat: { type: "json_schema", schema: z.toJSONSchema(schema, { target: "draft-7" }) },
      cwd: os.tmpdir(),
    },
  });
  for await (const message of conversation) {
    if (message.type !== "result") continue;
    if (message.subtype === "success" && !message.is_error && message.structured_output) {
      return schema.parse(message.structured_output);
    }
    throw new Error(`Agent run failed: ${message.subtype}`);
  }
  throw new Error("Agent run ended without a result");
}

export class ClaudeAgent implements Agent {
  async findContact(jobAd: JobAd): Promise<FoundContact | null> {
    const output = await runAgent(findContactPrompt(jobAd), FoundContactSchema);
    const name = output.name?.trim() ?? "";
    if (name === "") return null;
    return {
      name,
      title: output.title,
      email: emailOrNull(output.email),
      phone: output.phone,
      ...toContactProfile(output),
    };
  }

  async researchContact(person: ContactPerson, jobAd: JobAd): Promise<ContactProfile> {
    return toContactProfile(await runAgent(researchContactPrompt(person, jobAd), ContactProfileSchema));
  }

  async findTargetCompanies(targetProfile: TargetProfile): Promise<FoundCompany[]> {
    const output = await runAgent(findTargetCompaniesPrompt(targetProfile), FoundCompaniesSchema);
    return output.companies;
  }

  async findColdContacts(company: Company): Promise<FoundColdContact[]> {
    const output = await runAgent(findColdContactsPrompt(company), FoundColdContactsSchema);
    return output.contacts.map(toFoundColdContact).filter((contact) => contact !== null);
  }
}
