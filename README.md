# Job Hunt Assistant

A private, local web app that runs a Daily Run to find developer Job Ads and the people behind them, using only public sources (see [ADR 0001](docs/adr/0001-public-web-only-never-log-in-to-linkedin.md)). The domain language is in [GLOSSARY.md](GLOSSARY.md).

## Requirements

- Node.js 24 or later (the app uses the built-in `node:sqlite`)
- npm

## Install

```sh
npm install
```

## Run the app

```sh
npm run app
```

This starts the app at http://localhost:3000 and opens it in your browser. Use `npm run dev` to start it without opening the browser, or `npm run build` and `npm start` for a production build.

Press **Run now** in the app to start a Daily Run by hand.

## Run the Daily Run

```sh
npm run daily-run
```

The Daily Run fetches Job Ads from Platsbanken that match the Target Profile and stores them in `data/job-hunt.db`. Running it again updates the same Job Ads instead of adding duplicates. Set `JOB_HUNT_DB` to use another database file.

It also asks the agent to read the career pages of up to five Target Companies per run, the ones read longest ago first, so every career page is read every few days. The same Job Ad found on Platsbanken and on a career page (same company, similar title) appears once, as the version that names a contact person. A Job Ad whose application deadline has passed, that Platsbanken reports as removed, or whose career page answers "not found" becomes a Closed Ad: it leaves the tabs, and Contacts with no other open Job Ad move to the Cold Contacts tab.

## Target Companies and Cold Contacts

The first Daily Run asks the agent for employers with developers in the Target Profile's locations (Växjö first) and saves them as Target Companies. Every employer with a Job Ad is added automatically. Under **Target Companies** you can add your own companies, remove one (it is not added back automatically), or block any company. Job Ads and Contacts from a Blocked Company never appear in any tab, unless you add the Job Ad by hand.

After Ad Contacts, the Daily Run uses what is left of the daily limit to look for one Cold Contact per Target Company, preferring developer managers or CTOs, then tech leads, then IT recruiters, then developers. Each Target Company is searched at most once every 30 days. Växjö companies come first, then remote ones, then the rest of Sweden.

## Add a Job Ad by hand

Good Job Ads also show up where the Daily Run does not look, for example on consulting brokers. Press **Add Job Ad** under the Daily Run card and paste the link to the ad.

1. Press **Read page**. The agent reads the public page and fills in the Job Ad: title, employer, location, remote, published and closing date, apply link, description and contact persons.
2. Check every field and correct what is wrong. Only title and employer are required. You can edit, remove or add contact persons.
3. Press **Save**. The app takes you to where the ad landed: the Contact's row under **Ad Contacts**, or the ad under **Orphan Ads**.
4. In the background, the agent researches the contact person, or searches for one if the ad names nobody. The row updates when it is done.

Rules:

- When a consulting broker posts an ad for a client, the employer is the client you would work for. The broker's person becomes the Ad Contact, with the broker in their title, for example "Consultant manager, Upgraded".
- If the same link was already added, the app says so, links to it and saves nothing. If the same job already came from Platsbanken or a career page, the two are merged and the version that names a contact person is kept.
- An ad you add yourself is saved and shown even if its employer is a Blocked Company, and the Target Profile never filters it out. Blocking only stops what the Daily Run finds.
- Contacts from an ad you added do not count against the Daily Run's daily limit, and nothing you add is marked Unseen.
- The employer becomes a Target Company, like for any other Job Ad.
- The ad becomes a Closed Ad when its closing date passes, or when the Daily Run finds that the link answers "not found".
- If the agent cannot reach the page, the app says "Could not reach this page." If the page holds no job ad, it says "No job ad found on this page."

## Target Profile and About Me

Edit them in the app under **Target Profile** and **About Me**. They are stored in the database. On the first run they are seeded from `seed/target-profile.json` and `ABOUT-ME.md`; after that, edits in the app win and the seed files are no longer used.

There is at most one Daily Run per calendar day (local date). If today's Daily Run has already happened, or has already failed, the script skips it. Use `npm run daily-run -- --force` to run it again anyway; **Run now** in the app always runs.

## Message Drafts

A Contact with a known email address has a **Generate message** button. It asks the agent (Claude Code through the Claude Agent SDK, on your existing Claude Code login, no API key) to write an Email with a subject line from About Me, the Target Profile, the linked Job Ads and the Contact Research when there is any. The draft is in the Job Ad's language, otherwise Swedish. Edit it in the text box, copy it, send it yourself, and press **I've sent it**: the final text is saved as a Sent Message and the Contact becomes Contacted. If the agent fails, for example because the usage limit is reached, the app says to try again later. Make sure `ANTHROPIC_API_KEY` is not set, or the agent bills that API account instead.

