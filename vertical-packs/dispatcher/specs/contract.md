# Contract: Dispatcher

## Purpose

A home service shop (plumbing, heating and cooling, electrical, cleaning, mobile repair) gets requests all day by text, phone and web form, while one person tries to answer, schedule and calm everyone down. Dispatcher puts every request in one list, reads it, drafts the answer, and keeps the day straight. The dispatcher stays in charge.

## Who it is for

- **The dispatcher**, often the owner: sees what needs them now.
- **The tech**: today's jobs on a phone.
- **The customer**: a fast answer, a real time, and a warning when someone is late.

## Where the model is used, and where it is not

| Step | Who does it |
| --- | --- |
| Reading a customer's message | the model, checked by `checkReading()` |
| Deciding it is an emergency | code finds danger words first; the model can only raise it |
| Finding techs and open times | code |
| Preventing double bookings | the database |
| Working out who a delay affects | code |
| Wording a text, reading a job note | the model |
| Sending, moving, canceling | code, with the approvals below |

## Promises

1. Danger is never downgraded, and an unread message goes to a person.
2. The app never books, moves outside its window, or cancels a visit on its own.
3. A new shop starts in **shadow mode**: every draft waits for the dispatcher. The owner turns on assist mode after seeing the counts, not before.
4. The app never gives repair or safety advice. An emergency gets the one reply the owner approved, with the phone number.
5. The customer's own words are always visible and never rewritten.
6. Every finished job gets the same review request. Sentiment alerts the owner; it never chooses who is asked.
7. If the shop has a field service system, that system stays in charge of the schedule.
8. Nothing is invented: no prices, arrival times or tech names that are not in the records.

## Not in this pack

Answering phone calls by voice, payroll, stock, its own accounting, live GPS, route optimization, and moving a shop off its field service system. A shop that needs one of these gets a plain answer and a request filed for the team.

## Done

The acceptance criteria of the epic in `requirements.json` pass, each edge of its area in `edges.json` has a check, and the shop has used it in shadow mode with real requests.

## Footer credit

The public request page carries the credit in `specs/credit.md`, unless the brief has `"credit": false`.
