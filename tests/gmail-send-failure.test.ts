import { expect, test } from "vitest";
import { EmailNotSentError, EmailRejectedError, MailServerUnreachableError, SendingAccountRejectedError } from "@/core";
import { emailNotSentErrorOf } from "@/adapters/gmail/gmail-mail-sender";

const secretText = "Invalid login: 535-5.7.8 user=me@gmail.com pass=abcd efgh ijkl mnop";

function aNodemailerError(fields: { code?: string; responseCode?: number }) {
  return Object.assign(new Error(secretText), { response: secretText, ...fields });
}

function expectNoRawText(error: Error) {
  expect(error.message).not.toContain("pass=");
  expect(JSON.stringify(error)).not.toContain("pass=");
  expect(error.cause).toBeUndefined();
}

test("a refused login becomes SendingAccountRejectedError", () => {
  for (const fields of [{ code: "EAUTH" }, { responseCode: 535 }]) {
    const error = emailNotSentErrorOf(aNodemailerError(fields));

    expect(error).toBeInstanceOf(SendingAccountRejectedError);
    expectNoRawText(error);
  }
});

test("a network failure becomes MailServerUnreachableError", () => {
  for (const code of ["ECONNECTION", "ETIMEDOUT", "ESOCKET", "EDNS"]) {
    const error = emailNotSentErrorOf(aNodemailerError({ code }));

    expect(error).toBeInstanceOf(MailServerUnreachableError);
    expect(error.code).toBe(code);
    expectNoRawText(error);
  }
});

test("Gmail refusing the message becomes EmailRejectedError carrying only its codes", () => {
  const error = emailNotSentErrorOf(aNodemailerError({ code: "EENVELOPE", responseCode: 550 }));

  expect(error).toBeInstanceOf(EmailRejectedError);
  expect({ code: error.code, responseCode: error.responseCode }).toEqual({ code: "EENVELOPE", responseCode: 550 });
  expectNoRawText(error);
});

test("any other failure becomes a plain EmailNotSentError without its text", () => {
  const error = emailNotSentErrorOf(new Error(secretText));

  expect(error.constructor).toBe(EmailNotSentError);
  expectNoRawText(error);
});
