import { DatabaseSync } from "node:sqlite";
import { expect, test } from "vitest";
import type { ContactPerson } from "@/core";
import { migrate } from "@/adapters/sqlite/migrations";
import { createSqliteStorage } from "@/adapters/sqlite/sqlite-storage";
import { aFoundJobAd, createTestCore } from "./support/test-core";

const anna: ContactPerson = { name: "Anna Andersson", title: "Recruiter", email: "anna@example.se", phone: null };

async function aContactWithADraft(testCore = createTestCore()) {
  testCore.jobAdSource.publish(
    aFoundJobAd({ sourceId: "5000", title: "Frontend developer", employerName: "Example AB", contactPersons: [anna] }),
  );
  await testCore.core.runDaily();
  const [contact] = testCore.core.adContacts();
  const draft = await testCore.core.generateMessageDraft(contact.id);
  return { ...testCore, contactId: contact.id, draft };
}

test("an Email sent from the app keeps the Message-ID the MailSender returned", async () => {
  const { core, contactId, draft } = await aContactWithADraft();

  await core.sendEmail(contactId, { subject: draft.subject, body: draft.body });

  expect(core.sentMessages(contactId).map((sentMessage) => sentMessage.messageId)).toEqual([
    "<fake-1@example.test>",
  ]);
});

test("a Sent Message recorded through \"I've sent it\" has no Message-ID", async () => {
  const { core, contactId, draft } = await aContactWithADraft();

  core.markSent(contactId, { subject: draft.subject, body: draft.body });

  expect(core.sentMessages(contactId).map((sentMessage) => sentMessage.messageId)).toEqual([null]);
});

test("a database from before Message-IDs keeps its Sent Messages, without a Message-ID", () => {
  const database = new DatabaseSync(":memory:");
  migrate(database);
  // Undo the Message-ID migration and the one migration that came after it (Ad Summaries).
  database.exec(`
    DROP TABLE ad_summaries;
    ALTER TABLE sent_messages DROP COLUMN message_id;
    PRAGMA user_version = ${userVersionOf(database) - 2};
    INSERT INTO contacts (id, identity_key, name, found_at) VALUES (1, 'anna', 'Anna Andersson', '2026-11-01T08:00:00.000Z');
    INSERT INTO sent_messages (contact_id, channel, language, subject, body, draft_body, sent_at)
    VALUES (1, 'Email', 'Swedish', 'Hej', 'Hej Anna', 'Hej Anna!', '2026-11-02T08:00:00.000Z');
  `);

  migrate(database);

  expect(createSqliteStorage(database).listSentMessages(1)).toEqual([
    {
      id: 1,
      contactId: 1,
      channel: "Email",
      language: "Swedish",
      subject: "Hej",
      body: "Hej Anna",
      draftBody: "Hej Anna!",
      sentAt: "2026-11-02T08:00:00.000Z",
      messageId: null,
    },
  ]);
});

function userVersionOf(database: DatabaseSync): number {
  return (database.prepare("PRAGMA user_version").get() as { user_version: number }).user_version;
}
