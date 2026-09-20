export const sampleRecipe = Object.freeze({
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
});

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
}[char]));

const normalizeRecipe = (value = {}) => {
  const recipe = { ...sampleRecipe, ...value };
  return {
    ...recipe,
    tags: Array.isArray(recipe.tags) ? recipe.tags : [],
    ingredients: Array.isArray(recipe.ingredients) ? recipe.ingredients : [],
    steps: Array.isArray(recipe.steps) ? recipe.steps : [],
  };
};

const cloneRecipe = (recipe) => ({
  ...recipe,
  tags: [...recipe.tags],
  ingredients: recipe.ingredients.map((item) => ({ ...item })),
  steps: [...recipe.steps],
});

const styles = `
  :host {
    display: block;
    inline-size: 100%;
    container-type: inline-size;
    --rc-aspect: 3 / 2;
    --rc-radius: max(4px, 0.53cqw);
    --rc-black: #050403;
    --rc-card-black: #0b0906;
    --rc-gold-deep: #68420e;
    --rc-gold-dark: #916219;
    --rc-gold: #dfb55c;
    --rc-gold-light: #f8dfa0;
    --rc-gold-pale: #fff1c2;
    --rc-gold-line: rgba(223, 181, 92, 0.34);
    --rc-text: #d7ba79;
    --rc-font: "KaiTi", "STKaiti", "Kaiti SC", "FangSong", "STFangsong", "SimSun", serif;
    --rc-title-font: "华文细黑", "STXihei", "等线 Light", "DengXian Light", "微软雅黑 Light", "Microsoft YaHei UI Light", sans-serif;
    --rc-hand-font: "Segoe Script", "Lucida Handwriting", "Monotype Corsiva", "Brush Script MT", cursive;
    --rc-serif: "Lucida Bright", "Times New Roman", Georgia, serif;
  }

  * { box-sizing: border-box; }

  .stage {
    position: relative;
    inline-size: 100%;
    aspect-ratio: var(--rc-aspect);
    perspective: 1800px;
  }

  .backing {
    display: none;
    position: absolute;
    inset: 0;
    border: 1px solid rgba(223, 181, 92, 0.3);
    border-radius: var(--rc-radius);
    background: linear-gradient(145deg, #0f0c07, #080705 61%, #050403);
    box-shadow: 0 26px 80px rgba(0, 0, 0, 0.55);
  }

  :host([stack]) .backing { display: block; }
  :host([stack]) .backing.one { transform: rotate(-4deg) translate(1.9%, -1.5%); }
  :host([stack]) .backing.two { transform: rotate(-8deg) translate(3.8%, -3%); }

  .flip-shell {
    position: absolute;
    inset: 0;
    transform-style: preserve-3d;
    transition: transform 760ms cubic-bezier(0.2, 0.72, 0.2, 1);
  }

  :host([flipped]) .flip-shell { transform: rotateY(180deg); }

  .face {
    position: absolute;
    inset: 0;
    overflow: hidden;
    border: 1px solid rgba(223, 181, 92, 0.44);
    border-radius: var(--rc-radius);
    background:
      radial-gradient(ellipse at 48% 20%, rgba(223, 181, 92, 0.085), transparent 48%),
      radial-gradient(ellipse at 90% 100%, rgba(107, 68, 17, 0.13), transparent 50%),
      linear-gradient(145deg, #100d08 0%, var(--rc-card-black) 48%, #070604 100%);
    box-shadow: 0 32px 88px rgba(0, 0, 0, 0.62), inset 0 0 0 8px rgba(223, 181, 92, 0.022);
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
  }

  .face::before {
    content: "";
    position: absolute;
    inset: 0;
    z-index: 1;
    pointer-events: none;
    opacity: 0.17;
    mix-blend-mode: soft-light;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180' viewBox='0 0 180 180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)' opacity='0.64'/%3E%3C/svg%3E");
    background-size: 180px 180px;
  }

  .face::after {
    content: "";
    position: absolute;
    inset: 0;
    z-index: 2;
    pointer-events: none;
    background: linear-gradient(112deg, transparent 0%, rgba(255, 238, 181, 0.025) 35%, transparent 49%);
  }

  .face.back { transform: rotateY(180deg); }

  .front-content,
  .back-content {
    position: relative;
    z-index: 4;
    inline-size: 100%;
    block-size: 100%;
  }

  .front-content { padding: 4.8cqw 5.87cqw 4.13cqw; }

  .back-content {
    padding: 4.2cqw 5.87cqw 3.33cqw;
    overflow: hidden auto;
    scrollbar-width: none;
  }

  .back-content::-webkit-scrollbar { display: none; }

  p { margin: 0; }

  .gold-ink {
    color: transparent;
    background: linear-gradient(101deg, var(--rc-gold-deep) 0%, var(--rc-gold-dark) 14%, var(--rc-gold-light) 30%, #b27c24 44%, var(--rc-gold-pale) 58%, #805516 78%, #e7c164 100%);
    background-clip: text;
    -webkit-background-clip: text;
    filter: drop-shadow(0 1px 0 rgba(255, 242, 193, 0.12));
  }

  .rule {
    block-size: 1px;
    background: linear-gradient(90deg, transparent, var(--rc-gold-line) 9%, var(--rc-gold-line) 91%, transparent);
  }

  .front-meta,
  .front-footer,
  .back-head,
  .back-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .brand,
  .number,
  .front-footer,
  .back-footer,
  .section-heading,
  .measure,
  .step-number {
    font-family: var(--rc-serif);
    text-transform: uppercase;
    font-variant-numeric: tabular-nums;
  }

  .brand,
  .front-footer,
  .back-footer {
    color: rgba(239, 204, 124, 0.47);
    font-size: max(8px, 1.13cqw);
    line-height: 1;
  }

  .number {
    color: rgba(239, 204, 124, 0.7);
    font-size: max(11px, 1.67cqw);
    line-height: 1;
    font-style: italic;
  }

  .front-meta .rule { flex: 1; margin: 0 2.13cqw; }

  .front-main {
    position: absolute;
    inset: 21.1% 7.73% auto;
    text-align: center;
  }

  .script-title {
    color: #cda349;
    font-family: var(--rc-hand-font);
    font-size: max(13px, 2.6cqw);
    line-height: 1.25;
  }

  .dish-title {
    margin-top: 2cqw;
    font-family: var(--rc-title-font);
    font-size: max(36px, 10.27cqw);
    font-weight: 300;
    line-height: 1;
    font-synthesis: none;
    text-rendering: geometricPrecision;
    -webkit-font-smoothing: antialiased;
  }

  .dish-subtitle {
    margin-top: 2.13cqw;
    color: #d8ae53;
    font-size: max(17px, 3cqw);
    line-height: 1.2;
  }

  .title-rule {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 2cqw;
    inline-size: 60%;
    margin: 3.53cqw auto 0;
  }

  .diamond {
    inline-size: 0.67cqw;
    block-size: 0.67cqw;
    border: 1px solid rgba(223, 181, 92, 0.8);
    transform: rotate(45deg);
  }

  .tags {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 1.73cqw;
    margin: 3cqw 0 0;
    padding: 0;
    list-style: none;
    color: #dcb45f;
    font-family: var(--rc-hand-font);
    font-size: max(10px, 1.8cqw);
    line-height: 1;
  }

  .tags li + li::before {
    content: "·";
    margin-right: 1.93cqw;
    color: rgba(223, 181, 92, 0.52);
    font-family: var(--rc-serif);
  }

  .front-note {
    position: absolute;
    right: 7.4%;
    bottom: 17%;
    color: rgba(231, 191, 105, 0.58);
    font-family: var(--rc-hand-font);
    font-size: max(10px, 1.8cqw);
    transform: rotate(-4deg);
  }

  .front-footer {
    position: absolute;
    inset: auto 5.87% 4.5%;
  }

  .back-head { align-items: flex-start; }

  .back-title {
    font-family: var(--rc-title-font);
    font-size: max(27px, 4.67cqw);
    font-weight: 300;
    line-height: 1;
    font-synthesis: none;
    text-rendering: geometricPrecision;
    -webkit-font-smoothing: antialiased;
  }

  .back-en-title {
    margin-top: 1.27cqw;
    color: #caa04a;
    font-family: var(--rc-hand-font);
    font-size: max(10px, 1.93cqw);
    line-height: 1.2;
  }

  .back-number {
    padding-top: 0.87cqw;
    color: rgba(239, 204, 124, 0.7);
    font-family: var(--rc-hand-font);
    font-size: max(12px, 2.13cqw);
    line-height: 1;
  }

  .back-head-rule { margin: 3.13cqw 0 2.67cqw; }

  .recipe-grid {
    display: grid;
    grid-template-columns: 0.88fr 1.12fr;
    gap: 5.07cqw;
  }

  .section-heading {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin: 0 0 1.53cqw;
    padding-bottom: 0.8cqw;
    border-bottom: 1px solid rgba(223, 181, 92, 0.25);
    color: #dcb45f;
    font-size: max(9px, 1.6cqw);
    line-height: 1;
  }

  .section-heading .label-cn {
    font-family: var(--rc-hand-font);
    font-size: max(12px, 1.93cqw);
    text-transform: none;
  }

  .ingredients {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1.13cqw 2.87cqw;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .ingredients li {
    display: flex;
    align-items: baseline;
    gap: 0.6cqw;
    min-inline-size: 0;
    color: var(--rc-text);
    font-family: var(--rc-hand-font);
    font-size: max(9px, 1.67cqw);
    line-height: 1.25;
  }

  .ingredients .leader {
    flex: 1;
    min-inline-size: 8px;
    border-bottom: 1px dotted rgba(223, 181, 92, 0.33);
  }

  .ingredients .amount {
    flex: 0 0 auto;
    color: #f0cf81;
    font-size: max(8px, 1.47cqw);
  }

  .steps {
    display: grid;
    gap: 1.4cqw;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .steps li {
    display: grid;
    grid-template-columns: 3.47cqw 1fr;
    gap: 0.67cqw;
    color: var(--rc-text);
    font-size: max(9px, 1.67cqw);
    line-height: 1.42;
  }

  .step-number {
    padding-top: 1px;
    color: #c9973b;
    font-size: max(8px, 1.27cqw);
  }

  .back-bottom {
    position: absolute;
    inset: auto 5.87% 4.3%;
  }

  .back-bottom .rule { margin-bottom: 1.33cqw; }

  .measure {
    display: flex;
    gap: 1.8cqw;
    color: rgba(239, 204, 124, 0.6);
    font-size: max(7px, 1.07cqw);
  }

  :host(:not([noninteractive])) .stage { cursor: pointer; }

  :host(:not([noninteractive]):focus-visible) .stage {
    outline: 2px solid rgba(223, 181, 92, 0.85);
    outline-offset: 5px;
    border-radius: var(--rc-radius);
  }

  @container (max-width: 640px) {
    .stage { aspect-ratio: 4 / 5; }
    .front-main { top: 23%; }
    .recipe-grid { grid-template-columns: 1fr; gap: 3.4cqw; }
    .ingredients { gap: 1.5cqw 3.2cqw; }
    .steps { gap: 1.7cqw; }
    .back-bottom { bottom: 3.4%; }
  }

  @media (prefers-reduced-motion: reduce) {
    .flip-shell { transition-duration: 1ms; }
  }
`;

