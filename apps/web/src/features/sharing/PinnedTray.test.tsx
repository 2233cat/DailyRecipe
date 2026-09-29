import { sampleRecipeCatalog } from "@cookcook/domain";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PinnedTray } from "./PinnedTray";

describe("PinnedTray", () => {
  it("opens the enlarged card and returns by clicking the side area or pressing Escape", () => {
    render(<PinnedTray items={[sampleRecipeCatalog[0]!]} onRemove={vi.fn()} />);

    const openButton = screen.getByRole("button", { name: "打开 香煎牛肝" });
    fireEvent.click(openButton);

    const dialog = screen.getByRole("dialog");
    fireEvent.click(screen.getByTestId("preview-card"));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.click(dialog);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(openButton);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
