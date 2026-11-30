import { expect, test } from "vitest";
import { createTestCore } from "./support/test-core";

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
