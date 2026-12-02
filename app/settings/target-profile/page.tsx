import { sharedAppCore } from "@/composition/shared-app-core";
import { TargetProfileForm } from "./target-profile-form";

export const dynamic = "force-dynamic";

export default function TargetProfilePage() {
  const targetProfile = sharedAppCore().targetProfile();

  return (
    <section className="settings-page">
      <h2>Target Profile</h2>
      <p className="meta">The roles, seniority, locations and employer preferences the Daily Run searches for.</p>
      <TargetProfileForm targetProfile={targetProfile} />
    </section>
  );
}
