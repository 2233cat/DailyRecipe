# RecipeCard Web Component

零依赖食谱卡组件，支持菜谱数据驱动、正反翻转、键盘操作和响应式尺寸。默认保持 `3:2` 横向卡面，窄容器下自动切换为适合阅读的纵向比例。

## 使用

```html
<script type="module" src="/src/components/recipe-card/recipe-card.js"></script>

<recipe-card id="recipe"></recipe-card>

<script type="module">
  const card = document.querySelector("#recipe");

  card.recipe = {
    number: "No. 07",
    title: "香煎牛肝",
    subtitle: "配无花果与黑莓",
    englishTitle: "Pan-Seared Liver with Figs & Blackberries",
    tags: ["法式主菜", "高蛋白", "30分钟"],
    ingredients: [
      { name: "牛肝", amount: "200 g" },
      { name: "黄油", amount: "20 g" }
    ],
    steps: [
      "牛肝室温回温后吸干水分。",
      "两面煎熟后静置装盘。"
    ],
    time: "30 MIN",
    serves: 2,
    collection: "CookCook · Private recipe collection"
  };
</script>
```

## API

| 属性或方法 | 类型 | 说明 |
| --- | --- | --- |
| `recipe` | `RecipeCardData` | 菜谱数据 |
| `flipped` | `boolean` | 控制当前显示正面或背面 |
| `stack` | `boolean` | 启用背后的叠卡效果 |
| `noninteractive` | `boolean` | 禁用点击和键盘翻面 |
| `flip()` | `void` | 切换正反面 |
| `showFront()` | `void` | 显示正面 |
| `showBack()` | `void` | 显示背面 |

组件会派发 `recipe-flip` 事件，`event.detail` 包含 `flipped` 和当前 `recipe`。

## 主题变量

组件支持在宿主元素上覆盖 CSS 变量：

```css
recipe-card {
  --rc-gold: #dfb55c;
  --rc-gold-light: #f8dfa0;
  --rc-card-black: #0b0906;
  --rc-text: #d7ba79;
  --rc-title-font: "华文细黑", "STXihei", sans-serif;
}
```

## React 接入

```jsx
import { useEffect, useRef } from "react";
import "../components/recipe-card/recipe-card.js";

export function RecipeCardView({ recipe }) {
  const ref = useRef(null);

  useEffect(() => {
    ref.current.recipe = recipe;
  }, [recipe]);

  return <recipe-card ref={ref} />;
}
```
