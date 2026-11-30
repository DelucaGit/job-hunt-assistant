import { openAppCore } from "@/composition/open-app-core";

async function main(): Promise<void> {
  const { core, close } = openAppCore();
  try {
    const result = await core.runDaily();
    console.log(`Daily Run finished: ${result.jobAdsFound} Job Ads found, ${result.contactsAdded} new Contacts.`);
  } finally {
    close();
  }
}

main().catch((error: unknown) => {
  console.error("Daily Run failed. Try again later.", error);
  process.exitCode = 1;
});
