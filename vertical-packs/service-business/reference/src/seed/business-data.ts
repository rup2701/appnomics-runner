// EXAMPLE, for a made-up dog walker. Keep the shape, and replace every line with what specs/brief.json says, spoken to the owner as "you".
// It is shown only in the owner area, under My business. Nothing here may be on the public site.
export const BUSINESS = {
  understood: [
    "You walk dogs in Oakland, CA and a few miles around, and dogs can stay at your home for up to 3 days.",
    "Your customers are dog owners who are going on a trip and can't bring their dog. They want someone they can trust.",
    "You do this because you have two dogs of your own, you work from home, and they keep you company.",
    "Customers send you a request. Nothing is settled until you have confirmed it with them.",
  ],
  care: [
    "Your home address is never on your site.",
    "Nothing is called booked, and no day is promised, until you have confirmed it.",
    "Your site makes no promises about a dog's safety or behavior.",
    "Stays are for 3 days at most, and you confirm whether a walk is alone or with other dogs.",
  ],
};

/** The brief as the owner approved it. It is a record, so it does not change when the site does. */
export const BRIEF_DOC = {
  /** The day the owner approved it, "December 24, 2026", or null when the brief does not say. */
  approved: null as string | null,
  parts: [
    { heading: "Your business", lines: ["Jackie's Walks", "Dog walks and stays in Oakland, CA"] },
    { heading: "Who it is for", lines: ["Dog owners in Oakland who are traveling for work or going on a road trip and can't bring their dog.", "They are planning a trip, need someone they can trust with the dog, and want to send a quick request."] },
    { heading: "What you offer", lines: ["Dog walking: 30 or 60 minutes, alone or with other dogs, and you confirm which.", "Dog stays at your home: 3 days at most."] },
    { heading: "Where", lines: ["Oakland, CA and a few miles around. Your address is not shown."] },
    { heading: "Days and hours", lines: ["Walks on weekdays, 9 to 5. Stays can start any day, for up to 3 days. You confirm all times."] },
    { heading: "About you", lines: ["“I have two dogs of my own. I work from home, and they keep me company.”"] },
    { heading: "How customers reach you", lines: ["They send a request from your site. It goes from New to Accepted or Declined.", "They leave their email, and a phone number if they want to."] },
    { heading: "The look", lines: ["Light, warm and friendly, with a soft green and a rounded font."] },
    { heading: "What I suggested and you accepted", lines: ["Walks of 30 or 60 minutes.", "Weekdays, 9 to 5. You said it was a good start."] },
    { heading: "Not in this version", lines: ["Payments, a live calendar, customer accounts, repeat bookings, text messages and collecting reviews."] },
  ],
};
