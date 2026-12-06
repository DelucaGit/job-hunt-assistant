# Job Hunt Assistant

A personal tool that finds developer job opportunities and the people behind them every day, using only public sources, and drafts a personal message to each person.

## Language

### Opportunities

**Job Ad**:
A published vacancy for a role the user is targeting.
_Avoid_: Listing, posting, vacancy

**Closed Ad**:
A Job Ad that has expired or been removed; its Contacts become Cold Contacts.
_Avoid_: Expired, archived, inactive ad

**Contact**:
A real person found on the public web whom the user could reach out to about work.
_Avoid_: Lead, connection, prospect

**Ad Contact**:
A Contact linked to one or more Job Ads, such as the recruiter or hiring manager named for them.
_Avoid_: Recruiter (a recruiter can also be a Cold Contact)

**Cold Contact**:
A Contact with no linked Job Ad, such as a developer manager at an interesting company.
_Avoid_: Cold lead, prospect

**Orphan Ad**:
A Job Ad for which no Contact has been found.
_Avoid_: Unmatched ad, ad without contact

**Ad Summary**:
The tasks, tech and spoken languages of a Job Ad, written by the agent from the ad's stored text, without the culture talk and the perks; written again when the text changes.
_Avoid_: Abstract, digest, TL;DR

**Unseen**:
A Contact or Orphan Ad the user has not opened yet in its tab; shown as a dot, and counted as "N new" in the sidebar.
_Avoid_: New (that is a Contact Status), unread, fresh

### Targeting

**Daily Run**:
The once-a-day search that finds new Job Ads and Contacts matching the Target Profile.
_Avoid_: Job, sync, crawl, scan

**Target Profile**:
The roles, seniority, locations and employer preferences that decide what counts as relevant.
_Avoid_: Filters, criteria, preferences

**Target Company**:
An employer the user wants to work for, and the only place Cold Contacts are looked for.
_Avoid_: Lead company, account, prospect

**Blocked Company**:
An employer whose Job Ads and Contacts must never be shown, unless you add its Job Ad by hand.
_Avoid_: Blacklist, excluded company

### Outreach

**Message Draft**:
A personal message written for one Contact that the user edits and then sends themself, by copying it elsewhere or, for an Email, from inside the app through the Sending Account.
_Avoid_: Template, AI message

**Sent Message**:
The final text of a Message Draft, including the user's edits, at the moment the user marks it as sent or the app sends it as an Email; recent ones teach future drafts the user's voice. One the app sent keeps the Email's Message-ID, for matching replies later.
_Avoid_: Outbox, history

**Sending Account**:
The user's own Gmail address that the app sends Emails from, logged in with a Gmail app password set in the local environment. Without it, the app only offers copying and "I've sent it". It never sends on LinkedIn.
_Avoid_: Mailbox, SMTP account

**Channel**:
The way a Message Draft reaches a Contact: Email, Connection Note or LinkedIn Message.
_Avoid_: Medium, platform

**Email**:
The preferred Channel, used whenever the Contact's email address is known.

**Connection Note**:
The short note attached to a LinkedIn connection request, used when no email address is known.
_Avoid_: Invite, InMail

**LinkedIn Message**:
A longer message sent on LinkedIn after the Contact has accepted the connection request.
_Avoid_: DM, InMail

**Contact Research**:
The public facts gathered about a Contact and their company, each with its source, which a Message Draft may draw on.
_Avoid_: Dossier, profile data, enrichment

**Pasted Profile**:
The full text of a Contact's LinkedIn profile, copied in by the user to sharpen a Message Draft.
_Avoid_: Scraped profile, imported profile

**About Me**:
The user's own background, goals and writing voice, which every Message Draft draws on.
_Avoid_: Bio, CV, profile

**Contact Status**:
Where a Contact stands in the outreach: New, Contacted, Accepted, Replied, Follow Up or Dismissed.
_Avoid_: State, stage, pipeline step

**New**:
A Contact found by the agent that the user has not acted on yet.

**Contacted**:
A Contact to whom the user has sent the first Email or Connection Note.
_Avoid_: Sent, reached out

**Accepted**:
A Contact who has accepted the user's LinkedIn connection request but has not yet replied.
_Avoid_: Connected

**Replied**:
A Contact who has answered the user's message.
_Avoid_: Responded, converted

**Follow Up**:
A Contact who needs another nudge: no reply seven days after the last message, or a connection request not accepted within fourteen days.
_Avoid_: Reminder, stale

**Dismissed**:
A Contact the user has marked as not relevant, never to be shown again.
_Avoid_: Rejected, hidden, deleted
