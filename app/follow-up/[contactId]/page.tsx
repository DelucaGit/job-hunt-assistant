import { ContactDetailPage } from "../../contact-tab/contact-detail-page";

export const dynamic = "force-dynamic";

export default async function FollowUpContactPage({ params }: { params: Promise<{ contactId: string }> }) {
  const { contactId } = await params;
  return <ContactDetailPage slug="follow-up" contactId={contactId} />;
}
