import { sampleRecipeCatalog } from "@cookcook/domain";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PinnedTray } from "./PinnedTray";

describe("PinnedTray", () => {
  it("opens the back side, pages through names and returns from the side area", () => {
    render(<PinnedTray items={sampleRecipeCatalog.slice(0, 2)} />);

    const openButton = screen.getByRole("button", { name: "香煎牛肝" });
    fireEvent.click(openButton);

    expect(screen.getByTestId("preview-card")).toHaveAttribute("data-flipped", "true");
    const dialog = screen.getByRole("dialog");
    fireEvent.click(screen.getByRole("button", { name: "下一张食谱卡" }));
    expect(screen.getByTestId("preview-card").getAttribute("aria-label")).toContain("香草柠檬鸡胸");
    expect(screen.getByTestId("preview-card")).toHaveAttribute("data-flipped", "true");

    fireEvent.click(dialog);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(openButton);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
