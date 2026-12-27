# Student Skill Exchange

Midterm review, SE-2413. Week 5 local demonstration. Node 24.11+ recommended. No npm install, PostgreSQL instance, secrets or internet connection are needed once Node is installed.

## Start

Extract the archive first. On Windows double-click START_WINDOWS.cmd. On macOS, Linux or Windows open this directory in a terminal and run:

    node server.mjs

Visit http://127.0.0.1:4173 and keep the terminal open. Stop with Ctrl+C. Use the address as written. A custom PORT environment variable also works with the terminal command.

## Show a complete exchange

1. Choose **Try the live demo**. The server creates a new isolated group of four sample students. Alex is active.
2. Search for Python. Aida and Dana both offer it. Only Aida wants React. Open Matches and expand **Propose an exchange**. Add an optional note and send.
3. In the strip above the page select Aida. Accept the incoming request. Only the recipient can accept it.
4. Switch to Alex, enter a topic and a venue, retain a future Astana time and save. Switch back to Aida. Confirm the saved plan. Dana sees no private exchanges.
5. Refresh or restart the server before the 8-hour session expires. Use the same browser. The plan survives. Sign out and start a new demo for a clean run.

For two independent sessions use normal and private browser windows. Register two disposable accounts with unique fictional addresses and locally chosen test passwords. Save React offered / Python wanted on one profile and the inverse on the other. Refresh Requests after the other student acts. Registered accounts share a directory separate from the demo.

## Tests

    node --test src/match.test.ts tests/core.test.mjs

The 22 tests use temporary or in-memory databases. The simulated event error in M11 is intentional. Read the pass and fail totals. See docs/test-run.txt and docs/board.csv. The PA2 rule and seven unit tests are reused in src/. The server-rendered HTML is backed by Node HTTP and SQLite. This is a local rehearsal build. Use fictional data only. Do not expose the server to a network. The planned React client, Express contract and PostgreSQL staging checks remain open.

## Evidence

The MTR report and board are in docs/. The Git bundle distributed beside the source folder carries the local tag mtr. For an exact checkout use git clone -b mtr-review MTR.bundle review. Verify git rev-parse HEAD and git rev-parse "mtr^{commit}" match. The remote project is https://github.com/HashiraOfSun/student-skill-exchange . No remote publication is implied.
