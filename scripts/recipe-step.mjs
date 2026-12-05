// packages/domain/src/recipe-step.ts
var COMMENTARY_SENTENCE =
  /^(?:成品(?:图|照|展示)?(?=[，,。.!！?]|还|挺|很|好看|漂亮)|成品图|成品展示|附图|完成图|步骤图|过程图|图片|照片|内部照|内部组织|这是|这次|今天|昨天|第一次|后来|不过|可是|当然|虽然|但是|只要你|看见没|看图|如图|看好|看起来|看[，,。]|拍照|拍图|别拍砖|先来个全家福|这个有点|这一步有点|很好打|很好做|很方便|Finally|Tada|哗啦|谢谢|感谢|欢迎|关注|公众号|微信号|微博|小红书|扫码|淘宝扫一扫|我的微信|QQ群|我的淘宝|豆果美食买的|买的|两倍大成果|成果图|香气扑鼻|有木有|是不是|美味呈现|美味即成|开吃|开餐|开动|食用|上桌|大功告成|好好吃|太好吃|真好吃|好香|太香|好美味|色香味俱全|简单美味|看着就好吃|很可爱|好可爱|可爱|生活就是|祝我成功|饭后不要|配着|我连|我没|我忘|我只|我拍|我觉得|个人觉得|个人感觉|我认为|在我看来|第一次做|我买的|我做的|我放的|我包的|放的|包的|相信|爱家人|没预料|手机像素|见谅|抱歉|enjoy|ok$|ps\b|[ωw]?so\b)/iu;
var EMPTY_STEP =
  /^(?:完成|成品|摆盘|好啦|好了|搞定|结束|美味|香喷喷|开吃|开餐|开动|食用|上桌|出锅|出炉|成品图|谢谢观看|一级棒|很可爱|好可爱)$/u;
var SOCIAL_PROMOTION =
  /(?:我的微信|微信|QQ群|淘宝|店铺|关注|公众号|微信号|微博|小红书|欢迎收藏|欢迎转发|收藏起来|转发给|评论区|留言互动|扫码)/iu;
var TASTE_COMMENTARY =
  /(?:味道|口感|香气|香味|好吃|美味|诱人|漂亮|可爱|酥脆|软糯|鲜嫩|嫩滑|松软|香脆|香甜|解馋|开胃|下饭|暖身|营养|健康|一级棒|停不下来|棒极|完美|赞赞|很棒|不错|成功|好看|貌美|食欲|流口水|口水|很好打|很好做|很方便)/u;
var OPERATION_HINT =
  /(?:切|剁|剪|放|加|倒|拌|揉|洗|泡|腌|煮|蒸|炒|炸|煎|烤|烘|焖|炖|卤|焯|沥|晾|滤|过滤|过筛|过水|淋|刷|铺|撒|散|包|卷|压|擀|盛|取|装|摊|翻|捣|搅|捏|编织|拧|粉碎|碾碎|研磨|打发|打散|打匀|打|调匀|调|混合|发酵|出膜|松弛|排气|整形|分割|预热|冷却|冷藏|冷冻|静置|醒发|称重|分成|关火|开火|开锅|烧|收|转小|转中|转大|准备|备齐|备好|备用|处理|下锅|下入|放入|取出|捞出|倒出|装盘|摆盘|摆好|搅拌|拌匀|翻拌|切块|切片|切段|去皮|去籽|去蒂|腌制|炖煮|翻炒|收汁|上锅|隔水|小火|中火|大火|增加|减少|调整|补加|可用|使用|代替|扎紧|系紧|绑紧|封紧|盖紧|按压|蘸|沾|抹|涂|戳|点|浇|闻|不要|不可|避免|防止|保持|注意|需|必须|最好)/u;
var ACTION_HINT = new RegExp(
  `(?:\\d|[\u4E00\u4E8C\u4E24\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D\u5341\u534A]|${OPERATION_HINT.source})`,
  "u",
);
var OBJECTIVE_STATE_HINT =
  /(?:水开|沸腾|冒泡|金黄|焦黄|微黄|浓稠|粘稠|上色|熟透|断生|软烂|膨胀|回缩|两倍大|八分满|九分满|颜色变|表面|内部组织|温度|火力|小火|中火|大火|要求|数量|可做|配方)/u;
