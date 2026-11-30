# Public web only: the agent never logs in to LinkedIn

The obvious design is an agent that logs in as the user and searches LinkedIn, reads their connections and full profiles. LinkedIn's API offers none of that, and automating a logged-in account breaks LinkedIn's terms and risks restriction or a ban, which is the worst possible outcome during a job search. So the agent only uses public sources (web search, the Platsbanken JobTech API, company career pages) and never touches the user's LinkedIn session. The user opens profiles and sends messages themself.

## Considered Options

- **Full automation with the user's LinkedIn login.** Closest to the original wish, rejected for account risk.
- **Browser extension that captures pages the user is viewing.** Rejected by the user in favour of a fully autonomous Daily Run.
- **Paid third-party LinkedIn data providers.** Rejected: cost, legal grey zone, and providers disappear (Proxycurl shut down after a LinkedIn lawsuit).

## Consequences

- Contact Research is thinner than a full profile, so the Pasted Profile exists for the user to supply the full text by hand.
- The user's own first-degree connections are not used.
