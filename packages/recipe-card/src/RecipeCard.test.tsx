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
});
