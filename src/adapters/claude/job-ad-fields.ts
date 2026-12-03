import { z } from "zod";
import type { ContactPerson } from "@/core";

const webPagePattern = /^https?:\/\/\S+$/i;
const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/;

export const AdContactPersonSchema = z.object({
  name: z.string(),
  title: z.string().nullable(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
});

export function webPageOrNull(url: string | null): string | null {
  const trimmed = url?.trim() ?? "";
  return webPagePattern.test(trimmed) ? trimmed : null;
}

export function withoutFragment(url: string): string {
  const parsed = new URL(url);
  parsed.hash = "";
  return parsed.toString().replace(/\/$/, "");
}

export function dateOrNull(date: string | null): string | null {
  const trimmed = date?.trim() ?? "";
  return trimmed !== "" && !Number.isNaN(new Date(trimmed).getTime()) ? trimmed : null;
}

export function endOfDayOrNull(date: string | null): string | null {
  const valid = dateOrNull(date);
  return valid !== null && dateOnlyPattern.test(valid) ? `${valid}T23:59:59` : valid;
}

export function toContactPerson(person: z.infer<typeof AdContactPersonSchema>): ContactPerson {
  return { name: person.name, title: person.title, email: person.email, phone: person.phone };
}
