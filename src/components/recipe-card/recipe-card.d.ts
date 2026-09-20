export interface RecipeIngredient {
  name: string;
  amount: string;
}

export interface RecipeCardData {
  number: string;
  title: string;
  subtitle: string;
  englishTitle: string;
  tags: string[];
  ingredients: RecipeIngredient[];
  steps: string[];
  time: string;
  serves: number | string;
  collection: string;
}

export declare const sampleRecipe: Readonly<RecipeCardData>;

export declare class RecipeCard extends HTMLElement {
  static readonly observedAttributes: string[];
  recipe: RecipeCardData;
  flipped: boolean;
  stack: boolean;
  noninteractive: boolean;
  flip(): void;
  showFront(): void;
  showBack(): void;
  render(): void;
}

declare global {
  interface HTMLElementTagNameMap {
    "recipe-card": RecipeCard;
  }
}
