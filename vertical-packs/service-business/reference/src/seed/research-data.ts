// What was found out about similar businesses before the brief. It stays null unless there is real research for this business:
// then My business lists it as a document. Every fact comes from the business's own website, with a link to the page and the day it was checked.
export type Research = {
  title: string;
  /** One line for the list of documents: "Three businesses like yours, what they charge, and how they start with a new customer." */
  summary: string;
  question: string;
  checked: string;
  businesses: { name: string; why: string; facts: [string, string][]; links: [string, string][] }[];
  /** How the owner's own site compared on the day it was checked. Things to think about, never orders. */
  noticed: string[];
  later: string[];
  /** What this does not show. */
  limits: string;
};

export const RESEARCH = null as Research | null;