const renderFront = (recipe) => `
  <div class="front-content">
    <header class="front-meta">
      <span class="brand">CookCook · Private Recipe</span>
      <span class="rule"></span>
      <span class="number">${escapeHtml(recipe.number)}</span>
    </header>
    <div class="front-main">
      <p class="script-title">${escapeHtml(recipe.englishTitle)}</p>
      <h1 class="dish-title gold-ink">${escapeHtml(recipe.title)}</h1>
      <p class="dish-subtitle">${escapeHtml(recipe.subtitle)}</p>
      <div class="title-rule" aria-hidden="true"><span class="rule"></span><span class="diamond"></span><span class="rule"></span></div>
      <ul class="tags">${recipe.tags.map((tag) => `<li>${escapeHtml(tag)}</li>`).join("")}</ul>
    </div>
    <p class="front-note">Chef's selection</p>
    <footer class="front-footer"><span>Private recipe collection</span><span>Serves ${escapeHtml(recipe.serves)}</span></footer>
  </div>
`;

const renderBack = (recipe) => `
  <div class="back-content">
    <header class="back-head">
      <div>
        <h2 class="back-title gold-ink">${escapeHtml(recipe.title)}</h2>
        <p class="back-en-title">${escapeHtml(recipe.englishTitle)}</p>
      </div>
      <span class="back-number">${escapeHtml(recipe.number)}</span>
    </header>
    <div class="rule back-head-rule"></div>
    <div class="recipe-grid">
      <section>
        <h3 class="section-heading"><span class="label-cn">食材</span><span>Ingredients</span></h3>
        <ul class="ingredients">${recipe.ingredients.map((item) => `<li><span>${escapeHtml(item.name)}</span><i class="leader"></i><span class="amount">${escapeHtml(item.amount)}</span></li>`).join("")}</ul>
      </section>
      <section>
        <h3 class="section-heading"><span class="label-cn">做法</span><span>Method</span></h3>
        <ol class="steps">${recipe.steps.map((step, index) => `<li><span class="step-number">${String(index + 1).padStart(2, "0")}</span><p>${escapeHtml(step)}</p></li>`).join("")}</ol>
      </section>
    </div>
    <footer class="back-bottom">
      <div class="rule"></div>
      <div class="back-footer"><span>${escapeHtml(recipe.collection)}</span><span class="measure"><b>${escapeHtml(recipe.time)}</b><b>Serves ${escapeHtml(recipe.serves)}</b></span></div>
    </footer>
  </div>
`;

