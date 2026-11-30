import type { Clock } from "@/core";

const millisecondsPerDay = 24 * 60 * 60 * 1000;

export class ControllableClock implements Clock {
  constructor(private current: Date) {}

  now(): Date {
    return new Date(this.current);
  }

  advanceDays(days: number): void {
    this.current = new Date(this.current.getTime() + days * millisecondsPerDay);
  }
}
