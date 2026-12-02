# Design Brief: UI Redesign

## Problem

Every morning I open the app to see who to contact next. Today every Contact is a large block that shows everything at once: details, Job Ads, research, status buttons, a red erase button and the full message draft panel. Five Contacts make a very long page. I have to scroll and read to work out what matters. I can't see how much is waiting in each tab, I can't see what is new since I last looked, and the app always opens on Orphan Ads, even when a Follow Up is due. It also looks like a plain default page, so it says little about the care that went into it.

## Solution

The app works like a calm mail client for the job hunt. A sidebar shows every tab with a count, so I can see at a glance how much is waiting and how much is new. The app opens where the most urgent work is: Follow Up when something is due, otherwise Ad Contacts. In a contact tab, a dense list on the left lets me scan Contacts in a second (who, which company, the best Job Ad, how I can reach them). When I pick one, the detail view on the right gives the message the most space, with "I've sent it" as the clear main action. When I am done with a Contact it leaves the list and the detail view waits for my next choice. A small status card shows that today's Daily Run has happened and what it found.

## Experience Principles

1. **Scan first, read second** -- The list shows only what decides "who next": name, company, best Job Ad, channel icons, and time since in Follow Up and History. Everything else lives in the detail view.
2. **The message is the work** -- In the detail view the message draft gets the most space and the clearest button. Rare or dangerous actions (Erase) are tucked into a "…" menu.
3. **Warm, but colour means something** -- The look is friendly and calm, but colour is never decoration. A colour always says something: a status, a count, a new item, a failure.

## Aesthetic Direction

- **Philosophy**: Scandinavian, with Dieter Rams discipline. Warm whites, warm greys and one soft accent; a friendly sans-serif; rounded corners. From Rams: colour is information, the list is dense and strictly aligned, motion is minimal and only for state changes.
- **Tone**: Calm, warm, focused. "One thing at a time", never urgent or noisy.
- **Reference points**: Linear (density, calm, keyboard-friendly), Things 3 (warm, friendly, ticking things off), Superhuman and Apple Mail (list and detail, focused on writing).
- **Anti-references**: CRMs such as Salesforce or HubSpot (tables, fields everywhere, stressful); job sites such as LinkedIn or Indeed (ads, blue, noise); generic AI apps (purple gradients, sparkle icons).

## Existing Patterns

