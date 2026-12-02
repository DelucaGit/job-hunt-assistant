import { redirect } from "next/navigation";
import { sharedAppCore } from "@/composition/shared-app-core";
import { tabPath } from "./tabs";

export const dynamic = "force-dynamic";

export default function HomePage() {
  redirect(tabPath(sharedAppCore().startTab()));
}
