import { openAppCore } from "@/composition/open-app-core";
import type { JobHuntCore } from "@/core";

function wantsForcedRun(): boolean {
  return process.argv.includes("--force");
}

async function runDailyRun(core: JobHuntCore): Promise<void> {
  if (wantsForcedRun()) {
    const result = await core.runDaily();
    console.log(`Daily Run finished: ${result.jobAdsFound} Job Ads found, ${result.contactsAdded} new Contacts.`);
    return;
  }
  const outcome = await core.runDailyIfDue();
  if (outcome.ran) {
    console.log(`Daily Run finished: ${outcome.jobAdsFound} Job Ads found, ${outcome.contactsAdded} new Contacts.`);
  } else {
    console.log("Daily Run skipped: today's Daily Run has already happened. Use --force to run it again.");
  }
}

async function main(): Promise<void> {
  const { core, close } = openAppCore();
  try {
    await runDailyRun(core);
  } finally {
    close();
  }
}

main().catch((error: unknown) => {
  console.error(`[${new Date().toISOString()}] Daily Run failed. Try again later.`, error);
  process.exitCode = 1;
});
