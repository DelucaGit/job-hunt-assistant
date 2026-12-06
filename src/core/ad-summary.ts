/** The few things worth knowing in a Job Ad's text, without the selling and the culture talk. */
export type AdSummary = {
  /** What the person in the role will do day to day. */
  tasks: string[];
  /** Programming languages, frameworks, platforms and tools the ad names. */
  techStack: string[];
  /** Spoken languages the ad asks for, such as Swedish or English. */
  languages: string[];
};

export class NothingToSummarizeError extends Error {
  constructor(jobAdId: number) {
    super(`Job Ad ${jobAdId} has no stored text to summarize`);
  }
}
