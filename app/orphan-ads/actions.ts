"use server";

import { revalidatePath } from "next/cache";
import { sharedAppCore } from "@/composition/shared-app-core";

export async function markOrphanAdsSeen(jobAdIds: number[]): Promise<void> {
  sharedAppCore().markOrphanAdsSeen(jobAdIds);
  revalidatePath("/", "layout");
}
