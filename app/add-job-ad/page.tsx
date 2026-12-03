import { AddJobAdFlow } from "./add-job-ad-flow";

export default function AddJobAdPage() {
  return (
    <section className="settings-page" aria-labelledby="add-job-ad-heading">
      <h1 id="add-job-ad-heading">Add Job Ad</h1>
      <p className="meta">
        Paste the link to a job ad the Daily Run did not find. The agent reads the page, and you check the Job Ad before
        saving it.
      </p>
      <AddJobAdFlow />
    </section>
  );
}