export class RecipeCard extends HTMLElement {
  static observedAttributes = ["flipped", "noninteractive", "stack"];

  #recipe = normalizeRecipe(sampleRecipe);
  #connected = false;
  #front;
  #back;

  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${styles}</style>
      <div class="stage">
        <span class="backing one" aria-hidden="true"></span>
        <span class="backing two" aria-hidden="true"></span>
        <div class="flip-shell">
          <section class="face front" part="front"></section>
          <section class="face back" part="back"></section>
        </div>
      </div>
    `;
    this.#front = root.querySelector(".front");
    this.#back = root.querySelector(".back");

    this.addEventListener("click", (event) => {
      if (!this.hasAttribute("noninteractive") && !this.#isTextSelection()) this.flip();
    });
    this.addEventListener("keydown", (event) => {
      if (this.hasAttribute("noninteractive")) return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        this.flip();
      }
    });
  }

  connectedCallback() {
    this.#connected = true;
    this.render();
  }

  disconnectedCallback() {
    this.#connected = false;
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (name === "flipped" && oldValue !== newValue) {
      this.#syncAccessibility();
      if (this.#connected) {
        this.dispatchEvent(new CustomEvent("recipe-flip", {
          detail: { flipped: this.flipped, recipe: this.recipe },
          bubbles: true,
          composed: true,
        }));
      }
    }
    if (name === "noninteractive" || name === "stack") this.#syncAccessibility();
  }

  #isTextSelection() {
    const selection = globalThis.getSelection?.();
    return Boolean(selection && !selection.isCollapsed && selection.toString());
  }

  get recipe() { return cloneRecipe(this.#recipe); }

  set recipe(value) {
    this.#recipe = normalizeRecipe(value);
    this.render();
  }

  get flipped() { return this.hasAttribute("flipped"); }

  set flipped(value) { this.toggleAttribute("flipped", Boolean(value)); }

  get stack() { return this.hasAttribute("stack"); }

  set stack(value) { this.toggleAttribute("stack", Boolean(value)); }

  get noninteractive() { return this.hasAttribute("noninteractive"); }

  set noninteractive(value) { this.toggleAttribute("noninteractive", Boolean(value)); }

  flip() { this.flipped = !this.flipped; }

  showFront() { this.flipped = false; }

  showBack() { this.flipped = true; }

  render() {
    if (!this.#front || !this.#back) return;
    this.#front.innerHTML = renderFront(this.#recipe);
    this.#back.innerHTML = renderBack(this.#recipe);
    this.#syncAccessibility();
  }

  #syncAccessibility() {
    const interactive = !this.hasAttribute("noninteractive");
    this.tabIndex = interactive ? 0 : -1;
    this.setAttribute("role", interactive ? "button" : "group");
    if (interactive) this.setAttribute("aria-label", `${this.#recipe.title}，${this.flipped ? "翻回正面" : "查看食材和做法"}`);
    else this.removeAttribute("aria-label");
    this.#front?.setAttribute("aria-hidden", String(this.flipped));
    this.#back?.setAttribute("aria-hidden", String(!this.flipped));
  }
}

if (!customElements.get("recipe-card")) {
  customElements.define("recipe-card", RecipeCard);
}
