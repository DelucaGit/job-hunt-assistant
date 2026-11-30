import type {
  Agent,
  Company,
  ContactPerson,
  ContactProfile,
  FoundColdContact,
  FoundCompany,
  FoundContact,
  JobAd,
} from "@/core";

function cannedProfileFor(name: string, companyName: string, sourceUrl: string): ContactProfile {
  return {
    linkedInUrl: `https://www.linkedin.com/in/${name.toLowerCase().replace(/\W+/g, "-")}`,
    research: [{ fact: `${name} hires developers at ${companyName}`, sourceUrl }],
  };
}

export class FakeAgent implements Agent {
  private findsRecruiters = false;
  private findsColdContacts = false;
  private employers: FoundCompany[] = [];

  findRecruiterForEveryJobAd(): void {
    this.findsRecruiters = true;
  }

  findColdContactAtEveryCompany(): void {
    this.findsColdContacts = true;
  }

  listEmployers(...employers: FoundCompany[]): void {
    this.employers.push(...employers);
  }

  async findContact(jobAd: JobAd): Promise<FoundContact | null> {
    if (!this.findsRecruiters) return null;
    const name = `Recruiter for ${jobAd.title}`;
    return {
      name,
      title: "Recruiter",
      email: null,
      phone: null,
      ...cannedProfileFor(name, jobAd.employerName, jobAd.adUrl),
    };
  }

  async researchContact(person: ContactPerson, jobAd: JobAd): Promise<ContactProfile> {
    return cannedProfileFor(person.name, jobAd.employerName, jobAd.adUrl);
  }

  async findTargetCompanies(): Promise<FoundCompany[]> {
    return [...this.employers];
  }

  async findColdContacts(company: Company): Promise<FoundColdContact[]> {
    if (!this.findsColdContacts) return [];
    const name = `Developer manager at ${company.name}`;
    const sourceUrl = `https://example.se/${encodeURIComponent(company.name)}/team`;
    return [
      {
        name,
        title: "Head of development",
        email: null,
        phone: null,
        role: "developer manager",
        ...cannedProfileFor(name, company.name, sourceUrl),
      },
    ];
  }
}
