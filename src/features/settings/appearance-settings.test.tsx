import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { renderWithProviders } from "@/test/render";

import { AppearanceSettings } from "./appearance-settings";

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = "";
});

describe("AppearanceSettings", () => {
  it("defaults to dark and switches theme via an accessible radio group", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppearanceSettings />);

    const group = screen.getByRole("radiogroup", { name: "Theme" });
    expect(group).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Dark" })).toHaveAttribute("aria-checked", "true");

    await user.click(screen.getByRole("radio", { name: "Light" }));
    expect(screen.getByRole("radio", { name: "Light" })).toHaveAttribute("aria-checked", "true");
    await waitFor(() => expect(document.documentElement).toHaveClass("light"));
  });
});
