import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import type SMTPTransport from "nodemailer/lib/smtp-transport";
import { SendingAccountRejectedError } from "@/core";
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
      throw isLoginRefused(error) ? new SendingAccountRejectedError() : error;
    }
    return info.messageId;
  }
}

/** Nodemailer marks a refused login with code EAUTH; Gmail answers it with SMTP 535. */
function isLoginRefused(error: unknown): boolean {
  const { code, responseCode } = (error ?? {}) as { code?: unknown; responseCode?: unknown };
  return code === "EAUTH" || responseCode === 535;
}
