import type { JobHuntCore } from "@/core";
import { openAppCore } from "./open-app-core";
import type { AppCore } from "./open-app-core";

const globalForAppCore = globalThis as unknown as { jobHuntAppCore?: AppCore };

export function sharedAppCore(): JobHuntCore {
  globalForAppCore.jobHuntAppCore ??= openAppCore();
  return globalForAppCore.jobHuntAppCore.core;
}
