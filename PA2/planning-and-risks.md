# Weekly plan and ownership

The plan retains PA1’s 150 team hours across five two-week sprints. N and T are estimated hours for Nursultan and Tamir. They are planning values, not time records. Each row sets a reviewable weekly outcome.

|Week|Nursultan|Tamir|N / T|Dependency and exit check|
|---|---|---|---|---|
|1|Scope and user roles|Review user evidence|7 / 8|Start with the brief. Agree on one exchange journey.|
|2|Compare stack and define SRS|Compare systems and refine scope|8 / 7|Use W1 evidence. Freeze the PA1 scope.|
|3|Data model and account API design|Profile and discovery mockups|8 / 8|Use SRS. Agree on fields and response shapes.|
|4|Matching PoC, tests and ADRs|Walk through UX and review pilot tasks|9 / 7|Use W3 fields. Review PA2 with passing logic tests.|
|5|Integrate accounts, profiles and matching|Connect profile, search and match views|9 / 7|Use W4 rule. Demonstrate search against stored data.|
|6|Request transitions and agreement API|Inbox and agreement forms|8 / 8|Use W5 identities. Persist an accepted exchange.|
|7|Race, permission and load tests|Browser and keyboard checks|8 / 7|Use W6 build. Remove pilot blockers.|
|8|Measure and analyse results|Run five pilot sessions|6 / 9|After consent and W7 checks, review failures and medians.|
|9|Fix priority defects and rerun tests|Correct UX issues and repeat checks|7 / 6|Use W8 findings. Resolve critical defects.|
|10|Setup guide and release audit|Demo and defence materials|5 / 8|Use W9 build. Reproduce from a clean checkout.|
|Total|75 hours|75 hours|150|Sprint totals 30, 32, 32, 30 and 26 hours.|

## Changes since PA1

The first integrated database demonstration moves from W4 to W5 so that the team can test matching first. If integration slips, drop optional recovery and defer mobile performance tuning before reducing permission or consistency testing.

## How the team tracks contributions

YouTrack SSE-13 covers the matching and traceability review. SSE-14 covers the prototype and pilot review. Historical commits 56e65f0 and db338b5 record SRS and diagram work. Commits 1a8490f and 37fc17f record prototype and planning work. Record new review outcomes against the assigned tasks.

# Risk register and review

These planning estimates cover the remaining course weeks. Each cost is the estimated impact if the event occurs. Exposure equals probability times cost. Time is valued at an assumed 2,000 KZT per hour. The hosting row estimates a direct expense. No payment is authorised.

|Risk and trigger|P|Impact|KZT|Exposure|Owner and response|
|---|---|---|---|---|---|
|R1   No partner in more than half of pilot searches|40%|High   5 h|10000|4000|Tamir checks catalogue gaps and keeps manual search visible.|
|R2   Two decisions persist for one request|20%|High   8 h|16000|3200|Nursultan blocks release, fixes the conditional update and reruns race tests.|
|R3   Fewer than five volunteers by W7|30%|Medium   4 h|8000|2400|Tamir opens reserve slots and reports any shortfall.|
|R4   Hosting exceeds free allowance|25%|Medium   cash|12000|3000|Nursultan sets a spending alert and moves the demo to local synthetic data.|
|R5   Unrelated user sees an agreement|10%|High   10 h|20000|2000|Nursultan stops the pilot, restricts access and repeats permission checks.|
|R6   Client and API disagree on fields|30%|Medium   5 h|10000|3000|Tamir compares the schema with the failing response and adds a fixture.|

Total expected exposure is 17,600 KZT, including 3,000 KZT in direct costs. The time component is 7.3 hours. Reserve eight of the 13 hours in week 9 for corrections. Review triggers weekly and escalate access failures immediately.

## Supervisor feedback

The 23 October record approves the topic and asks the team to work independently. The scope is retained. The team still needs to review the AI-assisted work, reproduce the tests and confirm applicable national requirements. No PA2 approval is claimed.

## AI Use Statement

OpenAI ChatGPT (Codex) helped draft the report and plans, map requirements, extend diagrams, implement and run the matching tests, and prepare repository and task records. The initial SRS, three diagrams and prototype came from the project repository. No student pilot results were generated.

## References