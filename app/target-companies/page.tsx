import { sharedAppCore } from "@/composition/shared-app-core";
import type { BlockedCompany, Company, TargetCompany } from "@/core";
import { addTargetCompany, blockCompany, blockCompanyByName, removeTargetCompany, unblockCompany } from "./actions";
import { CompanyFilter } from "./company-filter";
import { companiesMatching, companyFilterParameter, normalizedCompanyFilter } from "./company-name-filter";

export const dynamic = "force-dynamic";

const originLabels: Record<Company["origin"], string> = {
  seed: "found by the first Daily Run",
  "job-ad": "had a Job Ad",
  user: "added by you",
};

function whereaboutsOf(company: Company): string {
  const parts = [company.location ?? "Location unknown", company.remote ? "remote" : null];
  return parts.filter((part) => part !== null).join(", ");
}

function TargetCompanyRow({ company }: { company: TargetCompany }) {
  return (
    <li className="item">
      <div>
        <h2>{company.name}</h2>
        <p className="meta">
          {whereaboutsOf(company)} · {originLabels[company.origin]}
        </p>
      </div>
      <div className="actions contact-actions">
        <form action={removeTargetCompany.bind(null, company.id)}>
          <button type="submit" className="action-button">
            Remove
          </button>
        </form>
        <form action={blockCompany.bind(null, company.name)}>
          <button type="submit" className="action-button action-button-danger">
            Block
          </button>
        </form>
      </div>
    </li>
  );
}

function BlockedCompanyRow({ company }: { company: BlockedCompany }) {
  return (
    <li className="item">
      <h2>{company.name}</h2>
      <form action={unblockCompany.bind(null, company.id)}>
        <button type="submit" className="action-button">
          Unblock
        </button>
      </form>
    </li>
  );
}

function AddTargetCompanyForm() {
  return (
    <form action={addTargetCompany} className="settings-form company-form">
      <label>
        Company name
        <input name="name" required />
      </label>
      <label>
        Location
        <input name="location" placeholder="Växjö" />
      </label>
      <label className="checkbox">
        <input type="checkbox" name="remote" />
        Hires remote
      </label>
      <div className="form-actions">
        <button type="submit">Add Target Company</button>
      </div>
    </form>
  );
}

function BlockCompanyForm() {
  return (
    <form action={blockCompanyByName} className="settings-form company-form">
      <label>
        Company name
        <input name="name" required />
      </label>
      <div className="form-actions">
        <button type="submit">Block company</button>
      </div>
    </form>
  );
}

type TargetCompaniesPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function NoMatches({ filter }: { filter: string }) {
  return <p className="empty">No companies match “{filter}”.</p>;
}

export default async function TargetCompaniesPage({ searchParams }: TargetCompaniesPageProps) {
  const filter = normalizedCompanyFilter((await searchParams)[companyFilterParameter]);
  const core = sharedAppCore();
  const allTargetCompanies = core.targetCompanies();
  const targetCompanies = companiesMatching(allTargetCompanies, filter);
  const allBlockedCompanies = core.blockedCompanies();
  const blockedCompanies = companiesMatching(allBlockedCompanies, filter);

  return (
    <section className="companies">
      <h2>Target Companies</h2>
      <p className="meta">
        Cold Contacts are only looked for here. Växjö companies come first, then remote, then the rest of Sweden.
      </p>
      <AddTargetCompanyForm />
      <CompanyFilter initialFilter={filter} />
      {allTargetCompanies.length === 0 ? (
        <p className="empty">No Target Companies yet. The first Daily Run finds employers in Växjö.</p>
      ) : targetCompanies.length === 0 ? (
        <NoMatches filter={filter} />
      ) : (
        <ul className="list">
          {targetCompanies.map((company) => (
            <TargetCompanyRow key={company.id} company={company} />
          ))}
        </ul>
      )}

      <h2>Blocked Companies</h2>
      <p className="meta">Job Ads and Contacts from a Blocked Company never appear in any tab.</p>
      <BlockCompanyForm />
      {allBlockedCompanies.length > 0 && blockedCompanies.length === 0 && <NoMatches filter={filter} />}
      {blockedCompanies.length > 0 && (
        <ul className="list">
          {blockedCompanies.map((company) => (
            <BlockedCompanyRow key={company.id} company={company} />
          ))}
        </ul>
      )}
    </section>
  );
}
