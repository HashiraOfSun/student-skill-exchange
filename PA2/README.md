# Student Skill Exchange • PA2

Team design review for SE-2413. Start with [the report](PA2_Student_Skill_Exchange.docx). The folder is self-contained for the matching experiment. The planned production API, database, user study and load tests are outside the experiment.

## Run from this folder
Use Node.js 24.11.1. No install, database, network or credentials required.

    node --test poc/match.test.ts
    node poc/demo.ts

Expect seven passing tests. The demo prints two snapshots. First, A sees B and C in search but only B in suggestions. Without B, A can still find C. Inputs are unique active profile records and active links to canonical skill IDs. A profile with active=false is filtered. The module expects validated data from the API. Do not pass real personal data.

## Walk through the independent UI mockup

Open [ux/index.html](ux/index.html) locally and choose the demo. As Tamir find Aida, propose React for Python, switch to Aida via the demo guide and accept in Incoming. Switch back, open Outgoing and enter a future time and format. Inspect loading and error states via the guide. This standalone mockup uses example accounts. It does not authenticate against the planned API.

## Review materials

- [SRS](SRS.md), [ordered backlog](backlog.csv) and [acceptance tests](acceptance.csv). Week numbers are targets. Test design is distinct from execution.
- [Architecture and ADRs](architecture-and-adrs.md) and [source files and exports](diagrams). Edit the three original diagrams in diagrams.net and the three SVGs in a vector editor. PNGs are exports.
- [Verification](verification.md), [blank study log](pilot.csv), [test evidence](test-run.txt), [example](demo-output.txt). Keep completed study logs out of version control.
- [Plan](planning-and-risks.md), [hours](schedule.csv), [risk register](risks.csv), [AI log](ai-log.md).
- [SSE-13](https://student-skill-exchange.youtrack.cloud/issue/SSE-13) and [SSE-14](https://student-skill-exchange.youtrack.cloud/issue/SSE-14) are review tasks. The October [supervision record](https://github.com/HashiraOfSun/student-skill-exchange/blob/42af58084341a67503a4516b31ce44258faa204f/docs/supervision/supervisor-feedback.md) is historical. No new review is implied.
- Baseline 42af580. Original SRS in docs/requirements.md, diagrams in docs/diagrams and prototype in SSE-8_UI_Prototype.zip. PA1.zip contains the December evidence. The PA2 changes preserve the earlier sources. The proposed weekly allocation is not an assertion of hours worked.
