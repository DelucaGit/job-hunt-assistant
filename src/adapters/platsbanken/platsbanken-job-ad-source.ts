import type { ContactPerson, FoundJobAd, JobAdSource, TargetProfile } from "@/core";

const searchUrl = "https://jobsearch.api.jobtechdev.se/search";
const softwareDeveloperOccupationGroupId = "DJh5_yyF_hEM";
const maximumAdsPerSearch = "100";

type PlatsbankenAd = {
  id: string;
  webpage_url: string;
  headline: string | null;
  publication_date: string;
  description: { text: string | null } | null;
  employer: { name: string | null } | null;
  application_details: { url: string | null; email: string | null } | null;
  workplace_address: { municipality: string | null; city: string | null } | null;
  application_contacts: PlatsbankenContact[] | null;
};

type PlatsbankenContact = {
  name: string | null;
  description: string | null;
  email: string | null;
  telephone: string | null;
  contact_type: string | null;
};

type PlatsbankenSearchResponse = {
  hits: PlatsbankenAd[];
};

function searchesFor(targetProfile: TargetProfile): URLSearchParams[] {
  const base = {
    "occupation-group": softwareDeveloperOccupationGroupId,
    limit: maximumAdsPerSearch,
    sort: "pubdate-desc",
  };
  const locationSearches = targetProfile.locations.map(
    (location) => new URLSearchParams({ ...base, municipality: location.platsbankenMunicipalityId }),
  );
  const remoteSearches = targetProfile.includeRemote ? [new URLSearchParams({ ...base, remote: "true" })] : [];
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

function toFoundJobAd(ad: PlatsbankenAd): FoundJobAd {
  return {
    source: "platsbanken",
    sourceId: ad.id,
    title: ad.headline ?? "Untitled Job Ad",
    employerName: ad.employer?.name ?? "Unknown employer",
    location: ad.workplace_address?.municipality ?? ad.workplace_address?.city ?? null,
    adUrl: ad.webpage_url,
    applyUrl: applyUrlOf(ad),
    publishedAt: ad.publication_date,
    description: ad.description?.text ?? null,
    contactPersons: (ad.application_contacts ?? []).map(toContactPerson),
  };
}

export class PlatsbankenJobAdSource implements JobAdSource {
  async findJobAds(targetProfile: TargetProfile): Promise<FoundJobAd[]> {
    const adsById = new Map<string, PlatsbankenAd>();
    for (const parameters of searchesFor(targetProfile)) {
      for (const ad of await search(parameters)) {
        adsById.set(ad.id, ad);
      }
    }
    return [...adsById.values()].map(toFoundJobAd);
  }
}
