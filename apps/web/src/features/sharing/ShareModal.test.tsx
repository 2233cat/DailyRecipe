import { sampleRecipeCatalog } from "@cookcook/domain";
import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ShareModal } from "./ShareModal";

describe("ShareModal", () => {
  it("renders all cards as equal seamless cards that can flip", () => {
    const { container } = render(
      <ShareModal items={sampleRecipeCatalog.slice(0, 3)} locale="zh-CN" onClose={vi.fn()} />,
    );

    const cards = container.querySelectorAll<HTMLElement>('[data-interactive="true"]');
    expect(cards).toHaveLength(3);
    expect([...cards].every((card) => card.dataset.seamless === "true")).toBe(true);

    fireEvent.click(cards[0]!);
    expect(cards[0]).toHaveAttribute("data-flipped", "true");
  });
});
