import { fireEvent, render, screen, within } from "@testing-library/react";
import { sampleRecipeCard } from "@cookcook/domain";
import { describe, expect, it } from "vitest";
import { RecipeCard } from "./RecipeCard";

describe("RecipeCard", () => {
  it("flips between the front and back faces", () => {
    render(<RecipeCard recipe={sampleRecipeCard} />);

    const card = screen.getByRole("button", { name: /香煎牛肝/ });
    const front = card.querySelector('[data-face="front"]');
    const back = card.querySelector('[data-face="back"]');

    expect(front).toHaveAttribute("aria-hidden", "false");
    expect(back).toHaveAttribute("aria-hidden", "true");

    fireEvent.click(card);

    expect(card).toHaveAttribute("aria-pressed", "true");
    expect(front).toHaveAttribute("aria-hidden", "true");
    expect(back).toHaveAttribute("aria-hidden", "false");
  });

  it("supports a non-interactive presentation", () => {
    render(<RecipeCard recipe={sampleRecipeCard} interactive={false} />);

    const card = screen.getByRole("group", { name: /香煎牛肝/ });
    fireEvent.click(card);

    expect(card).toHaveAttribute("data-flipped", "false");
    expect(card).toHaveAttribute("tabindex", "-1");
  });

  it("supports a seamless presentation for stacked sharing images", () => {
    render(<RecipeCard recipe={sampleRecipeCard} seamless />);

    expect(screen.getByRole("button", { name: /香煎牛肝/ })).toHaveAttribute(
      "data-seamless",
      "true",
    );
  });

  it("renders an imported recipe image and hides failed image requests", () => {
    render(
      <RecipeCard
        recipe={{
          ...sampleRecipeCard,
          imageUrl: "https://example.com/pan-seared-liver.jpg",
        }}
      />,
    );

    const image = screen.getByAltText("香煎牛肝成品图");
    expect(image).toHaveAttribute("src", "https://example.com/pan-seared-liver.jpg");

    fireEvent.error(image);
    expect(image).toHaveAttribute("hidden");
    expect(image).toHaveStyle({ display: "none" });
  });

  it("does not repeat the Chinese title when no English title is available", () => {
    const recipe = {
      ...sampleRecipeCard,
      title: "干煸菜花",
      englishTitle: "干煸菜花",
    };
    const { container } = render(<RecipeCard recipe={recipe} />);
    const front = container.querySelector<HTMLElement>('[data-face="front"]');
    const back = container.querySelector<HTMLElement>('[data-face="back"]');
    if (!front || !back) throw new Error("Recipe faces were not rendered");

    expect(screen.getByRole("heading", { name: "干煸菜花" })).toBeInTheDocument();
    expect(within(front).queryByText("干煸菜花", { selector: "p" })).not.toBeInTheDocument();
    expect(within(back).queryByText("干煸菜花", { selector: "p" })).not.toBeInTheDocument();
  });

  it("keeps a distinct English script title", () => {
    const { container } = render(<RecipeCard recipe={sampleRecipeCard} />);
    const front = container.querySelector<HTMLElement>('[data-face="front"]');
    const back = container.querySelector<HTMLElement>('[data-face="back"]');
    if (!front || !back) throw new Error("Recipe faces were not rendered");

    expect(
      within(front).getByText("Pan-Seared Liver with Figs & Blackberries", { selector: "p" }),
    ).toBeInTheDocument();
    expect(
      within(back).getByText("Pan-Seared Liver with Figs & Blackberries", { selector: "p" }),
    ).toBeInTheDocument();
  });

  it("keeps overflow content and the footer inside the scrollable back face", () => {
    const recipe = {
      ...sampleRecipeCard,
      ingredients: Array.from({ length: 18 }, (_, index) => ({
        name: `食材 ${index + 1}`,
        amount: `${index + 1} 份`,
      })),
      steps: Array.from(
        { length: 16 },
        (_, index) => `第 ${index + 1} 步，保持中小火并翻动食材，直到达到理想状态。`,
      ),
    };
    const { container } = render(<RecipeCard recipe={recipe} defaultFlipped />);
    const back = container.querySelector<HTMLElement>('[data-face="back"]');
    if (!back) throw new Error("Recipe back face was not rendered");

    const scrollRegion = within(back).getByText("食材 18").closest("[data-scroll-region]");
    expect(scrollRegion).toHaveAttribute("data-scroll-region", "recipe-back-content");
    expect(scrollRegion).toContainElement(
      within(back).getByText(recipe.steps.at(-1) ?? "", { selector: "p" }),
    );
    expect(scrollRegion).toContainElement(back.querySelector("footer"));
  });

  it("scrolls the back face with a wheel and does not flip after a touch scroll", () => {
    const { container } = render(<RecipeCard recipe={sampleRecipeCard} defaultFlipped />);
    const card = screen.getByRole("button", { name: /香煎牛肝/ });
    const backContent = container.querySelector<HTMLElement>(
      '[data-scroll-region="recipe-back-content"]',
    );
    if (!backContent) throw new Error("Recipe back scroll region was not rendered");

    Object.defineProperty(backContent, "scrollHeight", { configurable: true, value: 900 });
    Object.defineProperty(backContent, "clientHeight", { configurable: true, value: 400 });
    fireEvent.wheel(backContent, { deltaY: 120 });
    expect(backContent.scrollTop).toBe(328);

    fireEvent.touchStart(backContent, { touches: [{ clientY: 220 }] });
    fireEvent.touchMove(backContent, { touches: [{ clientY: 160 }] });
    fireEvent.click(card);
    expect(card).toHaveAttribute("data-flipped", "true");
  });
});
