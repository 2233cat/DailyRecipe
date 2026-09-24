export type ShareTemplate = "single" | "list" | "cover-grid";

export function selectShareTemplate(itemCount: number): ShareTemplate {
  if (itemCount <= 1) return "single";
  if (itemCount <= 3) return "list";
  return "cover-grid";
}
