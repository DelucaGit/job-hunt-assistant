import { sharedAppCore } from "@/composition/shared-app-core";
import { AboutMeForm } from "./about-me-form";

export const dynamic = "force-dynamic";

export default function AboutMePage() {
  const aboutMe = sharedAppCore().aboutMe();

  return (
    <section className="settings-page">
      <h2>About Me</h2>
      <p className="meta">Your background, goals and voice. Every Message Draft draws on it.</p>
      <AboutMeForm aboutMe={aboutMe} />
    </section>
  );
}
