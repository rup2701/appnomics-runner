/**
 * Sample content: every name, number and item the owner has not given yet. One file, so the review can list them
 * under "Samples to replace", and screens show a SampleTag beside them. Replace with the owner's content, never
 * with invented facts about their business.
 */
export type Item = { id: string; title: string; detail: string };

export const ITEMS: Item[] = [
  { id: "one", title: "First item", detail: "A line about it" },
  { id: "two", title: "Second item", detail: "A line about it" },
  { id: "three", title: "Third item", detail: "A line about it" },
];
