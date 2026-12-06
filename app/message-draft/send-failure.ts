import {
  EmailNotSentError,
  EmailRejectedError,
  EmailSentButNotRecordedError,
  MailServerUnreachableError,
  SendingAccountNotSetUpError,
  SendingAccountRejectedError,
} from "@/core";

const sendingAccountRejectedMessage =
  "The Email was not sent: Gmail did not accept the app password. It may be wrong, or revoked after a Google password change.";
const mailServerUnreachableMessage =
  "The Email was not sent: Gmail could not be reached. Check the internet connection and try again.";
const sendingAccountNotSetUpMessage = "The Email was not sent: no Sending Account is set up.";
const sentButNotRecordedMessage =
  "The Email was sent, but the app could not save it. Do not send it again: press \"I've sent it\" to save it.";
const sendFailedMessage = "The Email was not sent. Try again.";

function emailRejectedMessage({ responseCode }: EmailRejectedError): string {
  const smtpCode = responseCode === null ? "" : ` (SMTP ${responseCode})`;
  return `The Email was not sent: Gmail refused it${smtpCode}. Check the email address and try again.`;
}

/** The short message the user sees when sending an Email went wrong. Never shows the error's own text. */
export function sendFailureMessage(error: unknown): string {
  if (error instanceof EmailSentButNotRecordedError) return sentButNotRecordedMessage;
  if (error instanceof SendingAccountRejectedError) return sendingAccountRejectedMessage;
  if (error instanceof MailServerUnreachableError) return mailServerUnreachableMessage;
  if (error instanceof EmailRejectedError) return emailRejectedMessage(error);
  if (error instanceof SendingAccountNotSetUpError) return sendingAccountNotSetUpMessage;
  return sendFailedMessage;
}

/**
 * Names only the error and, for a mail server failure, its codes. The Gmail adapter already drops
 * the transport's text, which can carry the login exchange; nothing here reads an error's message.
 */
export function sendFailureLogLine(error: unknown): string {
  if (!(error instanceof Error)) return "Sending the Email failed: unknown error";
  const { code, responseCode } = error instanceof EmailNotSentError ? error : { code: null, responseCode: null };
  return `Sending the Email failed: ${error.name} code=${code ?? "none"} responseCode=${responseCode ?? "none"}`;
}
