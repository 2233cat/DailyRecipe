// packages/domain/src/recipe-step.ts
var COMMENTARY_SENTENCE =
  /^(?:成品(?:图|照|展示)?(?=[，,。.!！?]|还|挺|很|好看|漂亮)|成品图|成品展示|完成图|步骤图|过程图|图片|照片|内部照|这是|这次|今天|昨天|第一次|后来|不过|可是|当然|虽然|但是|只要你|这是|看见没|看图|如图|看好|看起来|看[，,。]|谢谢|感谢|欢迎|喜欢|关注|公众号|微信号|微博|小红书|扫码|豆果美食买的|买的|两倍大成果|成果图|香气扑鼻|有木有|是不是|美味呈现|美味即成|开吃|开餐|开动|食用|上桌|大功告成|好好吃|太好吃|真好吃|好香|太香|好美味|色香味俱全|简单美味|看着就好吃|很可爱|好可爱|可爱|生活就是|祝我成功|饭后不要|配着|我连|我没|我忘|我只|我拍|相信|爱家人|没预料|手机像素|见谅|抱歉|enjoy|ok$|ps\b|[ωw]?so\b)/iu;
var EMPTY_STEP =
  /^(?:完成|成品|摆盘|好啦|好了|搞定|结束|美味|香喷喷|开吃|开餐|开动|食用|上桌|出锅|出炉|成品图|谢谢观看|一级棒|很可爱|好可爱)$/u;
var SOCIAL_PROMOTION =
  /(?:关注|公众号|微信号|微博|小红书|欢迎收藏|欢迎转发|收藏起来|转发给|评论区|留言互动|扫码)/iu;
var TASTE_COMMENTARY =
  /(?:味道|口感|香气|香味|好吃|美味|诱人|漂亮|可爱|酥脆|软糯|鲜嫩|香甜|解馋|营养|健康|一级棒|停不下来|棒极|完美|赞赞|很棒)/u;
var ACTION_HINT =
  /(?:\d|[一二两三四五六七八九十半]|切|放|加|倒|拌|揉|洗|泡|腌|煮|蒸|炒|炸|煎|烤|焖|炖|淋|刷|铺|包|卷|压|擀|切|盛|取|关火|开火|预热|冷却|冷藏|静置|醒发|称重|分成|装盘|出锅|出炉)/u;
var COMMA_OR_SEMICOLON = /[，,；;]/u;
var IMAGE_NARRATION =
  /(?:先?上(?:一|两|几)?(?:张|个)?|附上|再来(?:一|两|几)?(?:张|个)?|来(?:一|两|几)?(?:张|个)?|再上(?:一|两|几)?(?:张|个)?|直接发|上传|晒|看一下|最后(?:一|的)?(?:张)?|个)?\s*成品图[，,。.!！?]?\s*/gu;
var TRAILING_COMMENTARY_MARKER =
  /(?:小贴士|温馨提示|友情提示|个人觉得|我觉得|我感觉|我认为|事实证明|如今|自己发挥就好|不要偷懒|听话|关键在于|烘焙能否成功|相信|ps|so)/iu;
