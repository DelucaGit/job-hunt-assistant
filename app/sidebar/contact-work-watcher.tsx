"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { contactWorkStillRunning } from "../add-job-ad/actions";

const pollIntervalMilliseconds = 3000;

export function ContactWorkWatcher({ runningAtRender }: { runningAtRender: number }) {
  const router = useRouter();

  useEffect(() => {
    if (runningAtRender === 0) return;
    let lastRunning = runningAtRender;
    const timer = setInterval(async () => {
      const running = await contactWorkStillRunning();
      if (running < lastRunning) router.refresh();
      lastRunning = running;
      if (running === 0) clearInterval(timer);
    }, pollIntervalMilliseconds);
    return () => clearInterval(timer);
  }, [runningAtRender, router]);

  return null;
}
