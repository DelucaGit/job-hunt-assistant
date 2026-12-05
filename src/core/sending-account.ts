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

/**
 * How sending an Email rejects when the Email did go out through the Sending Account but the
 * Sent Message could not be stored. It must not be sent again; "I've sent it" can still record it.
 */
export class EmailSentButNotRecordedError extends Error {
  constructor(options?: ErrorOptions) {
    super("The Email was sent, but its Sent Message could not be stored.", options);
    this.name = "EmailSentButNotRecordedError";
  }
}
