// Compile the authored marker to a single response slot; never silently drop trailing text.
export function segment(id: string, prompt: string) {
  const [before, after, ...extra] = prompt.split("___");
  if (extra.length) throw Error(`Multiple blanks assigned to ${id}`);
  return { before: after === undefined ? before + " " : before, blank: id, after: after ?? "" };
}
export function validSlots(kind: string, prompt: string) {
  const required = /completion|Word bank|Diagram labelling/i.test(kind);
  return !/_{4,}/.test(prompt) && prompt.split("___").length === (required ? 2 : 1);
}
