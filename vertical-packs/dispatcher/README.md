# Dispatcher pack

For small businesses that send people to jobs: plumbing, heating and cooling, electrical, cleaning, mobile repair. Requests come in, are sorted, answered and scheduled, and late jobs are handled before the next customer calls. The dispatcher approves; the app drafts.

**Status: a draft. Specs, an interview guide and tested rules. No app has been built from it, and the Builder does not offer it.** The first build waits for a real shop.

- `specs/contract.md`: what it is, where the model is used and where it is not, and the promises.
- `specs/requirements.json`: five epics, each useful and quoted alone.
- `specs/domain-model.json`, `experience.json`, `edges.json`, `stack.json`, `SPEC_GAPS.md`: the records, the pages, the odd cases, the decisions and what is still open.
- `interview.md`: the written guide Scout follows.
- `brief.example.json`: an invented shop.
- `reference/`: the rules as code, copied into the app as written: urgency, scheduling, delays, approvals, messages and the database.
- `samples/intake-cases.json`: 20 invented customer texts for scoring how a model reads them. Nine of the twelve emergencies are caught by code alone; three need the model.

Run the checks: `npx tsx test/dispatcher-pack.test.ts` (no keys, no model).
