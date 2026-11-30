import { z } from "zod";
import type { ContactPerson, FoundJobAd, JobAd, JobAdSource, TargetCompany, TargetProfile } from "@/core";
import { runAgent } from "./claude-agent";

const goneStatuses = new Set([404, 410]);
const removalCheckTimeoutMilliseconds = 15_000;
const webPagePattern = /^https?:\/\/\S+$/i;
const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/;

const CareerPageContactSchema = z.object({
  name: z.string(),
  title: z.string().nullable(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
});

const CareerPageJobAdsSchema = z.object({
  jobAds: z.array(
    z.object({
      title: z.string(),
      url: z.string(),
      applyUrl: z.string().nullable(),
      location: z.string().nullable(),
      remote: z.boolean(),
      requiresExperience: z.boolean().nullable(),
      publishedAt: z.string().nullable(),
      closesAt: z.string().nullable(),
      description: z.string().nullable(),
      contactPersons: z.array(CareerPageContactSchema),
    }),
  ),
});

type CareerPageJobAd = z.infer<typeof CareerPageJobAdsSchema>["jobAds"][number];

function careerPagePrompt(company: TargetCompany, targetProfile: TargetProfile): string {
  const locations = targetProfile.locations.map((location) => location.name).join(", ") || "Växjö";
  return `Read the public career page of this company and list its open vacancies for software developers.

Company: ${company.name}
Location: ${company.location ?? "not given"}

Find the company's own career page or the job board it links to (for example Teamtailor, Jobylon or ReachMee).
Only list vacancies that are open now and fit these roles: ${targetProfile.roles.join("; ")}.
Only list vacancies in Sweden: in or near ${locations}${targetProfile.includeRemote ? ", or remote" : ""}.
Each vacancy needs the URL of its own page. Copy the title as written. Give dates as YYYY-MM-DD when the page shows them, otherwise null.
Fill contactPersons only with people the vacancy itself names as contacts; otherwise leave it empty.
Return an empty list when the company has no such vacancy or no public career page.`;
}

function webPageOrNull(url: string | null): string | null {
  const trimmed = url?.trim() ?? "";
  return webPagePattern.test(trimmed) ? trimmed : null;
}

function withoutFragment(url: string): string {
  const parsed = new URL(url);
  parsed.hash = "";
  return parsed.toString().replace(/\/$/, "");
}

function dateOrNull(date: string | null): string | null {
  const trimmed = date?.trim() ?? "";
  return trimmed !== "" && !Number.isNaN(new Date(trimmed).getTime()) ? trimmed : null;
}

function endOfDayOrNull(date: string | null): string | null {
  const valid = dateOrNull(date);
  return valid !== null && dateOnlyPattern.test(valid) ? `${valid}T23:59:59` : valid;
}

function toContactPerson(person: z.infer<typeof CareerPageContactSchema>): ContactPerson {
  return { name: person.name, title: person.title, email: person.email, phone: person.phone };
}

function toFoundJobAd(company: TargetCompany, ad: CareerPageJobAd, readAt: string): FoundJobAd | null {
  const url = webPageOrNull(ad.url);
  const title = ad.title.trim();
  if (url === null || title === "") return null;
  const adUrl = withoutFragment(url);
  return {
    source: "career-page",
    sourceId: adUrl,
    title,
    employerName: company.name,
    employerOrganizationNumber: null,
    location: ad.location?.trim() || company.location,
    remote: ad.remote,
    requiresExperience: ad.requiresExperience,
    adUrl,
    applyUrl: webPageOrNull(ad.applyUrl) ?? adUrl,
    publishedAt: dateOrNull(ad.publishedAt) ?? readAt,
    closesAt: endOfDayOrNull(ad.closesAt),
    description: ad.description?.trim() || null,
    contactPersons: ad.contactPersons.map(toContactPerson),
  };
}

async function isGone(jobAd: JobAd): Promise<boolean> {
  try {
    const response = await fetch(jobAd.adUrl, {
      redirect: "follow",
      signal: AbortSignal.timeout(removalCheckTimeoutMilliseconds),
    });
    return goneStatuses.has(response.status);
  } catch {
    return false;
  }
}

export class ClaudeCareerPageSource implements JobAdSource {
  readonly name = "career-page";

  async findJobAds(targetProfile: TargetProfile, careerPagesToRead: TargetCompany[]): Promise<FoundJobAd[]> {
    const found: FoundJobAd[] = [];
    for (const company of careerPagesToRead) {
      const output = await runAgent(careerPagePrompt(company, targetProfile), CareerPageJobAdsSchema);
      const readAt = new Date().toISOString();
      found.push(...output.jobAds.map((ad) => toFoundJobAd(company, ad, readAt)).filter((ad) => ad !== null));
    }
    return found;
  }

  async findRemovedJobAds(jobAds: JobAd[]): Promise<JobAd[]> {
    const removed: JobAd[] = [];
    for (const jobAd of jobAds) {
      if (await isGone(jobAd)) removed.push(jobAd);
    }
    return removed;
  }
}
