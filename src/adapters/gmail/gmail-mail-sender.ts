import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import type SMTPTransport from "nodemailer/lib/smtp-transport";
import type { MailSender, OutgoingEmail } from "@/core";

export type GmailAccount = {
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

  constructor(account: GmailAccount) {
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
    const info = await this.transporter.sendMail({ from: this.from, to, subject, text: body });
    return info.messageId;
  }
}