Under a draft, quick buttons (**Shorter**, **More casual**, **More formal**, **Mention the FC Växjö app**) and a free-text instruction rewrite the current text, including your edits. The **Channel** and **Language** buttons rewrite the draft for another Channel or language; Spanish and Arabic are only used when you pick them. **Generate again** always starts over from the rules. Paste the text of the Contact's LinkedIn profile into **Pasted Profile** and press **Save and regenerate** for a sharper draft; it also counts as the Contact's profile language. Saving an empty box removes it, and it is deleted together with the Contact.

New drafts learn your voice from your recent Sent Messages: of the last 20, the five you edited most are passed as examples, and for heavily edited ones the agent also sees the draft you were given, so it learns what you changed.

## Send Emails from the app

With a Sending Account set up, an Email draft shows who it goes to and gets a **Send** button. Press it, check the recipient and subject in the confirmation, and the app sends the Email as plain text from your Gmail address through Gmail's SMTP server. It appears in your Gmail "Sent" folder like any other mail. The final text is saved as a Sent Message and the Contact Status changes exactly as with **I've sent it**, which, together with the copy buttons, stays available for sending from somewhere else. Connection Notes and LinkedIn Messages are never sent by the app.

To set it up:

1. Turn on 2-Step Verification for your Google account (an app password needs it).
2. Create an app password at <https://myaccount.google.com/apppasswords>. It stops working if you change your Google password; then create a new one.
3. Put these in `.env.local` in the project folder (it is ignored by git) and restart the app:

```sh
GMAIL_ADDRESS=you@gmail.com
GMAIL_APP_PASSWORD=abcd efgh ijkl mnop
GMAIL_FROM_NAME=Your Name
```

`GMAIL_FROM_NAME` is optional: it is the name the Contact sees next to your address. The spaces Google shows in the app password are ignored. Without `GMAIL_ADDRESS` and `GMAIL_APP_PASSWORD` the app works as before: copy the draft, send it yourself and press **I've sent it**. The app password stays on your computer and is never shown in the app or written to a log.

## Schedule the Daily Run

```sh
npm run schedule:register
```

This registers the Windows Task Scheduler task `\JobHuntAssistant\DailyRun`. It runs `scripts\daily-run.cmd` every day at 07:00 and 2 minutes after you log on, only while you are logged on (the Daily Run needs your Claude Code login). If the computer was off at 07:00, the task runs as soon as it can. Output is appended to `logs\daily-run.log`. Running the command again replaces the task instead of adding a second one. If Windows answers "Access is denied", run it once from a PowerShell started as administrator; the task still runs as you, without admin rights.

Opening the app also starts today's Daily Run if it has not happened yet. While a Daily Run is in progress the app stays usable and shows **Searching…**; a failed run shows "Try again later".

Missed days are not caught up: after several days offline there is still only one Daily Run, for today.

```sh
npm run schedule:unregister
```

This removes the task. To inspect it or start it by hand:

```powershell
Get-ScheduledTask -TaskPath "\JobHuntAssistant\" | Get-ScheduledTaskInfo
Start-ScheduledTask -TaskPath "\JobHuntAssistant\" -TaskName "DailyRun"
```

`LastTaskResult` 0 means the last run succeeded; anything else means you should check `logs\daily-run.log`.

## Test and typecheck

```sh
npm test
npm run typecheck
```

## Layout

- `src/core/`: the core module. Its public interface (`createJobHuntCore`) is what the UI, the Daily Run script and the tests call. It depends only on the interfaces in `src/core/ports.ts`.
- `src/adapters/`: the edge. Platsbanken and career page Job Ad sources, the Claude Agent SDK agent and Message Draft writer (run on your Claude Code login; keep `ANTHROPIC_API_KEY` unset), the Gmail SMTP mail sender, system clock and SQLite storage.
- `src/composition/`: wires the real adapters to the core for the app and the script.
- `app/`: the Next.js App Router UI. One folder per part of the app (`sidebar/`, `contact-tab/`, `message-draft/`, the route folders) and `shared/` for what several parts use. A component's styles are in the `.css` file with the same name next to it; `app/globals.css` only imports them, in a fixed order.
- `scripts/`: the Daily Run script, the app launcher, and the scripts that register and remove the scheduled task.
- `seed/`: the Target Profile used to seed the database on the first run.
- `tests/`: tests through the core's interface, with a fake Job Ad source, a controllable clock and in-memory SQLite (`tests/support/`).
