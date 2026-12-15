# Dispatcher reference code

The rules that must be right every time. Copied into the app as written, never rewritten by a model. `test/dispatcher-pack.test.ts` covers all of it.

- `lib/triage.ts`: how urgent a request is. Danger words are found by code; the model can raise the urgency, never lower it.
- `lib/schedule.ts`: who can do the job, open times, and what a delay does to the rest of the day.
- `lib/jobs.ts`: the steps of a job, who may move it, and what waits for the dispatcher.
- `lib/messages.ts`: when a text may go out, opt-outs, and one message per occasion.
- `db/schema.sql`: the tables. The `no_double_booking` rule lives in the database, so two people booking at once cannot both win.

The caller saves a booking and its `job_events` row in one transaction. When the database refuses a booking (`no_double_booking`, error 23P01), show fresh times; never retry the same one.
