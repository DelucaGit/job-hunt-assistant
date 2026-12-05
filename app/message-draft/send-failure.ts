import { EmailSentButNotRecordedError, SendingAccountRejectedError } from "@/core";

const sendingAccountRejectedMessage =
  "The Email was not sent: Gmail did not accept the app password. It may be wrong, or revoked after a Google password change.";
const sentButNotRecordedMessage =
  "The Email was sent, but the app could not save it. Do not send it again: press \"I've sent it\" to save it.";
const sendFailedMessage = "The Email was not sent. Try again.";

/** The short message the user sees when sending an Email went wrong. Never shows the error's own text. */
export function sendFailureMessage(error: unknown): string {
  if (error instanceof EmailSentButNotRecordedError) return sentButNotRecordedMessage;
  if (error instanceof SendingAccountRejectedError) return sendingAccountRejectedMessage;
  return sendFailedMessage;
}

/**
 * Names only the error, its SMTP code and response code: the full error from the mail
 * transport can carry the login exchange, and the app password must never reach a log.
 */
export function sendFailureLogLine(error: unknown): string {
  if (!(error instanceof Error)) return "Sending the Email failed: unknown error";
  const { code, responseCode } = error as Error & { code?: unknown; responseCode?: unknown };
  return `Sending the Email failed: ${error.name} code=${String(code ?? "none")} responseCode=${String(responseCode ?? "none")}`;
}
