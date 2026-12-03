import { identifyContactPerson } from "./contact";
import type { IdentifiedContactPerson } from "./contact";
import type { JobAd } from "./job-ad";
import type { Agent, Storage } from "./ports";
import { suppressionMarkersOf } from "./suppression";

export type ContactFinding = {
  isSuppressedAt(person: IdentifiedContactPerson, employerName: string): boolean;
  searchForContact(jobAd: JobAd, foundAt: string): Promise<number>;
};

export function createContactFinding(agent: Agent, storage: Storage): ContactFinding {
  function isSuppressedAt(person: IdentifiedContactPerson, employerName: string): boolean {
    return storage.isSuppressed(suppressionMarkersOf(person, [employerName]));
  }

  return {
    isSuppressedAt,

    async searchForContact(jobAd, foundAt) {
      const found = await agent.findContact(jobAd);
      storage.markContactSearched(jobAd.id, foundAt);
      const person = found && identifyContactPerson(found, jobAd.employerName);
      if (!found || !person || isSuppressedAt(person, jobAd.employerName)) return 0;
      if (storage.linkKnownContact(person.identityKey, jobAd.id)) return 0;
      storage.saveNewAdContact(
        { ...person, linkedInUrl: found.linkedInUrl, research: found.research },
        jobAd.employerName,
        jobAd.id,
        foundAt,
      );
      return 1;
    },
  };
}
