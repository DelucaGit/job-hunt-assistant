export const companyFilterParameter = "filter";

export function normalizedCompanyFilter(value: string | string[] | undefined): string {
  const first = Array.isArray(value) ? value[0] : value;
  return (first ?? "").trim();
}

export function companiesMatching<T extends { name: string }>(companies: T[], filter: string): T[] {
  const needle = filter.trim().toLocaleLowerCase("sv");
  if (needle === "") {
    return companies;
  }
  return companies.filter((company) => company.name.toLocaleLowerCase("sv").includes(needle));
}
