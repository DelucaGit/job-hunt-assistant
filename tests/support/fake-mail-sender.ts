import type { MailSender, OutgoingEmail } from "@/core";

export class FakeMailSender implements MailSender {
  readonly sentEmails: OutgoingEmail[] = [];
  private failure: Error | null = null;

  failWith(error: Error): void {
    this.failure = error;
  }

  succeedAgain(): void {
    this.failure = null;
  }

  async sendEmail(email: OutgoingEmail): Promise<string> {
    if (this.failure) {
      throw this.failure;
    }
    this.sentEmails.push(email);
    return `<fake-${this.sentEmails.length}@example.test>`;
  }
}
