import { sampleRecipeCatalog } from "@cookcook/domain";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RecipeDeck } from "./RecipeDeck";

describe("RecipeDeck", () => {
  it("moves through cards and exposes flip, favorite, pin and open actions", () => {
    const onOpen = vi.fn();
    render(<RecipeDeck items={sampleRecipeCatalog.slice(0, 3)} onOpen={onOpen} />);

    expect(screen.getByRole("button", { name: "查看 香煎牛肝" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "下一张" }));
    expect(screen.getByRole("button", { name: "查看 香草柠檬鸡胸" })).toBeInTheDocument();

    const flipButton = screen.getByRole("button", { name: "翻面" });
    fireEvent.click(flipButton);
    expect(flipButton).toHaveAttribute("aria-pressed", "true");

    const favoriteButton = screen.getByRole("button", { name: "收藏" });
    fireEvent.click(favoriteButton);
    expect(screen.getByRole("button", { name: "取消收藏" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    const pinButton = screen.getByRole("button", { name: "加入菜单" });
    fireEvent.click(pinButton);
    expect(screen.getByRole("button", { name: "移出菜单" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    fireEvent.click(screen.getByRole("button", { name: "查看 香草柠檬鸡胸" }));
    expect(onOpen).toHaveBeenCalledWith(sampleRecipeCatalog[1]);
  });

  it("switches cards with a horizontal pointer swipe", () => {
    const { container } = render(<RecipeDeck items={sampleRecipeCatalog.slice(0, 3)} />);
    const fan = container.querySelector("[data-deck-fan]");
    if (!fan) throw new Error("Deck fan was not rendered");

    fireEvent.pointerDown(fan, { clientX: 240, clientY: 120, pointerType: "touch" });
    fireEvent.pointerUp(fan, { clientX: 120, clientY: 126, pointerType: "touch" });

    expect(screen.getByRole("button", { name: "查看 香草柠檬鸡胸" })).toBeInTheDocument();
  });

  it("reports controlled favorite changes without keeping duplicate local state", () => {
    const onFavoriteChange = vi.fn();
    const item = sampleRecipeCatalog[0]!;
    render(<RecipeDeck items={[item]} favoriteIds={[]} onFavoriteChange={onFavoriteChange} />);

    fireEvent.click(screen.getByRole("button", { name: "收藏" }));

    expect(onFavoriteChange).toHaveBeenCalledWith(item, true);
    expect(screen.getByRole("button", { name: "收藏" })).toHaveAttribute("aria-pressed", "false");
  });

  it("limits the menu to five recipes", () => {
    const items = [...sampleRecipeCatalog, { ...sampleRecipeCatalog[0]!, id: "sixth-recipe" }];
    render(<RecipeDeck items={items} />);

    for (let index = 0; index < 5; index += 1) {
      fireEvent.click(screen.getByRole("button", { name: "加入菜单" }));
      if (index < 4) {
        fireEvent.click(screen.getByRole("button", { name: "下一张" }));
      }
    }

    fireEvent.click(screen.getByRole("button", { name: "下一张" }));
    expect(screen.getByRole("button", { name: "加入菜单" })).toBeDisabled();
  });

  it("notifies when the active card is near the end of the loaded window", () => {
    const onActiveItemChange = vi.fn();
    const onNearEnd = vi.fn();
    render(
      <RecipeDeck
        items={sampleRecipeCatalog.slice(0, 5)}
        onActiveItemChange={onActiveItemChange}
        onNearEnd={onNearEnd}
      />,
    );

    expect(onActiveItemChange).toHaveBeenCalledWith(sampleRecipeCatalog[0], 0);
    expect(onNearEnd).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "下一张" }));

    expect(onActiveItemChange).toHaveBeenLastCalledWith(sampleRecipeCatalog[1], 1);
    expect(onNearEnd).toHaveBeenCalled();
  });
});
