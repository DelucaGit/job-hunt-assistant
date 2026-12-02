import { expect, test } from "vitest";
import { aFoundJobAd, createTestCore } from "./support/test-core";

test("only one scheduled Daily Run happens per calendar day, even after several days offline", async () => {
  const { core, clock } = createTestCore();

  expect((await core.runDailyIfDue()).ran).toBe(true);
  clock.advanceHours(9);
  expect((await core.runDailyIfDue()).ran).toBe(false);

  clock.advanceDays(5);
  expect((await core.runDailyIfDue()).ran).toBe(true);
  expect((await core.runDailyIfDue()).ran).toBe(false);
});

test("a failed Daily Run is reported as failed and is not retried automatically the same day", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.failWith(new Error("Claude Code usage limit reached"));

  await expect(core.runDailyIfDue()).rejects.toThrow("usage limit");

  expect(core.dailyRunStatus().state).toBe("failed");
  expect((await core.runDailyIfDue()).ran).toBe(false);
});

test("a finished Daily Run reports when it finished and how many Job Ads it found", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "1" }), aFoundJobAd({ sourceId: "2" }));

  await core.runDaily();

  const status = core.dailyRunStatus();
  expect(status.state).toBe("finished");
  if (status.state !== "finished") return;
  expect(new Date(status.finishedAt)).toEqual(new Date("2026-12-01T07:00:00"));
  expect(status.jobAdsFound).toBe(2);
});

test("a finished Daily Run reports the Job Ads found and the Contacts added, also after a restart", async () => {
  const { core, jobAdSource, agent, restartedCore } = createTestCore();
  agent.findRecruiterForEveryJobAd();
  jobAdSource.publish(
    aFoundJobAd({ sourceId: "1", employerName: "First AB" }),
    aFoundJobAd({ sourceId: "2", employerName: "Second AB" }),
    aFoundJobAd({ sourceId: "3", employerName: "Third AB" }),
  );

  await core.runDaily();

  expect(core.dailyRunStatus()).toMatchObject({ state: "finished", jobAdsFound: 3, contactsAdded: 3 });
  expect(restartedCore().dailyRunStatus()).toMatchObject({ state: "finished", jobAdsFound: 3, contactsAdded: 3 });
});
