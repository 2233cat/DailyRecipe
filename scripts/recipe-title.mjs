const MODIFIER_PREFIXES = [
  "\u624B\u628A\u624B\u6559\u5927\u5BB6",
  "\u624B\u628A\u624B\u6559\u4F60\u505A",
  "\u624B\u628A\u624B\u6559\u4F60",
  "\u4E00\u770B\u5C31\u4F1A",
  "\u65B0\u624B\u4E5F\u80FD\u505A",
  "\u65B0\u624B\u53CB\u597D",
  "Q\u5F39\u8F6F\u7CEF\u9B54\u6CD5",
  "Q\u5F39\u8F6F\u7CEF",
  "Q\u5F39",
  "\u8F6F\u7CEF",
  "\u9B54\u6CD5",
  "\u597D\u5403\u5230\u6CA1\u670B\u53CB",
  "\u4E0B\u996D\u795E\u5668",
  "\u8D85\u7EA7\u4E0B\u996D",
  "\u8D85\u4E0B\u996D",
  "\u592A\u4E0B\u996D",
  "\u5DE8\u4E0B\u996D",
  "\u8D85\u7B80\u5355\u7701\u4E8B",
  "\u8D85\u7B80\u5355",
  "\u5341\u5206\u949F\u641E\u5B9A",
  "\u7B80\u5355\u6613\u505A",
  "\u96F6\u5931\u8D25",
  "\u5988\u5988\u724C",
  "\u5976\u5976\u724C",
  "\u5916\u5A46\u724C",
  "\u8001\u7238\u724C",
  "\u61D2\u4EBA\u7248",
  "\u61D2\u4EBA",
  "\u5FEB\u624B",
  "\u5FEB\u901F",
  "\u79D8\u5236",
  "\u79C1\u623F",
  "\u72EC\u5BB6",
  "\u62DB\u724C",
  "\u7ECF\u5178",
  "\u6B63\u5B97",
  "\u5730\u9053",
  "\u7F51\u7EA2",
  "\u7206\u6B3E",
  "\u5BB6\u5E38\u7248",
  "\u5BB6\u5E38",
  "\u81EA\u5236",
  "\u5065\u5EB7",
  "\u4F4E\u8102",
  "\u51CF\u8102",
  "\u8425\u517B",
  "\u7F8E\u5473",
  "\u9999\u55B7\u55B7",
  "\u9999\u6C14\u56DB\u6EA2",
  "\u9178\u751C\u53EF\u53E3",
  "\u767E\u5403\u4E0D\u538C",
  "\u767E\u5403\u4E0D\u817B",
  "\u9178\u8FA3\u8FC7\u763E",
  "\u8D85\u89E3\u998B",
  "\u8D85\u6D53\u90C1",
  "\u8D85\u597D\u5403",
  "\u521D\u6625\u5FC5\u5907",
  "\u590F\u65E5\u5FC5\u5907",
  "\u51AC\u65E5\u5FC5\u5907",
  "\u79CB\u51AC\u6ECB\u8865",
  "\u4E0D\u4E0A\u706B\u7684",
  "\u975E\u6CB9\u70B8\u7248",
  "\u65E0\u654C",
  "\u7701\u4E8B",
].sort((left, right) => right.length - left.length);
const FOOD_TERMS = [
  "\u9E21\u7FC5",
  "\u9E21\u817F",
  "\u9E21\u80F8",
  "\u9E21\u80D7",
  "\u9E21\u5757",
  "\u9E21\u8089",
  "\u9E21\u86CB\u7FB9",
  "\u732A\u8E44",
  "\u732A\u811A",
  "\u732A\u5708\u6C64",
  "\u4E94\u82B1\u8089",
  "\u6392\u9AA8",
  "\u91CC\u810A",
  "\u9999\u80A0",
  "\u57F9\u6839",
  "\u9C7F\u9C7C",
  "\u6D77\u8707",
  "\u867E\u4EC1",
  "\u9C7C\u5934",
  "\u4E09\u6587\u9C7C",
  "\u5E26\u9C7C",
  "\u9EC4\u9C7C",
  "\u79CB\u5200\u9C7C",
  "\u54B8\u9C7C",
  "\u9C7C\u5757",
  "\u9C7C\u7247",
  "\u9E21\u8089\u7247",
  "\u8089\u4E38",
  "\u8089\u997C",
  "\u8089\u4E1D",
  "\u8089\u7247",
  "\u6263\u8089",
  "\u70B8\u8304\u76D2",
  "\u8C46\u8150\u5E72",
  "\u8C46\u8150",
  "\u8C46\u5E72",
  "\u8C46\u82BD",
  "\u8C46\u89D2",
  "\u571F\u8C46\u4E1D",
  "\u571F\u8C46\u7247",
  "\u571F\u8C46\u6CE5",
  "\u571F\u8C46",
  "\u8304\u5B50",
  "\u897F\u7EA2\u67FF",
  "\u756A\u8304",
  "\u897F\u5170\u82B1",
  "\u82B1\u83DC",
  "\u83DC\u82B1",
  "\u83E0\u83DC",
  "\u767D\u83DC",
  "\u9752\u83DC",
  "\u82B9\u83DC",
  "\u9999\u83DC",
  "\u97ED\u83DC",
  "\u9752\u6912",
  "\u8FA3\u6912",
  "\u849C\u85B9",
  "\u79CB\u8475",
  "\u51AC\u74DC",
  "\u5357\u74DC",
  "\u4E1D\u74DC",
  "\u9EC4\u74DC",
  "\u841D\u535C",
  "\u80E1\u841D\u535C",
  "\u83B2\u85D5",
  "\u85D5\u5E26",
  "\u5C71\u836F",
  "\u7389\u7C73",
  "\u8C4C\u8C46",
  "\u6BDB\u8C46",
  "\u8611\u83C7",
  "\u53E3\u8611",
  "\u9999\u83C7",
  "\u6728\u8033",
  "\u94F6\u8033",
  "\u7EFF\u8C46",
  "\u9EC4\u8C46",
  "\u82B1\u751F",
  "\u7C89\u6761",
  "\u7C89\u4E1D",
  "\u610F\u9762",
  "\u9762\u6761",
  "\u7C73\u996D",
  "\u7092\u996D",
  "\u7CA5",
  "\u6C64",
  "\u7FB9",
  "\u997C",
  "\u5305",
  "\u997A",
  "\u4E38",
  "\u5377",
  "\u7CD5",
  "\u7CBF",
  "\u6C99\u62C9",
  "\u751C\u54C1",
  "\u4E09\u6837",
  "\u4EC0\u9526",
  "\u4E09\u4E01",
  "\u53CC\u8272",
  "\u6D77\u9646",
  "\u8336",
  "\u9E21\u86CB",
  "\u9E2D",
  "\u9E45",
  "\u9E21",
  "\u725B",
  "\u7F8A",
  "\u732A",
  "\u9C7C",
  "\u867E",
  "\u87F9",
  "\u8089",
  "\u83DC",
];
const COOKING_TERMS = [
  "\u7EA2\u70E7",
  "\u7CD6\u918B",
  "\u6E05\u7092",
  "\u51C9\u62CC",
  "\u5E72\u7178",
  "\u751F\u7117",
  "\u7116",
  "\u7096",
  "\u84B8",
  "\u716E",
  "\u714E",
  "\u70B8",
  "\u70E4",
  "\u7092",
  "\u62CC",
  "\u5364",
  "\u7172",
];
const PROMO_TERMS = [
  "\u8BD5\u7528",
  "\u8BD5\u7528\u62A5\u544A",
  "\u6D3B\u52A8",
  "\u798F\u5229",
  "\u5FC5\u5907",
  "\u7EDD\u914D",
  "\u6740\u624B",
  "\u8BF1\u60D1",
  "\u505C\u4E0D\u4E0B\u6765",
  "\u6CA1\u591F\u513F",
  "\u53A8\u623F",
  "\u505A\u6CD5",
  "\u6559\u7A0B",
  "\u83DC\u8C31",
  "\u7206\u8868",
  "\u5473\u9053",
  "\u7F8E\u5BB9",
  "\u517B\u751F",
  "\u51CF\u80A5",
  "\u5E74\u591C\u996D",
  "\u820C\u5C16",
  "\u5927\u83DC",
  "\u79C1\u623F\u7092\u83DC",
];
function stripTitleDecorations(value) {
  let title = value
    .normalize("NFKC")
    .replace(/#/gu, "|")
    .replace(/-{2,}/gu, "|")
    .replace(/[—–~～]+/gu, "|")
    .replace(/[！!？?。；;，,、+]/gu, "|")
    .replace(/[:：_]/gu, "|")
    .replace(/\s+/gu, " ")
    .trim();
  let changed = true;
  while (changed) {
    changed = false;
    for (const prefix of MODIFIER_PREFIXES) {
      if (title.startsWith(prefix) && title.length > prefix.length + 1) {
        title = title
          .slice(prefix.length)
          .replace(/^[\s·:：|-]+/u, "")
          .trim();
        changed = true;
        break;
      }
    }
  }
  return title
    .replace(/^.*?(?:这碗|这道|这份|这盘|这款)\s*/u, "")
    .replace(/[（(][^）)]*[）)]/gu, " ")
    .replace(/【[^】]*】/gu, " ")
    .replace(/\[[^\]]*\]/gu, " ")
    .replace(/\s+(?:好吃到.*|太香了.*|香到.*|停不下来.*)$/u, "")
    .replace(/\s+\d{4}(?:[.-]\d{1,2}){1,2}$/u, "")
    .replace(/(?:吃起来|做法大全|做法|教程|一学就会|赶紧收藏|哦|啦|哟|吧)$/u, "")
    .replace(/^[\s，,。！!？?~～—|-]+|[\s，,。！!？?~～—|-]+$/gu, "")
    .trim();
}
function titleScore(candidate, bracketCandidate) {
  if (!candidate) return Number.NEGATIVE_INFINITY;
  let score = bracketCandidate ? 2 : 0;
  for (const term of FOOD_TERMS) {
    if (candidate.includes(term)) score += term.length >= 2 ? 3 : 1;
  }
  for (const term of COOKING_TERMS) {
    if (candidate.includes(term)) score += 1;
  }
  for (const term of PROMO_TERMS) {
    if (candidate.includes(term)) score -= 6;
  }
  if (candidate.length >= 2 && candidate.length <= 14) score += 3;
  if (candidate.length > 18) score -= candidate.length - 18;
  if (/^[A-Za-z0-9\s-]+$/u.test(candidate)) score -= 6;
  if (/^[\d\s.-]+$/u.test(candidate)) score -= 10;
  return score;
}
function cleanRecipeTitle(value) {
  const normalized = value.normalize("NFKC").replace(/\s+/g, " ").trim();
  const candidates = [{ value: normalized, bracket: false }];
  const withoutBrackets = normalized
    .replace(/[（(][^）)]{0,24}[）)]/gu, "|")
    .replace(/【([^】]{2,24})】/gu, (_match, content) => {
      candidates.push({ value: content, bracket: true });
      return "|";
    })
    .replace(/\[([^\]]{2,24})\]/gu, (_match, content) => {
      candidates.push({ value: content, bracket: true });
      return "|";
    });
  for (const segment of stripTitleDecorations(withoutBrackets).split("|")) {
    const candidate = stripTitleDecorations(segment);
    if (!candidate) continue;
    const modifierIndex = candidate.lastIndexOf("\u7684");
    if (modifierIndex >= 2 && modifierIndex < candidate.length - 2) {
      const afterModifier = stripTitleDecorations(candidate.slice(modifierIndex + 1));
      if (titleScore(afterModifier, false) >= titleScore(candidate, false)) {
        candidates.push({ value: afterModifier, bracket: false });
      }
    }
    candidates.push({ value: candidate, bracket: false });
  }
  const cleanedCandidates = candidates
    .map((candidate) => ({ ...candidate, value: stripTitleDecorations(candidate.value) }))
    .filter((candidate) => candidate.value && !candidate.value.includes("|"));
  if (cleanedCandidates.length === 0) return normalized;
  return cleanedCandidates.reduce((best, candidate) =>
    titleScore(candidate.value, candidate.bracket) > titleScore(best.value, best.bracket)
      ? candidate
      : best,
  ).value;
}
export { cleanRecipeTitle };
