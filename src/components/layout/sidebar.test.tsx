import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useUiStore } from "@/stores/ui-store";
import { renderWithProviders } from "@/test/render";

vi.mock("next/navigation", () => ({ usePathname: () => "/settings/" }));

import { Sidebar } from "./sidebar";

beforeEach(() => useUiStore.setState({ sidebarCollapsed: false }));

describe("Sidebar", () => {
  it("renders every navigation section from the spec", () => {
    renderWithProviders(<Sidebar />);
    for (const title of ["Workspace", "Preferences"]) {
      expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
    }
  });

  it("marks the current page and shows no planned badges", () => {
    renderWithProviders(<Sidebar />);
    const active = screen.getByRole("link", { current: "page" });
    expect(active).toHaveTextContent("Settings");
    expect(within(active).queryByLabelText("planned")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "About" })).not.toHaveTextContent("Soon");
  });

  it("keeps accessible names when collapsed to icons", () => {
    useUiStore.setState({ sidebarCollapsed: true });
    renderWithProviders(<Sidebar />);
    expect(screen.getByRole("link", { name: "Overview" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Settings" })).toBeInTheDocument();
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });
});
