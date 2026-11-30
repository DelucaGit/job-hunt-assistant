import type { ContactPerson, FoundJobAd, JobAd, JobAdSource, TargetProfile } from "@/core";

const searchUrl = "https://jobsearch.api.jobtechdev.se/search";
const adUrl = "https://jobsearch.api.jobtechdev.se/ad";
const notFoundStatus = 404;
const softwareDeveloperOccupationGroupId = "DJh5_yyF_hEM";
const maximumAdsPerSearch = "100";

type PlatsbankenAd = {
  id: string;
  webpage_url: string;
  headline: string | null;
  publication_date: string;
  application_deadline: string | null;
  last_publication_date: string | null;
  employer: { name: string | null; organization_number: string | null } | null;
  description: { text: string | null } | null;
  application_details: { url: string | null; email: string | null } | null;
  workplace_address: { municipality: string | null; city: string | null } | null;
  application_contacts: PlatsbankenContact[] | null;
  experience_required: boolean | null;
};

type PlatsbankenContact = {
  name: string | null;
  description: string | null;
  email: string | null;
  telephone: string | null;
  contact_type: string | null;
};

type PlatsbankenAdStatus = {
  removed: boolean | null;
};

type PlatsbankenSearchResponse = {
  hits: PlatsbankenAd[];
};

type Search = {
  parameters: URLSearchParams;
  remote: boolean;
};

function searchesFor(targetProfile: TargetProfile): Search[] {
  const base = {
    "occupation-group": softwareDeveloperOccupationGroupId,
    limit: maximumAdsPerSearch,
    sort: "pubdate-desc",
  };
  const locationSearches = targetProfile.locations.map((location) => ({
    parameters: new URLSearchParams({ ...base, municipality: location.platsbankenMunicipalityId }),
    remote: false,
  }));
  const remoteSearches = targetProfile.includeRemote
    ? [{ parameters: new URLSearchParams({ ...base, remote: "true" }), remote: true }]
    : [];
  return [...locationSearches, ...remoteSearches];
}

async function search(parameters: URLSearchParams): Promise<PlatsbankenAd[]> {
  const response = await fetch(`${searchUrl}?${parameters}`, { headers: { accept: "application/json" } });
  if (!response.ok) {
    throw new Error(`Platsbanken search failed with status ${response.status}`);
  }
  const body = (await response.json()) as PlatsbankenSearchResponse;
  return body.hits;
}

function applyUrlOf(ad: PlatsbankenAd): string {
  const details = ad.application_details;
  if (details?.url) return details.url;
  if (details?.email) return `mailto:${details.email}`;
  return ad.webpage_url;
}

function toContactPerson(contact: PlatsbankenContact): ContactPerson {
  return {
    name: contact.name ?? "",
    title: contact.contact_type ?? contact.description,
    email: contact.email,
    phone: contact.telephone,
  };
}

function toFoundJobAd(ad: PlatsbankenAd, remote: boolean): FoundJobAd {
  return {
    source: "platsbanken",
    sourceId: ad.id,
    title: ad.headline ?? "Untitled Job Ad",
    employerName: ad.employer?.name ?? "Unknown employer",
    employerOrganizationNumber: ad.employer?.organization_number ?? null,
    location: ad.workplace_address?.municipality ?? ad.workplace_address?.city ?? null,
    remote,
    requiresExperience: ad.experience_required ?? null,
    adUrl: ad.webpage_url,
    applyUrl: applyUrlOf(ad),
    publishedAt: ad.publication_date,
    closesAt: ad.application_deadline ?? ad.last_publication_date,
    description: ad.description?.text ?? null,
    contactPersons: (ad.application_contacts ?? []).map(toContactPerson),
  };
}

async function isRemoved(jobAd: JobAd): Promise<boolean> {
  const response = await fetch(`${adUrl}/${encodeURIComponent(jobAd.sourceId)}`, {
    headers: { accept: "application/json" },
  });
  if (response.status === notFoundStatus) return true;
  if (!response.ok) return false;
  const status = (await response.json()) as PlatsbankenAdStatus;
  return status.removed === true;
}

export class PlatsbankenJobAdSource implements JobAdSource {
  readonly name = "platsbanken";

  async findRemovedJobAds(jobAds: JobAd[]): Promise<JobAd[]> {
    const removed: JobAd[] = [];
    for (const jobAd of jobAds) {
      if (await isRemoved(jobAd)) removed.push(jobAd);
    }
    return removed;
  }

  async findJobAds(targetProfile: TargetProfile): Promise<FoundJobAd[]> {
    const adsById = new Map<string, FoundJobAd>();
    for (const { parameters, remote } of searchesFor(targetProfile)) {
      for (const ad of await search(parameters)) {
        adsById.set(ad.id, toFoundJobAd(ad, remote || adsById.get(ad.id)?.remote === true));
      }
    }
    return [...adsById.values()];
  }
}
