import { validEmailAddress } from "./contact";
import type { HistoryContact } from "./contact";
import {
  assertStatusChangeAllowed,
  changedStatus,
  dueFollowUpReason,
  followUpStatus,
  statusChangesFor,
} from "./contact-status";
import type { Clock, Storage } from "./ports";
import {
  unansweredContactCutoff,
  unansweredContactStatuses,
  untouchedContactStatuses,
  untouchedNewContactCutoff,
} from "./retention";
import { suppressionMarkersOf } from "./suppression";

export type ContactTracking = {
  existingContact(contactId: number): HistoryContact;
  recordActivity(contactId: number): void;
  enterDueFollowUps(): void;
  applyRetention(): void;
  markContacted(contactId: number): void;
  markAccepted(contactId: number): void;
  markReplied(contactId: number): void;
  saveEmail(contactId: number, email: string): void;
  dismiss(contactId: number): void;
  erase(contactId: number): void;
};

export function createContactTracking(storage: Storage, clock: Clock): ContactTracking {
  function existingContact(contactId: number): HistoryContact {
    const contact = storage.findContact(contactId);
    if (contact === null) throw new Error(`Contact ${contactId} does not exist.`);
    return contact;
  }

  function recordActivity(contactId: number): void {
    storage.recordContactActivity(contactId, clock.now().toISOString());
  }

  function changeStatus(contactId: number, status: "Contacted" | "Replied"): void {
    const contact = existingContact(contactId);
    assertStatusChangeAllowed(contact.status, status);
    storage.saveContactStatus(contactId, changedStatus(contact, status, clock.now().toISOString()));
    recordActivity(contactId);
  }

  function removeAndSuppress(contact: HistoryContact): void {
    const employerNames = [contact.companyName, ...contact.jobAds.map((jobAd) => jobAd.employerName)];
    storage.deleteContactAndSuppress(contact.id, suppressionMarkersOf(contact, employerNames));
  }

  return {
    existingContact,

    recordActivity,

    enterDueFollowUps() {
      const now = clock.now();
      for (const contact of storage.listAllContacts()) {
        const reason = dueFollowUpReason(contact, now);
        if (reason === null) continue;
        storage.saveContactStatus(contact.id, followUpStatus(contact, reason));
        storage.markContactUnseen(contact.id);
      }
    },

    applyRetention() {
      const now = clock.now();
      storage
        .listContactsLastActiveBefore(untouchedContactStatuses, untouchedNewContactCutoff(now))
        .forEach(removeAndSuppress);
      storage
        .listContactsStatusChangedBefore(unansweredContactStatuses, unansweredContactCutoff(now))
        .forEach((contact) => storage.deleteContactResearchAndPastedProfile(contact.id));
    },

    markContacted(contactId) {
      changeStatus(contactId, "Contacted");
    },

    markAccepted(contactId) {
      const contact = existingContact(contactId);
      if (!statusChangesFor(contact).includes("Accepted")) {
        throw new Error(`Contact ${contactId} has no pending connection request to accept.`);
      }
      storage.saveContactStatus(contactId, changedStatus(contact, "Accepted", clock.now().toISOString()));
      recordActivity(contactId);
    },

    markReplied(contactId) {
      changeStatus(contactId, "Replied");
    },

    saveEmail(contactId, email) {
      existingContact(contactId);
      storage.saveContactEmail(contactId, validEmailAddress(email));
      recordActivity(contactId);
    },

    dismiss(contactId) {
      const contact = existingContact(contactId);
      assertStatusChangeAllowed(contact.status, "Dismissed");
      removeAndSuppress(contact);
    },

    erase(contactId) {
      removeAndSuppress(existingContact(contactId));
    },
  };
}
