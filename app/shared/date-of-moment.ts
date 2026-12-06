// The date part (YYYY-MM-DD) of an ISO moment, for showing a day without its time.
export function dateOfMoment(moment: string): string {
  return moment.slice(0, 10);
}
