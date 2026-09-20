import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "./App";

describe("App", () => {
  it("renders the recipe card and flips it from the control", () => {
    render(<App />);

    const card = screen.getByRole("button", { name: /香煎牛肝/ });
    expect(card).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(screen.getByRole("button", { name: "翻面" }));

    expect(card).toHaveAttribute("aria-pressed", "true");
  });
});
