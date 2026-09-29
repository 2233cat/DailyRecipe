import { sampleRecipeCatalog } from "@cookcook/domain";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ShareModal } from "./ShareModal";

vi.mock("html-to-image", () => ({
  toPng: vi.fn(async () => "data:image/png;base64,image"),
}));

describe("ShareModal", () => {
  it("flips the complete stack as one seamless card", () => {
    render(<ShareModal items={sampleRecipeCatalog.slice(0, 3)} locale="zh-CN" onClose={vi.fn()} />);

    const stage = screen.getByTestId("share-preview-stage");
    const shell = stage.firstElementChild as HTMLElement;
    expect(shell).toHaveAttribute("data-flipped", "false");
    expect(stage.querySelectorAll('[data-share-face="front"] [data-flipped="false"]')).toHaveLength(
      3,
    );
    expect(stage.querySelectorAll('[data-share-face="back"] [data-flipped="true"]')).toHaveLength(
      3,
    );

    fireEvent.click(screen.getByRole("button", { name: "查看反面" }));
    expect(shell).toHaveAttribute("data-flipped", "true");
    expect(screen.getByRole("button", { name: "查看正面" })).toBeInTheDocument();
  });

  it("exports the front and back stacks as two images", async () => {
    const downloads: string[] = [];
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      downloads.push(this.download);
    });

    render(<ShareModal items={sampleRecipeCatalog.slice(0, 2)} locale="zh-CN" onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "保存正反面" }));

    await waitFor(() => expect(downloads).toHaveLength(2));
    expect(downloads[0]).toContain("front");
    expect(downloads[1]).toContain("back");
    click.mockRestore();
  });
});
