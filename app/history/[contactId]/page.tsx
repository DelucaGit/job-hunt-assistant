import { ContactDetailPage } from "../../contact-tab/contact-detail-page";

export const dynamic = "force-dynamic";

export default async function HistoryContactPage({ params }: { params: Promise<{ contactId: string }> }) {
  const { contactId } = await params;
  return <ContactDetailPage slug="history" contactId={contactId} />;
}