- Typography: `system-ui, sans-serif`, line height 1.5, h1 1.5rem, h2 1.05rem, meta text 0.9rem. No web fonts.
- Colors: CSS variables in `app/globals.css` `:root`: `--background`, `--surface`, `--text`, `--muted`, `--border`, `--accent` (#2f5bd3), `--danger`, with a dark variant through `prefers-color-scheme`.
- Spacing: no scale, but 4, 8, 12 and 16px are used throughout. Radius 6px on buttons and inputs, 8px on cards, 999px on the status pill.
- Components: everything lives in `app/` (no component folder, no UI library, no icons, no Storybook). Reused pieces: `ContactRow`, `ContactActions`, `MessageDraftPanel`, `DraftRewriteControls`, `PastedProfileBox`, `EmailAddressForm`, `RunNowButton`, `TabNav`, settings forms and `SaveStatus`.
- Language: all UI text is English and uses the domain words from `GLOSSARY.md` exactly (Ad Contacts, Orphan Ads, Cold Contacts, Follow Up, Job Ad, Contact, Daily Run and so on).

## Component Inventory

| Component | Status | Notes |
| --- | --- | --- |
| App shell (sidebar + content) | New | Replaces the header and the tab row in `layout.tsx`. |
| Sidebar | New | Tabs with counts, Settings group, Daily Run status card at the bottom. |
| Tab link with count | Modify | From `TabNav`. Shows a total count and a "new" count. |
| Daily Run status card | Modify | From `RunNowButton`. States: searching, finished (time and summary), failed (message and Try again). |
| Theme switch | New | System / Light / Dark in the Settings group. Saved so the page renders in the right theme without a flash. |
| Start page redirect | Modify | `app/page.tsx` goes to Follow Up when anything is due, otherwise Ad Contacts. |
| Contact list (list pane) | New | Dense, keyboard-navigable list for Ad Contacts, Cold Contacts, Follow Up and History. |
| Contact list row | New | Name and company, best Job Ad, channel icons (LinkedIn, email, phone), time since (Follow Up, History), status dot (History only), new dot. |
| Contact detail view | Modify | Built from `ContactRow`. Header, "About this person", message. Empty state "Select a Contact". |
| Detail header | New | Name, title, company, icon links, status buttons, "…" menu with Erase. |
| About this person | Modify | Linked Job Ads, Contact Research, email address form. |
| Message draft panel | Modify | `MessageDraftPanel`: text box gets the most space, "I've sent it" is the primary button, rewrite buttons in one row under the text. |
| Pasted Profile | Modify | `PastedProfileBox` inside a collapsed section. |
| Overflow menu ("…") | New | Holds Erase everything about this person, with the existing confirm. |
| Icon set | New | Channel icons and a few UI icons. Small, consistent stroke style. |
| New dot | New | Marks unseen Contacts and Orphan Ads. |
| Orphan Ad list | Modify | Compact rows: title, employer, location, published date, links. New dot. |
| Target Company list | Modify | Compact rows with Remove and Block, add form, blocked list. |
| Settings forms | Modify | Target Profile and About Me: new styling only, same structure. |
| Empty states | Modify | Each tab and the empty detail view. |

## Key Interactions

- **Opening the app**: the start page goes to Follow Up if any Contact is due, otherwise to Ad Contacts. Today's Daily Run starts in the background as it does now; the status card shows "Searching…" with a calm pulsing dot and the Run now button is locked.
- **Daily Run finishes**: the card shows "Today's run · done 08:12" and a summary such as "+4 Job Ads, +2 Contacts"; lists and counts refresh. On failure the card shows a red dot, the message and Try again.
- **Picking a Contact**: click, or move with ↑/↓ (or J/K) and press Enter. The row is highlighted, the detail view shows the Contact and focus moves into the detail view. Esc closes the detail view and returns focus to the row. Opening a Contact marks it as seen: its new dot disappears and the tab's new count drops.
- **Writing a message**: Generate shows "Writing…" in place without moving the layout. Rewrite buttons apply to the current text. Copy buttons confirm with "Copied". "I've sent it" is the primary button.
- **Finishing a Contact**: after "I've sent it" or a status change the Contact leaves the tab's list and the detail view shows the empty state "Select a Contact". Nothing is picked automatically.
- **Erase**: only through the "…" menu, with the existing confirm dialog.
- **Orphan Ads**: shown as new the first time they appear; they count as seen when you leave the tab.
- **Theme**: System / Light / Dark in Settings; System is the default and follows the computer.
- **Motion**: minimal. Short fades and colour changes on hover, selection and state changes. No bounce, no decorative animation, and none at all with `prefers-reduced-motion`.

## Responsive Behavior

- **Desktop first (1024px and wider)**: sidebar, list pane and detail view side by side. The detail view gets the remaining width.
- **Tablet (768–1023px)**: the sidebar collapses to icons with counts; list and detail stay side by side.
- **Mobile (under 768px)**: the sidebar becomes a menu behind a button. List and detail view are shown one at a time; picking a Contact opens the detail view with a back button to the list. Must work cleanly; it does not need extra polish.

## Accessibility Requirements

- WCAG AA contrast (4.5:1 for text, 3:1 for icons and UI parts) in light and dark mode.
- Visible focus on everything clickable.
- Everything reachable with Tab; list navigation with ↑/↓ or J/K, Enter and Esc. Focus moves to the detail view on open and back to the row on close.
- Icons always have a text label for screen readers (for example "Has email", "LinkedIn profile"). Counts and new dots are announced as text (for example "3 new").
- The Daily Run status card and draft failures use `role="status"` and `role="alert"` as today.
- Respect `prefers-reduced-motion`.

## Out of Scope

- Keyboard shortcuts for actions (G, S, D and similar).
- Changes to core logic in `src/core`, except the one new capability needed for "new since last seen": a "seen at" value per Contact and per Orphan Ad, and the way to mark them as seen.
- Renaming domain words or rewriting UI copy beyond what the new layout needs.
- New features in the settings pages; they only get the new styling.
- A separate overview or dashboard page.
- Polishing the mobile layout beyond working cleanly.
