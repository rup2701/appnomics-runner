# Service business site: what this kind of product is

Read this first, then `specs/reference.md`: most of the owner area is already written. This pack builds a website and an owner area for someone who does something for other people: walks dogs, cooks, cleans, tutors, repairs. It is not an online store and not a test of an idea. Where any instruction or example says "store" or "shopper", read "site" and "visitor".

## What it is

- **A one-page website** that says what the owner offers, where, and how to get it.
- **An owner area** where the owner handles what customers send, sees the days they agreed on and who their customers are, reads what we understood about the business, and edits the words, services, prices and photos.

What customers send comes from the brief's `intake`, and it differs from one business to the next: an order, a visit request, a trial lesson, a place on a waitlist. `called` gives its name, `fields` its questions, `steps` what the owner does with it. **Build the site from those, never from a fixed idea of a "request"**: the words on the button, the owner area's menu and the steps are the brief's words.

## Who it is for

- **The visitor** needs someone they can trust, often on a phone and between two other things. They want to know: is this for me, is it near me, what does it cost, who is this person, and what do I do next?
- **The owner** runs the business alone or nearly alone, is not technical, and opens the owner area on a phone between jobs. They want to know: what is new, and what do I need to do about it?

## What good looks like

- A visitor understands what is offered and where in about five seconds, and can send a request in about a minute, on a phone.
- The person behind the business is felt on the page. It reads like someone you would call, not like a company.
- Nothing is promised that the owner has not confirmed. What is sent is a request, and the page says who confirms it and how.
- The owner signs in and sees what is new first, opens it, sees everything the customer wrote, and moves it one step with one press.
- The owner can answer the customer from there: an email link, and a call link when a phone number was given.
- Nothing is invented. A price, an hour, a photo or a review that was not given is left out or says plainly what to do instead ("Ask me for a price").

## Whose voice

The site speaks as the owner: "I" and "my" for one person, "we" and "our" for a team (`site.voice` in the brief; when it is missing, one person). Every line a visitor reads follows it, also the form's messages and errors. When a line in the brief talks about the owner by name on their own site ("Jackie will confirm"), say it as "I will confirm" and list it in AGENT_LOG.md. Change nothing else in the brief's words. In the owner area, speak to the owner as "you".

## Handle with care

The brief's `care` list holds what must never go wrong. Each one is a rule for every page, message and email, not text to show. Add one end-to-end check for each care rule that can be checked, and list the others in AGENT_LOG.md with how you kept them. `area.where_it_happens`, `audience`, `care`, `drafted`, `assumptions` and `still_to_add` are for you: never put them on the public page. The care rules and what we understood are shown to the owner under My business, and nowhere else.

## What it is not

No payments, no live calendar (Coming up is the owner's private list), no customer accounts, no repeat bookings, no text messages, no review collecting, no email to customers in this version (the only email is the one to the owner). When the brief lists one of these in `not_in_this_version`, do not hint at it on the page.

## Principles

- The page is blocks in the brief's order. The owner can hide a block and edit its words and images.
- The brief decides the words, the look and the form. These specs decide how everything behaves.
- When the brief is silent, choose a simple default and list it in AGENT_LOG.md under "Decisions on ambiguous points".
- Quiet by default: no pop-ups, no auto-playing media, no fake urgency, no countdowns.

## Footer credit

The footer's last line is the credit in `specs/credit.md` (Powered by Appnomics, quiet, linked to appnomics.dev), unless the brief has `"credit": false`.
