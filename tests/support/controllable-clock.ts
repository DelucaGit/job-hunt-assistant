import type { Clock } from "@/core";

const millisecondsPerHour = 60 * 60 * 1000;
const millisecondsPerDay = 24 * millisecondsPerHour;

export class ControllableClock implements Clock {
  constructor(private current: Date) {}

  now(): Date {
    return new Date(this.current);
  }

  advanceHours(hours: number): void {
    this.current = new Date(this.current.getTime() + hours * millisecondsPerHour);
  }

  advanceDays(days: number): void {
    this.current = new Date(this.current.getTime() + days * millisecondsPerDay);
  }
}
