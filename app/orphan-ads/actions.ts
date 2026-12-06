"use server";

import { revalidatePath } from "next/cache";
import { sharedAppCore } from "@/composition/shared-app-core";

export async function markOrphanAdSeen(jobAdId: number): Promise<void> {
  sharedAppCore().markOrphanAdSeen(jobAdId);
  revalidatePath("/", "layout");
}