function cleanSentence(sentence) {
  const original = sentence.trim();
  const hadPeriod = /[。.]$/u.test(original);
  const hadExpression = /[！!？?]$/u.test(original);
  let value = sentence
    .normalize("NFC")
    .replace(/<[^>]+>/gu, " ")
    .replace(
      /[（(][^）)]*(?:拍糊|图片|照片|我的图|不知道|大家|亲们|哈哈|原谅|抱歉|成品|味道|口感|没有|我觉得|个人觉得|个人感觉|我感觉|我认为|自己发挥|so)[^）)]*[）)]/giu,
      "",
    )
    .replace(/[（(]\s*\d{4}[.-]\d{1,2}[.-]\d{1,2}\s*[）)]/gu, "")
    .replace(/[（(]\s*[^）)]{0,8}[~～^*oO_-]{2,}[^）)]{0,8}[）)]/gu, "")
    .replace(/^\s*(?:步骤\s*)?\d+\s*[.、:：]\s*/u, "")
    .replace(/^[\s▲△●•\-—–]+/u, "")
    .replace(/https?:\/\/\S+/giu, " ")
    .replace(/\s+/gu, " ")
    .trim();
  value = value
    .replace(/^(?:其实|话说|我觉得|个人觉得|我感觉|我认为|个人认为|本人认为)[，,\s]*/u, "")
    .replace(/^我(?:用的是|使用的是|使用了|用的|使用)/u, "\u4F7F\u7528")
    .replace(/^我是用/u, "\u7528")
    .replace(/^(?:我们|大家)(?=[先将要再把用加入倒切放])/u, "")
    .replace(/^我(?=[先将要再把用加入倒切放])/u, "")
    .replace(/^所以(?=[取把将放倒入用加切])/u, "")
    .replace(/^看[，,。.、！!？?~～]\s*/u, "")
    .replace(/[\u200b-\u200f\u202a-\u202e\ufeff]/gu, "")
    .replace(/[oO0]\s*[（(][^）)]{0,8}[）)]\s*[oO0]/gu, "")
    .replace(/[tT]\s*[\^_]\s*[tT]/gu, "")
    .replace(/[（(](?:ಥ[_\s]*ಥ|∩[_\s]*∩|\^[_\s-]*\^)[）)]/gu, "")
    .replace(/(?<!\d)[~～^_=]+(?!\d)/gu, "")
    .replace(
      /^我的[^，,。！？!?]{0,20}?(?:有点)?(?:多了|少了|大了|小了|厚了|薄了)(?=(?:腌|放|烤|蒸|煮|切|将|把|用|锅|取|倒|炒|焖|炖|煎|炸))/u,
      "",
    )
    .replace(/^so[。.!！?]?$/iu, "")
    .replace(
      /[，,；;。]\s*(?:其实|我觉得|个人觉得|个人感觉|我感觉|我认为|事实证明|小贴士|温馨提示|如今|自己发挥就好|不要偷懒|听话|关键在于|烘焙能否成功|so|ps)[^。！？!?]*[。！？!?]?/giu,
      "",
    )
    .replace(/^(?:微波小贴士|小贴士|温馨提示|友情提示)[：:，,\s]*/u, "")
    .replace(/(?:我没用|我懒得|懒得|我没)[^，,。！？!?]*[，,]?/gu, "")
    .replace(
      /[，,]\s*(?:我|我们|本人|自己|老公|老婆|孩子|宝宝|家人|朋友)(?:觉得|感觉|认为|喜欢|爱吃|不喜欢|没想到|发现|懒得|着急)[^。！？!?]*/gu,
      "",
    )
    .replace(
      /[，,]\s*(?:味道|口感|香气|香味|汤浓|香甜|颜色|看起来|看着|吃起来|入口|成品|成品图|这道菜|这样)[^。！？!?]*[。！？!?]?$/gu,
      "",
    )
    .replace(
      /[，,]\s*(?:非常|特别|超级|很|真|太|好|又|而且|并且|还)(?:好吃|美味|香|漂亮|可爱|酥脆|软糯|鲜嫩|诱人|解馋|营养|健康|棒)[^。！？!?]*[。！？!?]?$/gu,
      "",
    )
    .replace(
      /(?:[，,。；;]\s*)?(?:不过|但是|可是|而)?\s*(?:我觉得|个人觉得|个人感觉|我感觉|我认为|事实证明|相信自己|自己发挥(?:就好|去)?)[^。！？!?]*[。！？!?]?$/gu,
      "",
    )
    .replace(/(?:如图|见图|如图片|成图片状|图片状)/gu, "")
    .replace(/\s*(?:so|ok)\s+easy[。.!！?]?$/iu, "")
    .replace(/(?:就)?ok(?:啦|了|喽|咯|哦|噢|呀|哈|呢|哟|吧)?[。.!！?]?$/iu, "")
    .replace(IMAGE_NARRATION, "")
    .replace(/^.*美图[^。！？!?]*[。！？!?]?/gu, "")
    .replace(/(?:开餐|开动|开吃)(?:了|啦|喽|咯|哦|噢|呀|哈|呢|哟|吧)*/gu, "\u98DF\u7528")
    .replace(/(?:出锅|出炉)(?:了|啦|喽|咯)*(?=$|[，,。！？!?])/gu, (match) =>
      match.startsWith("\u51FA\u9505") ? "\u51FA\u9505" : "\u51FA\u7089",
    )
    .replace(/就可以吃/gu, "\u5373\u53EF\u98DF\u7528")
    .replace(/就可以开吃/gu, "\u5373\u53EF\u98DF\u7528")
    .replace(/就可以出锅了?/gu, "\u5373\u53EF\u51FA\u9505")
    .replace(/就可以了?/gu, "\u5373\u53EF")
    .replace(/就大功告成了?/gu, "\u5373\u53EF")
    .replace(/大功告成/gu, "\u5B8C\u6210")
    .replace(/美味即成/gu, "\u5B8C\u6210")
    .replace(/开吃/gu, "\u98DF\u7528")
    .replace(/[。.~～!！？?，,、；;]+$/gu, "")
    .replace(/(?:啦|咯|哦|噢|呀|哈|呢|哟|吧|呐|嘞|哒)+$/gu, "")
    .replace(/[。.~～!！？?，,、；;]+$/gu, "")
    .trim();
  if (SOCIAL_PROMOTION.test(value)) {
    const markerIndex = value.search(SOCIAL_PROMOTION);
    if (markerIndex >= 0 && value.slice(0, markerIndex).trim().length >= 4) {
      value = value
        .slice(0, markerIndex)
        .replace(/[，,；;]+$/u, "")
        .trim();
    }
  }
  if (original.includes("\u6210\u54C1\u56FE") && !ACTION_HINT.test(value)) value = "";
  if (COMMA_OR_SEMICOLON.test(value) && TRAILING_COMMENTARY_MARKER.test(value)) {
    const markerIndex = value.search(TRAILING_COMMENTARY_MARKER);
    const separatorIndex = value.lastIndexOf(",", markerIndex);
    const chineseSeparatorIndex = value.lastIndexOf("\uFF0C", markerIndex);
    const splitIndex = Math.max(separatorIndex, chineseSeparatorIndex);
    if (splitIndex > 0) value = value.slice(0, splitIndex).trim();
  }
  if (value && (hadPeriod || hadExpression) && !/[。.!！？?]$/u.test(value)) {
    value += "\u3002";
  }
  return value;
}
function isCommentary(value) {
  if (COMMENTARY_SENTENCE.test(value) || EMPTY_STEP.test(value) || value.length < 2) return true;
  if (SOCIAL_PROMOTION.test(value) && !ACTION_HINT.test(value)) return true;
  if (
    TASTE_COMMENTARY.test(value) &&
    !ACTION_HINT.test(value) &&
    value.length <= 36 &&
    !/[：:]/u.test(value)
  ) {
    return true;
  }
  return false;
}
function cleanRecipeStepLines(steps) {
  const cleaned = [];
  const seen = /* @__PURE__ */ new Set();
  for (const step of steps) {
    const normalized = step.normalize("NFC").replace(/\r/g, "").replace(/\s+/g, " ").trim();
    if (!normalized) continue;
    const sentences = normalized
      .split(/(?<=[。！？!?；;])/u)
      .map((sentence) => cleanSentence(sentence))
      .filter((sentence) => sentence && !isCommentary(sentence));
    const value = sentences.join("\u3002").replace(/。+/gu, "\u3002").trim();
    if (!value || isCommentary(value) || seen.has(value)) continue;
    seen.add(value);
    cleaned.push(value);
  }
  return cleaned.length > 0 ? cleaned : steps.map((step) => step.trim()).filter(Boolean);
}
export { cleanRecipeStepLines };
