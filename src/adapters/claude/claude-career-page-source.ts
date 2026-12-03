import { z } from "zod";
import type { FoundJobAd, JobAd, JobAdSource, TargetCompany, TargetProfile } from "@/core";
import { findGoneJobAds } from "@/adapters/web/gone-job-ads";
import { runAgent } from "./claude-agent";
import {
  AdContactPersonSchema,
  dateOrNull,
  endOfDayOrNull,
  toContactPerson,
  webPageOrNull,
  withoutFragment,
} from "./job-ad-fields";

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
      contactPersons: z.array(AdContactPersonSchema),
    }),
  ),
});

type CareerPageJobAd = z.infer<typeof CareerPageJobAdsSchema>["jobAds"][number];

function careerPagePrompt(company: TargetCompany, targetProfile: TargetProfile): string {
  const locations = targetProfile.locations.map((location) => location.name).join(", ") || "Växjö";
  return `Read the public career page of this company and list its open job ads for software developers.

Company: ${company.name}
Location: ${company.location ?? "not given"}

Find the company's own career page or the job board it links to (for example Teamtailor, Jobylon or ReachMee).
Only list job ads that are open now and fit these roles: ${targetProfile.roles.join("; ")}.
Only list job ads in Sweden: in or near ${locations}${targetProfile.includeRemote ? ", or remote" : ""}.
Each job ad needs the URL of its own page. Copy the title as written. Give dates as YYYY-MM-DD when the page shows them, otherwise null.
Fill contactPersons only with people the job ad itself names as contacts; otherwise leave it empty.
Return an empty list when the company has no such job ad or no public career page.`;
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

  findRemovedJobAds(jobAds: JobAd[]): Promise<JobAd[]> {
    return findGoneJobAds(jobAds);
  }
}
