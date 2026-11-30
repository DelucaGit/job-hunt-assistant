import { createHash } from "node:crypto";
import type { ContactPerson } from "./contact";

function normalizeForMatching(text: string): string {
  return text.replace(/\s+/g, " ").trim().toLowerCase();
}

function hashed(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

export function suppressionMarkersOf(person: Pick<ContactPerson, "name" | "email">, employerNames: string[]): string[] {
  const byNameAndEmployer = employerNames.map(
    (employerName) => `name:${normalizeForMatching(person.name)}|employer:${normalizeForMatching(employerName)}`,
  );
  const byEmail = person.email ? [`email:${normalizeForMatching(person.email)}`] : [];
  return [...new Set([...byNameAndEmployer, ...byEmail])].map(hashed);
}
