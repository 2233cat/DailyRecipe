export function normalizeIngredientName(value: string) {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[\s·,，.。()（）\-_/]/g, "");
}

export function ingredientNamesMatch(candidate: string, reference: string) {
  const candidateName = normalizeIngredientName(candidate);
  const referenceName = normalizeIngredientName(reference);

  return (
    candidateName.length >= 2 &&
    referenceName.length >= 2 &&
    (candidateName === referenceName ||
      candidateName.includes(referenceName) ||
      referenceName.includes(candidateName))
  );
}