var PHOTO_COMMENTARY =
  /(?:忘记|忘了|没|没有|来不及|无法|忘了|拍糊|手忙脚乱).{0,8}(?:拍照|拍照片|拍图|拍过程照|拍过程图)|(?:拍照|拍照片|拍图|拍过程照|拍过程图).{0,8}(?:忘记|忘了|没拍|没有拍|耽误|来不及)/u;
var PERSONAL_COMMENTARY =
  /(?:我|我们|本人|自己|老公|老婆|孩子|宝宝|家人|朋友|大家|吃货|手残党|懒人).{0,12}(?:觉得|感觉|认为|喜欢|爱吃|不爱|没想到|发现|着急|懒得|失败|成功|好吃|美味|香|不错|好看|可爱)/u;
var PURE_STATE =
  /^(?:(?:烤|煮|蒸|炸|煎|冷藏|冷冻|发酵|烘烤)(?:了|过)?\s*\d+\s*(?:分钟|小时)?(?:的)?(?:状态|样子)|颜色(?:很|非常|真|太|特别|好|漂亮|好看|不错)[^。！？!?]*|(?:内部组织|组织|成品|卖相|外形)[^。！？!?]*|(?:很|非常|特别|真|太|好|超)(?:香|好吃|美味|漂亮|可爱|不错|成功)[^。！？!?]*)$/u;
var NUMERIC_ONLY =
  /^(?:[\d\s.,，。:：/／+\-—~～%％]|分钟|小时|秒|度|℃|克|千克|毫升|升|勺|个|只|片|根|斤|两)+$/u;
var COMMA_OR_SEMICOLON = /[，,；;]/u;
var PHOTO_NARRATION_ONLY =
  /^(?:(?:先|再|最后|另外|顺便)?(?:来|上|放|发|秀|附|晒|拍|展示|看一下|看看))?(?:一|两|几)?(?:张|幅)?(?:成品图|成品照|成品欣赏|特写|美图|图片|照片|过程图|步骤图|成果图|细节图)(?:吧|啦|喽|咯|哦|噢|呀|哈|呢|哟|~)*[。.!！?]?$/u;
