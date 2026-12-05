/**
 * How a MailSender rejects when the mail server refuses to log in to the Sending Account,
 * for example because the app password is wrong or was revoked. Carries no credentials.
 */
export class SendingAccountRejectedError extends Error {
  constructor() {
    super("The mail server did not accept the Sending Account's login.");
    this.name = "SendingAccountRejectedError";
  }
}
