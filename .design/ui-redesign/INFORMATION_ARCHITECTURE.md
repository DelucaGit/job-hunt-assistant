# Information Architecture: Job Hunt Assistant

## Site Map

- Start `/` -- redirects to Follow Up when any Contact is due, otherwise to Ad Contacts
- Work
  - Follow Up `/follow-up`
    - Contact `/follow-up/[contactId]`
  - Ad Contacts `/ad-contacts`
    - Contact `/ad-contacts/[contactId]`
  - Cold Contacts `/cold-contacts`
    - Contact `/cold-contacts/[contactId]`
  - Orphan Ads `/orphan-ads`
  - History `/history` (optional `?status=Contacted|Accepted|Replied|Dismissed`)
    - Contact `/history/[contactId]`
- Settings
  - Target Companies `/target-companies` (optional `?q=` while filtering)
  - Target Profile `/settings/target-profile`
  - About Me `/settings/about-me`
  - Theme -- a control in the sidebar, not a page

## Navigation Model

- **Primary navigation**: a left sidebar, always visible on desktop. Group "Work" in order of urgency: Follow Up, Ad Contacts, Cold Contacts, Orphan Ads, then a divider and History. Each work tab shows its total count and, when there is any, its new count ("12 · 3 new"). History shows no count: it is an archive, not work.
- **Secondary navigation**: inside a contact tab, the list pane is the navigation for the detail view. ↑/↓ or J/K moves through the list, Enter opens, Esc closes. History has status filter buttons above its list.
- **Utility navigation**: group "Settings" below Work: Target Companies, Target Profile, About Me, and the Theme control (System / Light / Dark). The Daily Run status card with Run now sits at the bottom of the sidebar.
- **Mobile navigation**: under 768px the sidebar becomes a menu behind a button in a top bar; the top bar shows the current tab's name. `/ad-contacts` shows only the list, `/ad-contacts/[contactId]` shows only the detail view with a back link to the list. Between 768 and 1023px the sidebar collapses to icons with counts.

## Content Hierarchy

### Contact tab: list pane (Follow Up, Ad Contacts, Cold Contacts, History)
1. Contact name and company -- the "who" decides everything else
2. Best Job Ad title (Ad Contacts, Follow Up, History) -- why this person matters
3. Channel icons: LinkedIn, email, phone -- whether you can act right away
4. New dot -- what you have not seen yet
5. Time since the last status change (Follow Up, History) -- what makes Follow Up urgent
6. Status dot (History only) -- statuses are mixed only there

### Contact tab: detail view
1. Header: name, title, company, icon links (LinkedIn profile or "Find profile", email, phone), status buttons, "…" menu with Erase -- who, how to reach them, and what you can do
2. Follow Up reason (Follow Up only) -- why this Contact is back
3. Message: Generate, the text box, "I've sent it", rewrite buttons, copy buttons -- this is the work
4. About this person: linked Job Ads, Contact Research, email address form when no email is known -- context while writing
5. Sent Messages (Follow Up and History) -- what you already said
6. Pasted Profile, collapsed -- used only to sharpen a draft

### Contact tab: empty detail view
1. "Select a Contact" with a hint about ↑/↓ and Enter
2. When the tab is empty: the tab's empty message instead (for example "No Ad Contacts yet.")

### Orphan Ads
1. Job Ad title -- what the job is
2. Employer, location, published date -- whether it is worth it
3. Links: View ad, Apply, Find contact -- the actions
4. New dot

### Target Companies
1. Filter field and Add form -- you come here to find or add one company
2. Target Company rows: name, whereabouts, origin, Remove, Block
3. Blocked Companies with Unblock

### Settings pages (Target Profile, About Me)
1. The form, unchanged in structure
2. Save status

### Sidebar
1. Work tabs with counts
2. Settings links and Theme
3. Daily Run status card: searching, finished ("Today's run · done 08:12", "+4 Job Ads, +2 Contacts", Run now) or failed (message, Try again)

## User Flows

### Morning routine
1. You open the app at `/`.
2. The app goes to Follow Up if any Contact is due, otherwise to Ad Contacts. Today's Daily Run starts in the background if it has not run yet; the status card shows "Searching…".
3. You scan the list: counts in the sidebar, new dots in the list.
4. You pick a Contact (click, or ↑/↓ and Enter). The detail view opens at `/<tab>/[contactId]` and the Contact counts as seen.
5. You write and send the message (see the next flow), or change the status.
   - If the Contact leaves the tab -> the app goes to `/<tab>` and the detail view shows "Select a Contact".
   - If the Daily Run finishes meanwhile -> counts and lists refresh; the open detail view stays.
6. You pick the next Contact, or move to the next tab in the sidebar.

### Write and send a message
1. You are in the detail view of a Contact with a Channel (email known, or a LinkedIn route).
2. You press Generate. The button shows "Writing…" in place.
   - If the agent fails -> an alert under the buttons says to try again later.
