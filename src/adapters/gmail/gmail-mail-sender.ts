import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import type SMTPTransport from "nodemailer/lib/smtp-transport";
import { EmailNotSentError, EmailRejectedError, MailServerUnreachableError, SendingAccountRejectedError } from "@/core";
import type { MailSender, OutgoingEmail } from "@/core";

export type SendingAccount = {
  address: string;
  appPassword: string;
  fromName: string | null;
};

/**
 * Sends Emails from the user's own Gmail address through smtp.gmail.com over TLS,
 * logged in with a Gmail app password. Gmail files the mail in "Sent" by itself.
 */
export class GmailMailSender implements MailSender {
  private readonly transporter: Transporter<SMTPTransport.SentMessageInfo>;
  private readonly from: { name: string; address: string } | string;

  constructor(account: SendingAccount) {
    this.transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user: account.address, pass: account.appPassword },
      logger: false,
      debug: false,
    });
    this.from = account.fromName ? { name: account.fromName, address: account.address } : account.address;
  }

  async sendEmail({ to, subject, body }: OutgoingEmail): Promise<string> {
    let info: SMTPTransport.SentMessageInfo;
    try {
      info = await this.transporter.sendMail({ from: this.from, to, subject, text: body });
    } catch (error) {
      throw emailNotSentErrorOf(error);
    }
    return info.messageId;
  }
}

/** Codes nodemailer and Node give when smtp.gmail.com cannot be reached or the connection breaks. */
const unreachableCodes = new Set([
  "ECONNECTION",
  "ETIMEDOUT",
  "ESOCKET",
  "EDNS",
  "ETLS",
  "EPROXY",
  "ECONNREFUSED",
  "ECONNRESET",
  "ENOTFOUND",
  "EAI_AGAIN",
  "ENETUNREACH",
  "EPIPE",
]);

/** Codes nodemailer gives when Gmail answered but refused the envelope or the message. */
const rejectedEmailCodes = new Set(["EENVELOPE", "EMESSAGE"]);

/**
 * Translates a nodemailer failure into a core error carrying only its codes. The error's text and
 * response can hold the login exchange, so they are dropped here and never reach the app or a log.
 */
export function emailNotSentErrorOf(error: unknown): EmailNotSentError {
  const fields = (error ?? {}) as { code?: unknown; responseCode?: unknown };
  const code = typeof fields.code === "string" ? fields.code : null;
  const responseCode = typeof fields.responseCode === "number" ? fields.responseCode : null;
  const codes = { code, responseCode };
  // Nodemailer marks a refused login with EAUTH (ENOAUTH without credentials); Gmail answers it with SMTP 535.
  if (code === "EAUTH" || code === "ENOAUTH" || responseCode === 535) return new SendingAccountRejectedError(codes);
  if (code !== null && unreachableCodes.has(code)) return new MailServerUnreachableError(codes);
  if ((code !== null && rejectedEmailCodes.has(code)) || responseCode !== null) return new EmailRejectedError(codes);
  return new EmailNotSentError(undefined, codes);
}
