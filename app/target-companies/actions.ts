"use server";

import { revalidatePath } from "next/cache";
import { sharedAppCore } from "@/composition/shared-app-core";
import { checkboxField, textField } from "../shared/form-fields";

function refreshEverything(): void {
  revalidatePath("/", "layout");
}

export async function addTargetCompany(form: FormData): Promise<void> {
  const name = textField(form, "name");
  if (name === "") return;
  sharedAppCore().addTargetCompany({
    name,
    location: textField(form, "location") || null,
    remote: checkboxField(form, "remote"),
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
