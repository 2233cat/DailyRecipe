import { fireEvent, render, screen } from "@testing-library/react";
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
});
