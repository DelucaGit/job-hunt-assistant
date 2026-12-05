import type { MessageDraftRequest, MessageWriter, WrittenMessage } from "@/core";

export class FakeMessageWriter implements MessageWriter {
  readonly requests: MessageDraftRequest[] = [];
  private failure: Error | null = null;

  failWith(error: Error): void {
    this.failure = error;
  }

  succeedAgain(): void {
    this.failure = null;
  }

  async writeMessage(request: MessageDraftRequest): Promise<WrittenMessage> {
    if (this.failure) {
      throw this.failure;
    }
    this.requests.push(request);
    return {
      subject: `Hello ${request.contact.name}`,
      body: `A ${request.language} ${request.channel} to ${request.contact.name}.`,
    };
  }
}