var SHORT_PHOTO_NARRATION =
  /^(?:再|最后|另外)?(?:来|上|发|秀|放|晒|展示){1,2}(?:一张|两张|几张)(?:吧|啦|喽|咯|哦|噢|呀|哈|呢|哟|~)*[。.!！?]?$/u;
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
    .replace(/\*[^*\n]{0,16}\*/gu, "")
    .replace(/[╮╯╰╥╤╭╬╪╫罒ω▽•﹏ˉ↖↗└┘♛☆★♥❤]/gu, "")
    .replace(/[（(]\s*[）)]/gu, "")
    .replace(/[（(]([^）)]*)[）)]/gu, (match, content) => {
      if (
        !/(?:拍糊|图片|照片|拍照|我的图|不知道|大家|亲们|哈哈|原谅|抱歉|成品|味道|口感|好看|可爱|没有|我|个人|自己发挥|so)/iu.test(
          content,
        )
      ) {
        return match;
      }
      const objectiveContent = content
        .replace(/^我(?:通常|一般|个人)?(?:会|是|用|觉得|感觉|认为)?/u, "")
        .replace(/^个人(?:觉得|感觉|认为)?/u, "")
        .replace(/我(?:通常|一般|个人)?会/gu, "")
        .trim();
      return OPERATION_HINT.test(objectiveContent) ? `\uFF08${objectiveContent}\uFF09` : "";
    })
    .replace(/[（(]\s*\d{4}[.-]\d{1,2}[.-]\d{1,2}\s*[）)]/gu, "")
    .replace(/[（(]\s*[^）)]{0,8}[~～^*oO_-]{2,}[^）)]{0,8}[）)]/gu, "")
    .replace(/^\s*(?:步骤\s*)?\d+\s*[.、:：]\s*/u, "")
    .replace(/^[\s▲△●•\-—–]+/u, "")
    .replace(/https?:\/\/\S+/giu, " ")
    .replace(/[【】]/gu, "")
    .replace(/^[“”"'‘’]+|[“”"'‘’]+$/gu, "")
    .replace(/\s+/gu, " ")
    .trim();
  value = value
    .replace(/^(?:其实|话说|我觉得|个人觉得|我感觉|我认为|个人认为|本人认为)[，,\s]*/u, "")
    .replace(/^这个有点[^，,。！？!?]*[，,]?\s*/u, "")
    .replace(/^其实在参加[^，,。！？!?]*?比赛\s*/u, "")
    .replace(
      /^图片(?:太少|不多)[了]?\s*(?:没有|没)来得及(?:照|拍照)?\s*(?:其实)?(?:方法)?(?:很)?简单\s*/u,
      "",
    )
    .replace(/^颜色(?:很|非常|真|太|特别|好|漂亮|好看|不错)[^，,。]*[，,]\s*/u, "")
    .replace(/^(?:好漂亮|很漂亮|颜色很好)[，,]?(?:然后)?\s*/u, "")
    .replace(/^(?:哗啦啦?|拌拌拌+)[，,\s]*/iu, "")
    .replace(/^(?:成品(?:要求|数量)[：:，,\s]*|成品[：:，,]\s*)/u, "")
    .replace(/^成品(?:蛋糕部分|部分)[：:，,\s]*/u, "")
    .replace(/^成品(?=[放取倒将把用装入])/u, "")
    .replace(/^成品的/u, "")
    .replace(/^(?:最后|这|那)?就?是?成品(?:的)?(?:样子|模样|摸样)?[。.!！?]?$/u, "")
    .replace(/^(?:对不起|抱歉|不好意思)[，,\s]*/u, "")
    .replace(
      /^因为第一次做[^，,。！？!?]*[，,]\s*(?:但是)?(?:步骤)?(?:我)?(?:文字)?(?:描述)?(?:一下)?[^，,。！？!?]*[，,]?\s*/u,
      "",
    )
    .replace(/^我(?:用的是|使用的是|使用了|用的|使用)/u, "\u4F7F\u7528")
    .replace(/^我准备了/u, "\u51C6\u5907")
    .replace(/^我稍微/u, "\u7A0D\u5FAE")
    .replace(/^我是用/u, "\u7528")
    .replace(/[，,]\s*我(?:买|做|放|用|选|煮|包|吃|喝|看|想)[^。！？!?]*$/gu, "")
    .replace(
      /[，,]\s*我家没有[，,]\s*我(?:用的是|用了|用的是|用的|使用的是|使用)([^，,。]+)/gu,
      "\uFF0C\u53EF\u7528$1\u4EE3\u66FF",
    )
    .replace(/^我家(?=(?:没有|没买|缺少|有|用))/u, "")
    .replace(
      /^我的[^，,。！？!?]{0,20}?(?:有点)?(?:多了|少了|大了|小了|厚了|薄了)[^\u3400-\u9fff]{0,12}(?=(?:腌|放|烤|蒸|煮|切|将|把|用|锅|取|倒|炒|焖|炖|煎|炸))/u,
      "",
    )
    .replace(
      /^没有([^，,。]{1,12})[，,]我(?:用的是|用了|用的是|用的|使用的是|使用)([^，,。]+)[，,]记得(扎|封|盖|按压)/u,
      "\u6CA1\u6709$1\u65F6\uFF0C\u53EF\u7528$2\u4EE3\u66FF\u5E76$3",
    )
    .replace(
      /^(?:家里)?没有[^，,。]*[，,]只有(?:孩子的?)?([^，,。]+?)(?:[，,]([^，,。]+))?[，,](?:用了|使用)([^。]+)。?/u,
      (_match, item, detail, amount) =>
        `\u4F7F\u7528${item}${detail ? `\uFF0C${detail}` : ""}\uFF0C\u7528\u91CF${amount}\u3002`,
    )
    .replace(/我选的是?/gu, "\u9009\u7528")
    .replace(/用了/gu, "\u4F7F\u7528")
    .replace(/(?:我的?)?(?:妈妈|爸爸|老公|老婆|孩子|宝宝)/gu, "")
    .replace(/我(?=[加放倒切取装煮蒸炒炸煎烤焖炖淋刷撒包卷压擀买做用拿选留吃喝])/gu, "")
    .replace(/我(?:用的是|用的是|使用的是|用了|用的|使用)/gu, "\u4F7F\u7528")
    .replace(/我(?:把|将)/gu, "\u5C06")
    .replace(/我(?:需要|可以|先|再|重新)/gu, (match) =>
      match.startsWith("\u6211\u9700\u8981")
        ? "\u9700\u8981"
        : match.startsWith("\u6211\u53EF\u4EE5")
          ? "\u53EF\u4EE5"
          : match.slice(1),
    )
    .replace(/我一般/gu, "\u901A\u5E38")
    .replace(/我的(?=[\u3400-\u9fff])/gu, "")
    .replace(/我家/gu, "")
    .replace(/(?:我们|本人|大家|亲们|朋友们)/gu, "")
    .replace(/^(?:自己)?嫌麻烦[，,]\s*/u, "")
    .replace(/^(?:我们|大家)(?=[先将要再把用加入倒切放])/u, "")
    .replace(/^我(?=[先将要再把用加入倒切放])/u, "")
    .replace(/^所以(?=[取把将放倒入用加切])/u, "")
    .replace(/^看[，,。.、！!？?~～]\s*/u, "")
    .replace(/[\u200b-\u200f\u202a-\u202e\ufeff]/gu, "")
    .replace(/[oO0]\s*[（(][^）)]{0,8}[）)]\s*[oO0]/gu, "")
    .replace(/[tT]\s*[\^_]\s*[tT]/gu, "")
    .replace(/[（(](?:ಥ[_\s]*ಥ|∩[_\s]*∩|\^[_\s-]*\^)[）)]/gu, "")
    .replace(/(?<!\d)[~～^_=]+(?!\d)/gu, "")
    .replace(new RegExp(PHOTO_COMMENTARY.source, "gu"), "")
    .replace(
      /(?:[，,；;。]\s*)?(?:这一步|这里|中间过程|过程|步骤|最后|成品)?(?:我|我们)?(?:又)?(?:忘了|忘记|没|没有|来不及|无法)(?:拍照|拍照片|拍过程照|拍过程图)[^。！？!?]*[。！？!?]?/gu,
      "",
    )
    .replace(
      /(?:没有|没买|缺少)([\u3400-\u9fff]{1,12})[时]?[，,]我(?:用的是|用了|用的是|用的|使用的是|使用)([\u3400-\u9fffA-Za-z0-9]{1,18})/gu,
      "\u6CA1\u6709$1\u65F6\uFF0C\u53EF\u7528$2\u4EE3\u66FF",
    )
    .replace(/代替[，,]记得(扎|封|盖|按压)/gu, "\u4EE3\u66FF\u5E76$1")
    .replace(/^(?:要有耐心|耐心)[，,]\s*/u, "")
    .replace(/^记得放/u, "\u653E\u5165")
    .replace(/这个根据个人口味加([\u3400-\u9fff]{1,4})/u, (_match, item) =>
      item === "\u91CF"
        ? "\u7528\u91CF\u53EF\u6309\u53E3\u5473\u8C03\u6574"
        : `${item}\u91CF\u53EF\u6309\u53E3\u5473\u8C03\u6574`,
    )
    .replace(
      /^我的[^，,。！？!?]{0,20}?(?:有点)?(?:多了|少了|大了|小了|厚了|薄了)(?=(?:腌|放|烤|蒸|煮|切|将|把|用|锅|取|倒|炒|焖|炖|煎|炸))/u,
      "",
    )
    .replace(
      /^(?:我老公|我老婆|孩子|宝宝|家人|朋友)(?:不)?(?:喜欢|爱|吃)[^，,。！？!?]*[，,]\s*(?:所以)?/u,
      "",
    )
    .replace(/^so[。.!！?]?$/iu, "")
    .replace(
      /[，,；;。]\s*(?:其实|我觉得|个人觉得|个人感觉|我感觉|我认为|在我看来)[，,\s]*/gu,
      "\uFF0C",
    )
    .replace(/[，,；;。]\s*(?:小贴士|温馨提示|友情提示)[：:，,\s]*/gu, "\uFF0C")
    .replace(/[，,；;。]\s*(?:ps|so)\b[^。！？!?]*[。！？!?]?/giu, "")
    .replace(/因为(?:有)?(?:小朋友|宝宝|孩子)[^，,。！？!?]*[，,]\s*(?:所以)?/gu, "")
    .replace(
      /(?:[，,；;。]\s*)?(?:点赞|收藏|转发|关注公众号|关注微博|扫码|二维码|加微信|微信号|评论区|留言互动|欢迎关注|欢迎收藏)[^。！？!?]*[。！？!?]?/giu,
      "",
    )
    .replace(/[，,]\s*为了(?:拍照|拍图)[^。！？!?]*[。！？!?]?$/gu, "")
    .replace(/[，,]\s*(?:照片|图片|淘宝|店铺|微信|QQ群)[^。！？!?]*[。！？!?]?$/giu, "")
    .replace(/^(?:微波小贴士|小贴士|温馨提示|友情提示)[：:，,\s]*/u, "")
    .replace(/(?:我没用|我懒得|懒得|我没)[^，,。！？!?]*[，,]?/gu, "")
    .replace(
      /[，,]\s*(?:我|我们|本人|自己|老公|老婆|孩子|宝宝|家人|朋友)(?:觉得|感觉|认为|喜欢|爱吃|不喜欢|没想到|发现|懒得|着急)[^。！？!?]*/gu,
      "",
    )
    .replace(
      /[，,]\s*(?:老公|老婆|孩子|宝宝|家人|朋友|大家|吃货|手残党|懒人)[^，,。！？!?]*(?:喜欢|爱吃|好吃|美味|香|不错|好看|可爱|成功|失败)[^。！？!?]*/gu,
      "",
    )
    .replace(new RegExp(PERSONAL_COMMENTARY.source, "gu"), "")
    .replace(
      /[，,]\s*(?:味道|口感|香气|香味|汤浓|香甜|颜色|看起来|看着|吃起来|入口|成品|成品图|这道菜|这样)[^。！？!?]*[。！？!?]?$/gu,
      "",
    )
    .replace(
      /[，,]\s*(?:非常|特别|超级|很|真|太|好|又|而且|并且|还)(?:好吃|美味|香|漂亮|可爱|酥脆|软糯|鲜嫩|诱人|解馋|营养|健康|棒)[^。！？!?]*[。！？!?]?$/gu,
      "",
    )
    .replace(
      /[，,]\s*(?:很好打|很好做|很方便|一点也不浪费|一点也不难|特别方便)[^。！？!?]*[。！？!?]?$/gu,
      "",
    )
    .replace(/[，,]\s*(?:着急|只腌|不是很|不太|感觉|吃完|味道还可以)[^。！？!?]*[。！？!?]?$/gu, "")
    .replace(/[，,]\s*(?:这张?图片|照片)[^。！？!?]*[。！？!?]?$/gu, "")
    .replace(/[，,]\s*(?:我妈|我爸|老公|老婆|孩子|宝宝|家人|朋友)[^。！？!?]*[。！？!?]?$/gu, "")
    .replace(
      /[，,]\s*(?:会更好看|更好吃|更好看|同样美味|非常美味|口感不错|味道更好|简单方便|营养美味)[^。！？!?]*[。！？!?]?$/gu,
      "",
    )
    .replace(
      /(?:[，,。；;]\s*)?(?:不过|但是|可是|而)?\s*(?:我觉得|个人觉得|个人感觉|我感觉|我认为|事实证明|相信自己|自己发挥(?:就好|去)?)[^。！？!?]*[。！？!?]?$/gu,
      "",
    )
    .replace(
      /[，,]\s*(?:真的|确实|简直|实在|特别|非常|超级|太|很|好)[^。！？!?]*(?:好吃|美味|香|漂亮|可爱|成功|不错)[^。！？!?]*[。！？!?]?$/gu,
      "",
    )
    .replace(/(?:如图|见图|如图片|成图片状|图片状)/gu, "")
    .replace(/可爱的(?=[\u3400-\u9fff])/gu, "")
    .replace(/\s*(?:so|ok)\s+easy[。.!！?]?$/iu, "")
    .replace(/(?:就)?ok(?:啦|了|喽|咯|哦|噢|呀|哈|呢|哟|吧)?[。.!！?]?$/iu, "")
    .replace(IMAGE_NARRATION, "")
    .replace(PHOTO_NARRATION_ONLY, "")
    .replace(SHORT_PHOTO_NARRATION, "")
    .replace(/^.*美图[^。！？!?]*[。！？!?]?/gu, "")
    .replace(/^好[，,]\s*(?:现在)?(?:可以)?(?=(?:装盘|出锅|上桌))/u, "")
    .replace(/(?:然后|接着)呢/gu, (match) =>
      match.startsWith("\u7136\u540E") ? "\u7136\u540E" : "\u63A5\u7740",
    )
    .replace(/这样就/gu, "")
    .replace(/^(?:啦|咯|哦|噢|呀|哟|哈|呢|吧|嘛|呐|嘞|哒|嗒)+[，,]?\s*/u, "")
    .replace(/[，,、]?\s*(?:哈哈哈?|嘻嘻+|嘿嘿+|呵呵+|么么哒?|么么)\s*[，,、]?/gu, "\uFF0C")
    .replace(/(?:啦|咯|哦|噢|呀|哟|哈|呢|吧|嘛|呐|嘞|哒|嗒|滴)(?=[，,。！？!?、；;]|$)/gu, "")
    .replace(/^(?:即可)?(?:食用|开吃|开动|上桌|大功告成|完成|成品)[。.!！?]?$/u, "")
    .replace(/[，,；;]\s*(?:即可)?(?:食用|开吃|开动|上桌|大功告成|完成|成品)[。.!！?]?$/u, "")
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
    .replace(/(?:啦|咯|哦|噢|呀|哈|呢|哟|吧|呐|嘞|哒|嗒)+$/gu, "")
    .replace(/[。.~～!！？?，,、；;]+$/gu, "")
    .replace(/^[，,、；;。.!！?]+/u, "")
    .replace(/，{2,}/gu, "\uFF0C")
    .replace(/、{2,}/gu, "\u3001")
    .replace(/(?:。\s*，|，\s*。)/gu, "\u3002")
    .replace(/(?:。\s*){2,}/gu, "\u3002")
    .replace(/[（(]\s*[）)]/gu, "")
    .replace(/\s+/gu, " ")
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
  if (!/[\u3400-\u9fffA-Za-z0-9]/u.test(value)) return true;
  if (COMMENTARY_SENTENCE.test(value)) {
    const hardCommentary =
      /^(?:成品图|成品展示|附图|完成图|步骤图|过程图|图片|照片|内部照|内部组织|豆果美食买的|买的|爱家人|Finally|Tada|哗啦|别拍砖|拍照|拍图|很好打|很好做|很方便)/iu.test(
        value,
      );
    if (hardCommentary || !OPERATION_HINT.test(value)) return true;
  }
  if (EMPTY_STEP.test(value.replace(/[。.!！?]+$/u, "")) || value.length < 2) {
    return true;
  }
  if (PHOTO_NARRATION_ONLY.test(value) || SHORT_PHOTO_NARRATION.test(value)) return true;
  if (/^(?:最后|这|那)?就?是?成品(?:的)?(?:样子|模样|摸样)?[。.!！?]?$/u.test(value)) {
    return true;
  }
  if (PURE_STATE.test(value) && !OPERATION_HINT.test(value)) return true;
  if (SOCIAL_PROMOTION.test(value) && !OPERATION_HINT.test(value)) return true;
  if (PHOTO_COMMENTARY.test(value) && !OPERATION_HINT.test(value)) return true;
  if (PERSONAL_COMMENTARY.test(value) && !OPERATION_HINT.test(value)) return true;
  if (!OPERATION_HINT.test(value)) {
    if (NUMERIC_ONLY.test(value)) return true;
    if (TASTE_COMMENTARY.test(value) && value.length <= 36 && !/[：:]/u.test(value)) return true;
    if (
      OBJECTIVE_STATE_HINT.test(value) &&
      /(?:即可|时|后|关火|出锅|完成)[。.!！?]?$/u.test(value)
    ) {
      return false;
    }
    return false;
  }
  if (
    TASTE_COMMENTARY.test(value) &&
    !OPERATION_HINT.test(value) &&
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
  return cleaned;
}
var PREP_PATTERN =
  /洗|冲洗|泡|浸泡|解冻|切|剁|剪|削皮|去皮|去籽|去蒂|腌|打散|打匀|搅拌|混合|备好|备用|准备|称重|分成/gu;
var COOK_PATTERN =
  /热锅|锅热|热油|油热|烧热|预热|炒|煎|炸|煸|煮|蒸|烘烤|烤制|烤熟|烤至|烤\d|入烤箱|进烤箱|烤箱预热|烤箱上下火|烤箱\d|烘|焖|炖|卤|焯|收汁|翻面|下锅|入锅|加热|大火|中火|小火/gu;
var SEASON_PATTERN =
  /调味|加盐|放盐|加糖|放糖|生抽|老抽|酱油|醋|料酒|蚝油|鸡精|味精|胡椒|辣椒|孜然|香油|麻油|撒上|撒入|淋上|淋入|浇上|浇入|酱汁|芡汁|调成/gu;
var FINISH_PATTERN = /装盘|摆盘|上桌|盛出|出锅后|出炉后/gu;
var PHASE_ORDER = {
  prep: 0,
  cook: 1,
  season: 2,
  finish: 3,
  other: 4,
};
function lastPatternIndex(value, pattern) {
  let lastIndex = -1;
  pattern.lastIndex = 0;
  for (const match of value.matchAll(pattern)) {
    lastIndex = match.index ?? lastIndex;
  }
  pattern.lastIndex = 0;
  return lastIndex;
}
function phaseValue(step) {
  return step.replace(/(?:煮|烤|炒|煎|蒸|炸|炖|焖|烘)好的/gu, "");
}
function hasMixedPhaseDependency(step) {
  const value = phaseValue(step.trim());
  if (!value) return false;
  const matches = [PREP_PATTERN, COOK_PATTERN, SEASON_PATTERN].filter(
    (pattern) => lastPatternIndex(value, pattern) >= 0,
  );
  return matches.length > 1;
}
function canOrganizeRecipeSteps(steps) {
  if (steps.length > 10) return false;
  let hasCooked = false;
  let highestPhaseRank = -1;
  return steps.every((step, index) => {
    const value = phaseValue(step.trim());
    if (!value || !OPERATION_HINT.test(value) || hasMixedPhaseDependency(value)) return false;
    const strongPhaseCount = [PREP_PATTERN, COOK_PATTERN, SEASON_PATTERN].filter(
      (pattern) => lastPatternIndex(value, pattern) >= 0,
    ).length;
    const phase = classifyRecipeStepPhase(value);
    const family = verbFamily(value, phase);
    const phaseRank = PHASE_ORDER[phase];
    if (phaseRank < highestPhaseRank) {
      const safePrepAfterCook =
        phase === "prep" &&
        highestPhaseRank === PHASE_ORDER.cook &&
        ["wash", "thaw", "soak", "cut"].includes(family) &&
        !/(?:盐|糖|酱|油|调味|拌|腌|馅料|面糊)/u.test(value);
      if (!safePrepAfterCook) return false;
    } else {
      highestPhaseRank = phaseRank;
    }
    if (phase === "season" && !hasCooked) return false;
    if (
      phase === "season" &&
      !/(?:出锅|关火|起锅|最后|装盘|上桌|熟|即可)/u.test(value) &&
      steps.slice(index + 1).some((laterStep) => {
        const laterPhase = classifyRecipeStepPhase(laterStep);
        return laterPhase !== "season" && laterPhase !== "finish";
      })
    ) {
      return false;
    }
    if (phase === "finish" && !hasCooked) return false;
    if (phase === "prep" && hasCooked) {
      const safePrep =
        ["wash", "thaw", "soak", "cut"].includes(family) &&
        !/(?:盐|糖|酱|油|调味|拌|腌|馅料|面糊)/u.test(value);
      if (!safePrep) return false;
    }
    if (strongPhaseCount === 0 && lastPatternIndex(value, FINISH_PATTERN) < 0) return false;
    if (phase === "cook") hasCooked = true;
    return true;
  });
}
function classifyRecipeStepPhase(step) {
  const value = phaseValue(step.trim());
  if (!value) return "other";
  if (/(?:备好|备用|准备好|准备食材)[。.!！?]?$/u.test(value)) return "prep";
  if (
    /(?:腌|腌制|腌料|入味|馅料|面糊|酱汁).{0,24}(?:备用|拌均|拌匀|搅成|调成)/u.test(value) ||
    (/(?:拌均|拌匀)/u.test(value) &&
      lastPatternIndex(value, COOK_PATTERN) < 0 &&
      !/(?:出锅|装盘|关火)/u.test(value))
  ) {
    return "prep";
  }
  if (
    /(?:切开|切块|切段).{0,32}(?:涂|加|垫底|搭配|装盘|上桌|食用)/u.test(value) ||
    /(?:可以食用|即可食用|完成摆盘|装盘上桌)[。.!！?]?$/u.test(value)
  ) {
    return "finish";
  }
  const candidates = [
    ["prep", lastPatternIndex(value, PREP_PATTERN)],
    ["cook", lastPatternIndex(value, COOK_PATTERN)],
    ["season", lastPatternIndex(value, SEASON_PATTERN)],
    ["finish", lastPatternIndex(value, FINISH_PATTERN)],
  ];
  const phaseIndexes = candidates.filter(([, index]) => index >= 0);
  phaseIndexes.sort((left, right) => right[1] - left[1]);
  return phaseIndexes[0]?.[0] ?? "other";
}
function verbFamily(step, phase) {
  const families =
    phase === "prep"
      ? [
          ["wash", /洗|冲洗/u],
          ["thaw", /解冻/u],
          ["soak", /泡|浸泡/u],
          ["cut", /切|剁|剪|削皮|去皮|去籽|去蒂/u],
          ["marinate", /腌/u],
          ["mix", /拌|搅|揉|混合|打散|打发/u],
        ]
      : phase === "cook"
        ? [
            ["heat", /热锅|烧热|预热/u],
            ["fry", /炒|煎|炸|煸/u],
            ["cook", /煮|蒸|烤|烘|焖|炖|卤|焯/u],
            ["finish-cook", /收汁|翻面|加热/u],
          ]
        : phase === "season"
          ? [
              [
                "season",
                /调味|盐|糖|生抽|老抽|酱油|醋|料酒|蚝油|鸡精|味精|胡椒|辣椒|孜然|香油|麻油|酱汁|芡汁/u,
              ],
              ["mix-seasoning", /拌|搅|撒|淋|浇|调成/u],
            ]
          : phase === "finish"
            ? [["plate", /装盘|摆盘|上桌|盛出/u]]
            : [];
  for (const [family, pattern] of families) {
    if (pattern.test(step)) return family;
  }
  return "other";
}
function joinMergedSteps(left, right) {
  const normalizedLeft = left.replace(/[。；;]+$/u, "").trim();
  const normalizedRight = right
    .replace(/^[，,；;。\s]+/u, "")
    .replace(/[。]+$/u, "")
    .trim();
  return `${normalizedLeft}\uFF1B${normalizedRight}\u3002`;
}
function organizeRecipeStepLines(steps) {
  const entries = steps
    .map((text, sourceIndex) => ({
      text: text.trim(),
      phase: classifyRecipeStepPhase(text),
      sourceIndex,
    }))
    .filter((entry) => entry.text);
  if (!canOrganizeRecipeSteps(entries.map((entry) => entry.text))) {
    return entries.map((entry) => ({
      text: entry.text,
      phase: entry.phase,
      verbFamily: verbFamily(entry.text, entry.phase),
      sourceIndexes: [entry.sourceIndex],
    }));
  }
  let previousPhase = "other";
  for (const entry of entries) {
    if (entry.phase !== "other") {
      previousPhase = entry.phase;
      continue;
    }
    entry.phase = previousPhase;
  }
  let nextPhase = "other";
  for (let index = entries.length - 1; index >= 0; index -= 1) {
    const entry = entries[index];
    if (entry.phase !== "other") {
      nextPhase = entry.phase;
      continue;
    }
    entry.phase = nextPhase;
  }
  const sorted = entries
    .map((entry) => ({
      ...entry,
      verbFamily: verbFamily(entry.text, entry.phase),
    }))
    .sort(
      (left, right) =>
        PHASE_ORDER[left.phase] - PHASE_ORDER[right.phase] || left.sourceIndex - right.sourceIndex,
    );
  const organized = [];
  for (const entry of sorted) {
    const previous = organized.at(-1);
    const canMerge =
      previous &&
      previous.phase === entry.phase &&
      previous.verbFamily === entry.verbFamily &&
      entry.verbFamily !== "other" &&
      previous.text.length + entry.text.length <= 220;
    if (canMerge) {
      previous.text = joinMergedSteps(previous.text, entry.text);
      previous.sourceIndexes.push(entry.sourceIndex);
      continue;
    }
    organized.push({
      text: entry.text,
      phase: entry.phase,
      verbFamily: entry.verbFamily,
      sourceIndexes: [entry.sourceIndex],
    });
  }
  return organized;
}
export {
  canOrganizeRecipeSteps,
  classifyRecipeStepPhase,
  cleanRecipeStepLines,
  organizeRecipeStepLines,
};
