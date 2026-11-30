"use server";

import { revalidatePath } from "next/cache";
import { sharedAppCore } from "@/composition/shared-app-core";

function textField(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function refreshEverything(): void {
  revalidatePath("/", "layout");
}

export async function addTargetCompany(form: FormData): Promise<void> {
  const name = textField(form, "name");
  if (name === "") return;
  sharedAppCore().addTargetCompany({
    name,
    location: textField(form, "location") || null,
    remote: form.get("remote") === "on",
  });
  refreshEverything();
}

export async function blockCompanyByName(form: FormData): Promise<void> {
  const name = textField(form, "name");
  if (name === "") return;
  sharedAppCore().blockCompany(name);
  refreshEverything();
}

export async function blockCompany(companyName: string): Promise<void> {
  sharedAppCore().blockCompany(companyName);
  refreshEverything();
}

export async function removeTargetCompany(companyId: number): Promise<void> {
  sharedAppCore().removeTargetCompany(companyId);
  refreshEverything();
}

export async function unblockCompany(companyId: number): Promise<void> {
  sharedAppCore().unblockCompany(companyId);
  refreshEverything();
}
