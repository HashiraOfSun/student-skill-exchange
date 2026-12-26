# Who interacts with the platform

![system-context](diagrams/system-context.png)

The same student can take either role. A meeting link is an optional detail shared by participants. The system does not create meetings or send profile data to a video provider. Building a call service would add infrastructure beyond the agreement workflow.

![use-case](diagrams/use-case.png)

Visitors register or sign in. A signed-in student manages skills, discovers peers and proposes an exchange. Only the recipient decides on an incoming request. The sender can cancel while it is pending. An automatic booking would bypass consent, so the request service checks the actor and status on every transition.

Implementation links   FR-AUTH-01–03, FR-REQ-01–05 and FR-AGR-01–03. The source files and PNG exports are under diagrams/.

# Components and deployment

![component-diagram](diagrams/component-diagram.png)

## ADR 01   One modular API

Use a React and TypeScript client built with Vite and an Express API on Node.js. The browser renders results. The API validates inputs and permissions, then calls profile, search, matching or request logic. NFR-SEC-02 requires object checks even when a client hides the controls.

Separate services would let discovery scale independently but would distribute authentication and failure handling across processes. A single API keeps one transaction boundary. Revisit the choice if profiling shows matching delays unrelated requests under the load on page 7.

![deployment](diagrams/deployment.png)

For the pilot, serve static assets and /v1 from one HTTPS origin. Only the API connects to the private database. This avoids separate client hosting and cross-origin session handling. Keep secrets outside source control and restrict deployment to synthetic data until the hosting review is complete.

# Data and request integrity

![data-model](diagrams/data-model.png)

StudentSkill records each direction separately so a student can remove an offer without losing a goal. Requests retain the two proposed catalogue IDs. Each request has a history and at most one current agreement. Storing free text alone would make equivalent skill names difficult to compare.

![sequence](diagrams/sequence.png)

## ADR 02   Commit status and history together

Use PostgreSQL for durable request history. SQLite would simplify local setup and supports transactions, but concurrent writes are more constrained. PostgreSQL adds a service to operate and enables conditional row updates under concurrent activity.

The API checks the session and updates only the named recipient’s pending request. A competing cancellation can also succeed only from pending. If no row changes, return a conflict for a stale action. Reject an unrelated actor before disclosing the status. A failed event insert rolls back the update. Return success only after commit.

Test FR-REQ-05 and NFR-REL-01 by racing accept against cancel. Exactly one transition must persist. Then force a failed insert on a new request and verify that its state is still pending.

# Testing reciprocal matching

## ADR 03   Explain both directions

The technical risk is a false suggestion. A student who teaches English might have no interest in Python. A one-way search is useful for discovery but cannot establish mutual fit. The first release uses exact catalogue IDs. It does not need historical ratings or a trained model.

For each other active student, intersect my offers with their goals and their offers with my goals. Keep the student only when both intersections contain a skill. Return both lists so the interface can explain the result. This rule can miss synonyms. Use a shared catalogue and keep manual search available.

|Synthetic profile|Offers|Wants|Result for A|
|---|---|---|---|
|A   Current user|Python|English|Excluded from both lists|
|B   Mutual|English|Python|Search and suggestions|
|C   One way|English|Statistics|Search only|

## Observed results

With A, B and C, the demo returned B and C for English search and only B for reciprocal suggestions. Removing B produced an empty suggestion list and kept C in search. A missing offer or goal produced a different status that identifies the missing field.

|Check|Outcome in Node.js 24.11.1|
|---|---|
|Eligibility and explanation|Self and inactive candidates excluded. Duplicate skills did not repeat in the explanation.|
|Empty and incomplete inputs|The fallback retained C. Incomplete profiles received the relevant prompt code.|
|Account and search checks|Inactive requester rejected. One-way results remained searchable.|
|Exhaustive small catalogue|Four possible subsets for each of four skill lists gave 256 cases. All agreed with an independent pair enumeration.|

## Reproduction

From PA2/ run node --test poc/match.test.ts and node poc/demo.ts with Node 24.11.1. No package installation is required. Seven tests passed and none failed. The raw outputs are in test-run.txt and demo-output.txt.

The experiment checks the pure rule on prepared data. It cannot establish how common mutual matches are, how quickly the database serves requests or whether a student will agree to teach.