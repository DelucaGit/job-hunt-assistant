import type { Agent, ContactPerson, ContactProfile, FoundContact, JobAd } from "@/core";

function cannedProfileFor(name: string, jobAd: JobAd): ContactProfile {
  return {
    linkedInUrl: `https://www.linkedin.com/in/${name.toLowerCase().replace(/\W+/g, "-")}`,
    research: [{ fact: `${name} hires developers at ${jobAd.employerName}`, sourceUrl: jobAd.adUrl }],
  };
}

export class FakeAgent implements Agent {
  private findsRecruiters = false;

  findRecruiterForEveryJobAd(): void {
    this.findsRecruiters = true;
  }

  async findContact(jobAd: JobAd): Promise<FoundContact | null> {
    if (!this.findsRecruiters) return null;
    const name = `Recruiter for ${jobAd.title}`;
    return { name, title: "Recruiter", email: null, phone: null, ...cannedProfileFor(name, jobAd) };
  }

  async researchContact(person: ContactPerson, jobAd: JobAd): Promise<ContactProfile> {
    return cannedProfileFor(person.name, jobAd);
  }
}
