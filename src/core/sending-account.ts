/** The codes a mail server failure is identified by. Never its text, which can carry the login exchange. */
export type SendFailureCodes = {
  code?: string | null;
  responseCode?: number | null;
};

/**
 * How a MailSender rejects when an Email did not go out through the Sending Account. Carries only
 * codes, never credentials or the mail transport's own error text. The subclasses tell why.
 */
export class EmailNotSentError extends Error {
  readonly code: string | null;
  readonly responseCode: number | null;

  constructor(message = "The Email was not sent.", { code = null, responseCode = null }: SendFailureCodes = {}) {
    super(message);
    this.name = "EmailNotSentError";
    this.code = code;
    this.responseCode = responseCode;
  }
}

/** The mail server refused to log in to the Sending Account, for example because the app password is wrong or was revoked. */
export class SendingAccountRejectedError extends EmailNotSentError {
  constructor(codes: SendFailureCodes = {}) {
    super("The mail server did not accept the Sending Account's login.", codes);
    this.name = "SendingAccountRejectedError";
  }
}

/** The mail server could not be reached: no network, a timeout or a broken connection. */
export class MailServerUnreachableError extends EmailNotSentError {
  constructor(codes: SendFailureCodes = {}) {
    super("The mail server could not be reached.", codes);
    this.name = "MailServerUnreachableError";
  }
}

/** The mail server logged in to the Sending Account but refused the Email itself, for example its recipient. */
export class EmailRejectedError extends EmailNotSentError {
  constructor(codes: SendFailureCodes = {}) {
    super("The mail server refused the Email.", codes);
    this.name = "EmailRejectedError";
  }
}

/** Sending was asked for, but no Sending Account is set up in the local environment. */
export class SendingAccountNotSetUpError extends EmailNotSentError {
  constructor() {
    super("No Sending Account is set up: GMAIL_ADDRESS and GMAIL_APP_PASSWORD are not in the environment.");
    this.name = "SendingAccountNotSetUpError";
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
