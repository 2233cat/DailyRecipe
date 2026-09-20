import type { RecipeCardContent } from "./recipe";

export const sampleRecipeCard = {
  number: "No. 07",
  title: "香煎牛肝",
  subtitle: "配无花果与黑莓",
  englishTitle: "Pan-Seared Liver with Figs & Blackberries",
  tags: ["法式主菜", "高蛋白", "30分钟"],
  ingredients: [
    { name: "牛肝", amount: "200 g" },
    { name: "黄油", amount: "20 g" },
    { name: "无花果", amount: "2 枚" },
    { name: "迷迭香", amount: "1 枝" },
    { name: "黑莓", amount: "80 g" },
    { name: "海盐与黑胡椒", amount: "适量" },
  ],
  steps: [
    "牛肝室温回温后吸干水分，以海盐和黑胡椒轻轻调味。",
    "无花果切半，黑莓轻压出汁，备用。",
    "平底锅烧热，放入黄油与迷迭香，牛肝两面各煎约一分钟。",
    "静置两分钟，与无花果、黑莓一同装盘，淋上锅中黄油汁。",
  ],
  time: "30 MIN",
  serves: 2,
  collection: "CookCook · Private recipe collection",
} satisfies RecipeCardContent;
