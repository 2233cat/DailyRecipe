import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import { useCatalogStore } from "../features/recipes/model/catalog-store";
import { MobileTabBar } from "./MobileTabBar";

describe("MobileTabBar", () => {
  beforeEach(() => {
    useCatalogStore.setState({ pinnedRecipeIds: [] });
  });

  it("shows the pinned recipe count on the menu icon", () => {
    render(
      <MemoryRouter>
        <MobileTabBar />
      </MemoryRouter>,
    );

    expect(screen.queryByTestId("menu-pin-badge")).not.toBeInTheDocument();
    act(() => {
      useCatalogStore.setState({ pinnedRecipeIds: ["recipe-1", "recipe-2"] });
    });
    expect(screen.getByTestId("menu-pin-badge")).toHaveTextContent("2");
  });
});