3. You edit the text, or use a rewrite button or the free-text instruction.
4. You press Copy message (and Copy subject for Email), and send it yourself outside the app.
5. You press "I've sent it". The Contact becomes Contacted, leaves the tab, and the detail view shows "Select a Contact".

### A Contact with no way to reach them
1. In the list the row shows no channel icons.
2. In the detail view the header shows "Find profile" (a LinkedIn people search) and the email address form in About this person.
   - If you save an email address -> the email icon appears and Generate Email becomes available.
   - If you give up -> Dismiss in the header.

### Follow Up
1. The sidebar shows Follow Up with a count; the app opens there.
2. The list row shows the time since your last message.
3. The detail view shows the Follow Up reason and your Sent Messages.
   - "No reply" -> write a follow-up, or mark Replied or Dismissed.
   - "Connection request not accepted" -> find an email address, mark Accepted, or Dismiss.

### Look back in History
1. You open History. The list shows newest first, with a status dot and the time since.
2. You filter by status with the buttons above the list (`/history?status=Replied`).
3. You open a Contact to see Sent Messages and change status (for example Contacted -> Replied).

### Manage Target Companies
1. You open Target Companies from Settings.
2. You type in the filter field; the list narrows as you type.
3. You Remove or Block a company, or add a new one with the form.

### Change theme
1. In the sidebar under Settings you pick System, Light or Dark.
2. The app switches immediately and remembers the choice.

## Naming Conventions

Domain words come from `GLOSSARY.md` and are used exactly.

| Concept | Label in UI | Notes |
|---------|-------------|-------|
| The work tabs group | Work | Sidebar heading. |
| The settings group | Settings | Sidebar heading. |
| A person to contact | Contact | Never "lead" or "person". |
| Contact linked to an open Job Ad | Ad Contacts | Tab name. |
| Contact with no open Job Ad | Cold Contacts | Tab name. |
| Job Ad with no Contact | Orphan Ads | Tab name. |
| Contact due for a follow-up | Follow Up | Tab name and Contact Status. |
| Finished Contacts | History | Tab name. |
| Something not yet seen | new | "3 new" in counts; the dot's screen reader label is "New". |
| The detail view with nothing picked | Select a Contact | Empty state. |
| Background search | Daily Run | "Today's run" on the status card. |
| Generated message | Message Draft | The panel shows the Channel name (Email, Connection Note, LinkedIn Message). |
| What you sent | Sent Messages | Section title in the detail view. |
| LinkedIn profile text you paste | Pasted Profile | Collapsed section title. |
| Facts about the person | Contact Research | Shown inside "About this person". |
| Context in the detail view | About this person | Section title. |
| Erase action | Erase everything about this person | Kept as today, inside the "…" menu. |
| Appearance | Theme | Options: System, Light, Dark. |

## Component Reuse Map

| Component | Used on | Behavior differences |
|-----------|---------|---------------------|
| App shell (sidebar + content area) | Every page | Collapses to icons at 768–1023px, menu button under 768px. |
| Sidebar tab link with count | Work tabs | History has no count. |
| Contact tab layout (list pane + detail outlet) | Follow Up, Ad Contacts, Cold Contacts, History | History adds status filter buttons. Under 768px only one pane shows. |
| Contact list row | Same four tabs | Best Job Ad hidden in Cold Contacts (none); time since in Follow Up and History; status dot in History only. |
| Contact detail view | Same four tabs | Follow Up reason in Follow Up; Sent Messages in Follow Up and History; Message Draft only when a Channel exists. |
| Empty detail view | Same four tabs | Text depends on whether the tab is empty. |
| Simple list row | Orphan Ads, Target Companies, Blocked Companies | Different trailing actions. |
| New dot | Contact list rows, Orphan Ad rows, sidebar counts | Counts show "· N new" instead of a dot. |
| Overflow menu ("…") | Contact detail header | Only Erase for now. |
| Form styling | Target Profile, About Me, Target Companies add form, email address form, Pasted Profile | Same field and button styles. |

## Content Growth Plan

- **History** grows with every finished Contact but is capped by six-month retention. Newest first, status filter buttons, no search, no pagination.
- **Target Companies** grows with every employer that has a Job Ad (possibly a few hundred). A filter field narrows the list as you type. No pagination.
- **Follow Up, Ad Contacts, Cold Contacts, Orphan Ads** are work queues that shrink as you work and as Job Ads close. No filters.
- Search in History can be added later if needed.

## URL Strategy

- Pattern: `/<tab>` for a list, `/<tab>/<contactId>` for a Contact in that tab. Settings stay at `/target-companies` and `/settings/<page>`.
- Dynamic segments: `contactId` is the Contact's database id. A Contact that no longer belongs in the tab shows "This Contact is no longer in <tab>" with a link to the tab it is in now.
- Query parameters: `status` on `/history` for the filter; `q` on `/target-companies` for the filter text. Both are optional and safe to share or reload.
- After a status change or "I've sent it" the app navigates to `/<tab>`.
