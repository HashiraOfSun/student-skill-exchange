# Prototype and evaluation

## Review the clickable workflow

Open ux/index.html in a browser and enter the demo. Use synthetic profiles only. The prototype is a mockup with local state. The TypeScript proof of concept runs separately.

|Screen|Student action|Observation to record|
|---|---|---|
|Profile and skills|Save one offer and one learning goal.|Can the student tell the two lists apart?|
|Discover and matches|Search by skill, compare profiles and inspect a suggestion.|Can the student explain both directions without help?|
|Requests|Send a proposal. Switch to its recipient and accept or decline.|Is the actor and the resulting state clear?|
|Agreement|Save the topic, date, time and format after acceptance.|Can both students find the saved details?|

## Paired discovery study

Recruit five consenting university students. Prepare two equivalent synthetic tasks, Python for English and design for statistics. Each dataset has one mutual partner, two one-way candidates and five distractors. Use the same build, machine and network. Reset state and change profile identities between rounds.

P1 and P3 use manual search for task A first, P2 uses manual search for B first. P4 starts with suggestions for A and P5 with suggestions for B. Each completes the other task in the opposite mode. Hide suggestion labels in manual mode. Stop after 180 seconds or a selection. Log the first choice and the student’s explanation in pilot.csv.

Compare median seconds and result or profile views for correct paired completions. Both medians should be no higher with suggestions. Report the paired count, failures and timeouts separately. With zero complete pairs, draw no timing conclusion. Target four of five correct choices and four of five correct explanations with suggestions.

## Release checks

Run a separate end-to-end journey with a scripted partner. At least four of five must finish unaided. Test a no-match scenario separately. Block release on a critical defect or a failed Must check.

Seed 1,000 synthetic users and 10,000 skill links on staging. Run 20 virtual users for 5 minutes after 1 minute of warm-up. Cycle profile, search, match and request actions. Record build, hardware and per-route p95. Require ≤500 ms for profiles and requests, ≤1,000 ms for discovery and under 1% API errors.