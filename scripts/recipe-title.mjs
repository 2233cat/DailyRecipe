// packages/domain/src/recipe-title.ts
var MODIFIER_PREFIXES = [
  "\u61D2\u5AB3\u5987\u79C1\u623F\u83DC",
  "\u5B9D\u5B9D\u8F85\u98DF\u5FAE\u8BFE\u5802",
  "\u8F85\u98DF\u5FAE\u8BFE\u5802",
  "\u98DF\u5C1A\u4E89\u9738",
  "\u4E0A\u73ED\u65CF\u5FC5\u5907\u5341\u5206\u949F\u5FEB\u624B",
  "\u53D8\u8EAB\u5496\u5561\u5927\u5E08",
  "\u5B8C\u7F8E",
  "\u9644\u52A0",
  "\u5982\u4F55\u7096\u51FA\u4E00\u9505\u9C9C\u7F8E",
  "\u7626\u8EAB\u5065\u8EAB\u5FC5\u5907\u7F8E\u5473",
  "\u7626\u8EAB\u5065\u8EAB\u5FC5\u5907",
  "\u7626\u8EAB",
  "\u5BAB\u5EF7",
  "\u7F8E\u5BB9",
  "\u5B9D\u5B9D\u7248",
  "\u5B9D\u5B9D\u8F85\u98DF\u7CFB\u5217",
  "\u4E00\u5C81\u4EE5\u5185\u5B9D\u5B9D",
  "\u5B9D\u5B9D\u8425\u517B\u9910",
  "\u5BB6\u5EAD\u7248",
  "\u81EA\u5BB6\u7248",
  "\u7F8E\u56FD\u7248",
  "\u8F7B\u677E\u7248",
  "\u65E0\u9171\u6CB9\u7248",
  "\u5C11\u6CB9\u7248",
  "\u52A0\u8089\u7248",
  "\u65E9\u9910",
  "\u96F6\u98DF",
  "\u8BC4\u6D4B",
  "\u7F8E\u5473",
  "\u513F\u65F6\u7684\u5473\u9053",
  "\u5BB6\u7684\u5473\u9053",
  "\u5E78\u798F\u5473\u9053",
  "\u4E39\u9EA6\u7ECF\u5178\u996E\u98DF",
  "PK\u9152\u5E97",
  "\u9152\u5E97",
  "\u5FAE\u6CE2\u7089\u7248",
  "\u5FAE\u6CE2\u7089",
  "\u7A7A\u6C14\u70B8\u9505\u7248",
  "\u7A7A\u6C14\u70B8\u9505",
  "\u7535\u996D\u9505\u7248",
  "\u7535\u996D\u9505",
  "\u7535\u996D\u7172\u7248",
  "\u7535\u996D\u7172",
  "\u514D\u70E4\u7BB1",
  "\u7535\u70E4\u7BB1\u7248",
  "\u7535\u70E4\u7BB1",
  "\u70E4\u7BB1\u7248",
  "\u70E4\u7BB1",
  "\u7535\u997C\u94DB\u7248",
  "\u7535\u997C\u94DB",
  "\u81EA\u5236\u5B9D\u5B9D",
  "\u5B9D\u5B9D",
  "\u5FC5\u5907",
  "\u517B\u751F",
  "\u51CF\u80A5\u9910",
  "\u624B\u628A\u624B\u6559\u5927\u5BB6",
  "\u624B\u628A\u624B\u6559\u4F60\u505A",
  "\u624B\u628A\u624B\u6559\u4F60",
  "\u6559\u4F60\u4E00\u9053",
  "\u6559\u4F60\u505A",
  "\u4E00\u770B\u5C31\u4F1A",
  "\u65B0\u624B\u4E5F\u80FD\u505A",
  "\u65B0\u624B\u53CB\u597D",
  "\u517B\u989C",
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
var STRICT_NOISE_TERMS = [
  "\u81EA\u52A8\u70F9\u996A\u9505\u7B80\u5355\u505A",
  "\u4E3A\u5B9D\u5B9D\u505A\u8F85\u98DF",
  "\u4E2A\u6708\u5B9D\u5B9D\u78E8\u7259",
  "\u4E00\u6B3E",
  "\u7092\u9E21\u7B80\u5355",
  "\u81EA\u521B",
  "\u83DC\u7537",
  "\u5BBF\u820D\u515A",
  "\u4E0A\u73ED\u65CF",
  "\u597D\u5403\u5230\u6CA1\u670B\u53CB",
  "\u5C45\u5BB6\u5FC5\u5907",
  "\u5230\u6CA1\u670B\u53CB",
  "\u7B80\u5355\u6613\u5B66",
  "\u8D85\u7B80\u5355\u7701\u4E8B",
  "\u5B8C\u6574\u7248",
  "\u6B65\u9AA4\u8BE6\u7EC6",
  "\u5236\u4F5C\u65B9\u6CD5",
  "\u4E00\u6B21\u6210\u529F",
  "\u8D85\u4E0B\u996D",
  "\u597D\u5403\u5230\u7206",
  "\u5230\u7206",
  "\u7B80\u5355\u505A",
  "\u7B80\u5355",
  "\u7B80\u6613",
  "\u61D2\u4EBA\u7248",
  "\u61D2\u4EBA",
  "\u5FEB\u624B",
  "\u96F6\u5931\u8D25",
  "\u8D85\u7EA7",
  "\u65E0\u654C",
  "\u79D8\u5236",
  "\u6B63\u5B97",
  "\u62DB\u724C",
  "\u7F51\u7EA2",
  "\u7206\u6B3E",
  "\u8425\u517B",
  "\u517B\u751F",
  "\u5065\u5EB7\u7248",
  "\u5065\u5EB7",
  "\u4F4E\u8102",
  "\u51CF\u8102",
  "\u65E0\u6D1E",
  "\u5AE9\u6ED1",
  "\u8D85\u5AE9",
  "\u8D85\u7EF5",
  "\u9999\u8F6F",
  "\u8D85\u8F6F",
  "\u9999\u6D53",
  "\u7F8E\u5473",
  "\u597D\u5403",
  "\u4E0B\u996D",
  "\u5F00\u80C3",
  "\u5229\u5668",
  "\u5FC5\u5907",
  "\u8BE6\u7EC6",
  "\u597D\u770B",
  "\u53C8\u7684",
  "\u4F0F\u5929",
  "\u91CD\u53E3\u5473",
  "\u65B0\u624B",
  "\u4E00\u6B21",
  "\u6210\u529F",
  "\u6559\u7A0B",
  "\u6709\u56FE",
  "\u9644\u6559\u7A0B",
  "\u770B\u56FE\u505A",
  "\u6D4B\u8BC4\u62A5\u544A",
  "\u79D8\u65B9",
  "\u51FA\u54C1",
  "\u8C46\u679C",
].sort((left, right) => right.length - left.length);
var STRICT_NOISE_PATTERN = new RegExp(STRICT_NOISE_TERMS.join("|"), "gu");
var FOOD_TERMS = [
  "\u9E21\u7FC5",
  "\u9E21\u7FC5\u6839",
  "\u9E21\u6252",
  "\u7F8A\u817F",
  "\u80A5\u725B",
  "\u6D77\u53C2",
  "\u9F99\u5229\u9C7C",
  "\u5154\u8089",
  "\u6625\u7B0B",
  "\u82A6\u83D4",
  "\u9E21\u817F",
  "\u9E21\u80F8",
  "\u9E21\u80D7",
  "\u9E21\u5757",
  "\u9E21\u8089",
  "\u725B\u8089",
  "\u732A\u8089",
  "\u7F8A\u8089",
  "\u9E21\u86CB\u7FB9",
  "\u814C\u7B03\u9C9C",
  "\u732A\u8E44",
  "\u732A\u811A",
  "\u732A\u5708\u6C64",
  "\u4E94\u82B1\u8089",
  "\u9165\u8089",
  "\u6392\u9AA8",
  "\u91CC\u810A",
  "\u9999\u80A0",
  "\u53C9\u70E7",
  "\u6742\u852C",
  "\u57F9\u6839",
  "\u9C7F\u9C7C",
  "\u6D77\u8707",
  "\u88D9\u5E26\u83DC",
  "\u869D\u70D9",
  "\u867E\u4EC1",
  "\u9C7C\u5934",
  "\u4E09\u6587\u9C7C",
  "\u5E26\u9C7C",
  "\u9EC4\u9C7C",
  "\u79CB\u5200\u9C7C",
  "\u54B8\u9C7C",
  "\u9C7C\u5757",
  "\u9C7C\u7247",
  "\u68D2\u9AA8",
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
  "\u897F\u846B\u82A6",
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
  "\u828B\u5934",
  "\u4E1D\u74DC",
  "\u9EC4\u74DC",
  "\u6728\u74DC",
  "\u6930\u5976",
  "\u6930\u6D46",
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
  "\u70E7\u997C",
  "\u83B2\u84C9",
  "\u7AE0\u9C7C\u5C0F\u4E38\u5B50",
  "\u6838\u6843",
  "\u6843\u9165",
  "\u997C\u5E72",
  "\u4E09\u660E\u6CBB",
  "\u80A0\u7C89",
  "\u85AF\u6761",
  "\u867E\u7C73",
  "\u86CB\u631E",
  "\u62AB\u8428",
  "\u5410\u53F8",
  "\u9762\u5305",
  "\u86CB\u7CD5",
  "\u9EBB\u85AF",
  "\u9984\u9968",
  "\u571F\u53F8",
  "\u8170\u82B1",
  "\u5BFF\u53F8",
  "\u9985\u997C",
  "\u82B1\u5377",
  "\u8C46\u82D7",
  "\u5317\u8C46\u8150",
  "\u8150\u7AF9",
  "\u8001\u5A46\u997C",
  "\u6E29\u6CC9\u86CB",
  "\u78E8\u7259\u68D2",
  "\u7C89\u6761",
  "\u51C9\u7C89",
  "\u7C89\u4E1D",
  "\u610F\u9762",
  "\u610F\u5927\u5229\u9762",
  "\u9762\u6761",
  "\u7C73\u996D",
  "\u897F\u7C73\u9732",
  "\u9992\u5934",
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
  "\u5E03\u4E01",
  "\u4E09\u6837",
  "\u4EC0\u9526",
  "\u4E09\u4E01",
  "\u53CC\u8272",
  "\u6D77\u9646",
  "\u8336",
  "\u62B9\u8336",
  "\u5496\u5561",
  "\u5361\u5E03\u5947\u8BFA",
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
var COOKING_TERMS = [
  "\u7EA2\u70E7",
  "\u7CD6\u918B",
  "\u6E05\u7092",
  "\u51C9\u62CC",
  "\u5E72\u7178",
  "\u751F\u7117",
  "\u5496\u55B1",
  "\u7116",
  "\u95F7",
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
var PROMO_TERMS = [
  "\u8BD5\u7528",
  "\u8BD5\u7528\u62A5\u544A",
  "\u8BD5\u7528\u83DC\u8C31",
  "\u6D3B\u52A8",
  "\u798F\u5229",
  "\u8BFE\u5802",
  "\u5FAE\u8BFE\u5802",
  "\u5173\u6CE8",
  "\u516C\u4F17\u53F7",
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
  "\u7535\u70E4\u7BB1",
  "\u70E4\u7BB1",
  "\u5FAE\u6CE2\u7089",
  "\u7535\u997C\u94DB",
  "\u7834\u58C1\u673A",
  "\u9762\u5305\u673A",
  "\u636E\u8BF4",
  "\u6CA1\u60F3\u5230",
  "\u539F\u6765",
  "\u8FD9\u6837\u505A",
  "\u4E0D\u4EC5",
  "\u8FD8\u80FD",
  "\u53D8\u7626",
  "\u5C0F\u4F19\u4F34",
  "\u8D76\u7D27",
  "\u8D76\u5FEB",
  "\u8BD5\u8BD5",
  "\u6536\u85CF",
  "\u8F6C\u53D1",
  "\u8BC4\u8BBA",
  "\u7CBE\u81F4\u7248",
  "\u597D\u5403\u7684\u4E0D\u5F97\u4E86",
  "\u65E2\u7F8E\u5473",
  "\u53C8\u80FD",
  "\u4F1A\u5BA2\u805A\u9910",
  "\u4E00\u4E2A\u4EBA\u7684\u51CF\u80A5\u5348\u9910",
];
var TITLE_CONNECTORS =
  /(?:自动烹饪锅简单做|一岁宝宝食谱|宝宝辅食系列之|宝宝辅食系列|试用报告之|试用报告|试用菜谱|试用之|试用|宝宝辅食微课堂|辅食微课堂|宝宝辅食|宝宝食谱|宝宝餐|宝宝零食|教你做好|教你做|教你|分分钟|减肥小伙伴|减肥餐|日料|在家尝|私房菜|私家|系列之|系列|川菜|湘菜|粤菜|鲁菜|苏菜|浙菜|闽菜|徽菜|东北菜|VS|PK|の|之)/giu;
var BRAND_AND_TOOL =
  /(?:长帝|格兰仕|东菱|松下|美的|九阳|柏翠|ACA|COUSS|Kitty)[A-Za-z0-9.·°-]*|(?:菁选酱油|橄露(?:Gallo)?[^之—-]{0,30}|美的蒸宝宝|烘焙节|互联网|行业首款|电烤箱[A-Z0-9-]*|烤箱版?|微波炉版?|空气炸锅版?|电饭锅版?|电饭煲版?|面包机版?|料理棒版?|免烤箱版?|无烤箱版)/giu;
var CATEGORY_ONLY_TITLE =
  /^(?:甜品|甜点|蛋糕|面包|饼干|早餐|汤|菜|食谱|美食|零食|饮品|主食|家常菜|下饭菜|下酒菜|拿手菜|学做菜|补脑菜|便当|夜宵|下午茶)$/u;
var GENERIC_FOOD_TERMS = /* @__PURE__ */ new Set([
  "\u751C\u54C1",
  "\u8336",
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
  "\u9E21",
  "\u9E2D",
  "\u9E45",
  "\u725B",
  "\u7F8A",
  "\u732A",
  "\u9C7C",
  "\u867E",
  "\u87F9",
  "\u8089",
  "\u83DC",
]);
function stripTitleDecorations(value) {
  let title = value
    .normalize("NFKC")
    .replace(/➕/gu, "|")
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/[「」『』“”‘’]/gu, "")
    .replace(/^[A-Za-zÀ-ÿ\s'.&-]{3,}(?=[\u3400-\u9fff])/u, "")
    .replace(/#/gu, "|")
    .replace(BRAND_AND_TOOL, "|")
    .replace(STRICT_NOISE_PATTERN, "")
    .replace(/超(?=[低软香嫩好美简快])/gu, "")
    .replace(/^超(?=[\u3400-\u9fff])/u, "")
    .replace(/^版(?=[\u3400-\u9fff])/u, "")
    .replace(/^最(?=的|简)/u, "")
    .replace(/^绝对(?=的)/u, "")
    .replace(/宝宝(?=烤箱|辅食|食谱|餐|零食|蛋糕|面包|饼干)/gu, "")
    .replace(/宝宝(?=$|[\s|])/gu, "")
    .replace(/给(?:宝宝|孩子)(?:吃|做)的?/gu, "")
    .replace(/适合(?:宝宝|孩子)(?:吃|做)?的?/gu, "")
    .replace(/^(?:我们|我)(?:在)?(?:家)?(?:吃|爱)/u, "")
    .replace(/^我家/u, "")
    .replace(/^老爸(?=[\u3400-\u9fff]{2,})/u, "")
    .replace(/^妈妈牌/u, "")
    .replace(/^.*?试用(?:报告|菜谱)?之/gu, "|")
    .replace(TITLE_CONNECTORS, "|")
    .replace(/^\d{4}(?=年|开年|月|日)/u, "")
    .replace(/^[（(]?\d+[）).、:：-]\s*/u, "")
    .replace(/^[一二三四五六七八九十百\d]+(?:分钟|小时)(?:版)?/u, "")
    .replace(/^附(?=[^加])/u, "")
    .replace(/(?<=[\u3400-\u9fff])\s*[-—–−~～]+\s*(?=[\u3400-\u9fff])/gu, "|")
    .replace(/(?<=[\u3400-\u9fff])\s+(?=[A-Za-z])/gu, "|")
    .replace(/(?<=[A-Za-z])\s+(?=[\u3400-\u9fff])/gu, "|")
    .replace(/[！!？?。；;，,、+&→·…]/gu, "|")
    .replace(/\.{1,}/gu, "|")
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
    .replace(/^之(?:[一二三四五六七八九十]\d*)?/u, "")
    .replace(/^的/u, "")
    .replace(/^(?:其实|据说|没想到|原来|今天|这次|分享|教你|给大家)[，,\s]*/u, "")
    .replace(/^.*?(?:这碗|这道|这份|这盘|这款)\s*/u, "")
    .replace(/[（(][^）)]*[）)]/gu, " ")
    .replace(/【[^】]*】/gu, " ")
    .replace(/\[[^\]]*\]/gu, " ")
    .replace(/《[^》]*》/gu, " ")
    .replace(/\s+(?:好吃到.*|太香了.*|香到.*|停不下来.*)$/u, "")
    .replace(/\s+\d{4}(?:[.-]\d{1,2}){1,2}$/u, "")
    .replace(/(?:吃起来|做法大全|做法|教程|一学就会|赶紧收藏|哦|啦|哟|吧)$/u, "")
    .replace(
      /(?:自己瞎玩的|简单的|的独门秘籍|公布全部秘籍|制作方法|的技巧|的味道|居家必备|全家必备|年夜饭必备|测评报告[一二三四五六七八九十]?|做法[一二三四五六七八九十]?|经典|达人版|升级版|版|秘籍|的)$/u,
      "",
    )
    .replace(/养生(?=[汤粥菜饭羹])/gu, "")
    .replace(
      /\s+(?:宝宝|我家|我们|大家|孩子|儿童|学龄|\d+岁|一岁|新手|适合|详细|酸酸甜甜|夏季|冬季|减肥|减脂|低脂|营养|美容|健康|简单营养|浪漫|亲爱的|私房|原创|食谱|教程|大赏|福利|必备|首选|福音|秘诀|技巧|伴侣|味道|做出来|教你|赶紧|赶快|收藏|转发).*$/u,
      "",
    )
    .replace(/(?<=[\u3400-\u9fff])\s+(?=[\u3400-\u9fff])/gu, "")
    .replace(/^[\s/／|]+/u, "")
    .replace(/很(?=[哦啦哟吧呀^~!！?])/gu, "")
    .replace(/[哦啦哟吧呀]+[\s^~!！?]*$/u, "")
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
  for (const term of STRICT_NOISE_TERMS) {
    if (candidate.includes(term)) score -= 6;
  }
  if (candidate.length >= 2 && candidate.length <= 14) score += 3;
  if (candidate.length > 14) score -= candidate.length - 14;
  if (GENERIC_FOOD_TERMS.has(candidate)) score -= 6;
  if (/^(?:据说|没想到|原来|今天|这次|分享|教你|我爱|我家)/u.test(candidate)) score -= 8;
  if (/(?:这样做|不仅|还能|赶紧|赶快|试试|收藏|转发|关注|公众号|课堂)/u.test(candidate)) {
    score -= 8;
  }
  if (/^[A-Za-z0-9\s-]+$/u.test(candidate)) score -= 6;
  if (/^[\d\s.-]+$/u.test(candidate)) score -= 10;
  return score;
}
function cleanRecipeTitle(value) {
  const normalized = value.normalize("NFKC").replace(/\s+/g, " ").trim();
  const connectedSegments = normalized.split(/(?:VS|PK|の|之)/iu);
  if (
    !/试用(?:报告|菜谱)?之/u.test(normalized) &&
    connectedSegments.length > 1 &&
    connectedSegments.every(
      (segment) =>
        !FOOD_TERMS.some((term) => !GENERIC_FOOD_TERMS.has(term) && segment.includes(term)) &&
        !COOKING_TERMS.some((term) => segment.includes(term)),
    )
  ) {
    return normalized;
  }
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
    })
    .replace(/《([^》]{2,24})》/gu, (_match, content) => {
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
  if (/[\u3400-\u9fff]/u.test(normalized)) {
    let whitespaceIndex = normalized.indexOf(" ");
    while (whitespaceIndex > 1) {
      candidates.push({ value: normalized.slice(0, whitespaceIndex), bracket: false });
      whitespaceIndex = normalized.indexOf(" ", whitespaceIndex + 1);
    }
  }
  const narrativeTailIndex = normalized.search(
    /\s+(?:宝宝|我家|我们|大家|孩子|儿童|学龄|\d+岁|一岁|新手|适合|详细|酸酸甜甜|夏季|冬季|减肥|减脂|低脂|营养|美容|健康|简单营养|浪漫|亲爱的|私房|原创|食谱|教程|大赏|福利|必备|首选|福音|秘诀|技巧|伴侣|味道|做出来|教你|赶紧|赶快|收藏|转发)/u,
  );
  if (narrativeTailIndex > 1) {
    candidates.push({ value: normalized.slice(0, narrativeTailIndex), bracket: false });
  }
  const segments = stripTitleDecorations(withoutBrackets).split("|");
  for (const segment of segments) {
    const candidate = stripTitleDecorations(segment);
    if (
      /(?:据说|没想到|原来|这样做|不仅|还能|吃了|变瘦|不一定要|教你|我爱|我家|宝宝都)/u.test(
        candidate,
      )
    ) {
      for (const term of FOOD_TERMS) {
        if (GENERIC_FOOD_TERMS.has(term)) continue;
        const termIndex = candidate.lastIndexOf(term);
        if (termIndex < 0) continue;
        candidates.push({
          value: candidate.slice(termIndex, termIndex + term.length),
          bracket: false,
        });
      }
    }
  }
  const cleanedCandidates = candidates
    .map((candidate) => ({ ...candidate, value: stripTitleDecorations(candidate.value) }))
    .filter((candidate) => candidate.value && !candidate.value.includes("|"));
  if (cleanedCandidates.length === 0) return normalized;
  const best = cleanedCandidates.reduce((currentBest, candidate) =>
    titleScore(candidate.value, candidate.bracket) >
    titleScore(currentBest.value, currentBest.bracket)
      ? candidate
      : currentBest,
  ).value;
  const bestHasDishSignal =
    FOOD_TERMS.some((term) => !GENERIC_FOOD_TERMS.has(term) && best.includes(term)) ||
    COOKING_TERMS.some((term) => best.includes(term));
  if (normalized.endsWith("\u7684") && !bestHasDishSignal) return normalized;
  return normalized.includes("\u4E4B") &&
    best.startsWith("\u4E00") &&
    FOOD_TERMS.some((term) => !GENERIC_FOOD_TERMS.has(term) && best.slice(1).includes(term))
    ? best.slice(1)
    : best;
}
function reviewRecipeTitle(value) {
  const title = cleanRecipeTitle(value).trim();
  BRAND_AND_TOOL.lastIndex = 0;
  const isBrandOnly = BRAND_AND_TOOL.test(value) && !/[\u3400-\u9fff]/u.test(title);
  const isGenericCategory =
    CATEGORY_ONLY_TITLE.test(title) ||
    /^(?:小[\u3400-\u9fff]{1,2}菜|适合孩子的早餐|宝宝蛋糕)$/u.test(title);
  if (!title || isGenericCategory || isBrandOnly) {
    return {
      title: null,
      needsReview: true,
      reviewReasons: ["\u6807\u9898\u7F3A\u5C11\u660E\u786E\u83DC\u540D"],
    };
  }
  if (title.length > 16) {
    return {
      title: null,
      needsReview: true,
      reviewReasons: [
        "\u6807\u9898\u8FC7\u957F\uFF0C\u53EF\u80FD\u5305\u542B\u591A\u4E2A\u83DC\u54C1\u6216\u65E0\u5173\u5185\u5BB9",
      ],
    };
  }
  return {
    title,
    needsReview: false,
    reviewReasons: [],
  };
}
export { cleanRecipeTitle, reviewRecipeTitle };
