import { expect, test } from "vitest";
import { connectionNoteMaximumLength } from "@/core";
import { aFoundJobAd, createTestCore } from "./support/test-core";

test("rewriting a draft as a Connection Note keeps it within the Connection Note length", async () => {
  const { core, jobAdSource, messageWriter } = createTestCore();
  jobAdSource.publish(
    aFoundJobAd({
      contactPersons: [{ name: "Anna Andersson", title: "Recruiter", email: "anna@example.se", phone: null }],
    }),
  );
  await core.runDaily();
  const [contact] = core.adContacts();
  const draft = await core.generateMessageDraft(contact.id);

  const rewritten = await core.rewriteMessageDraft(contact.id, {
    currentDraft: { subject: draft.subject, body: draft.body },
    channel: "Connection Note",
  });

  expect(messageWriter.requests.at(-1)?.maximumLength).toBe(connectionNoteMaximumLength);
  expect(rewritten.channel).toBe("Connection Note");
  expect(rewritten.subject).toBe("");
});
