import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Segmented } from "./segmented";

describe("SlidingIndicator", () => {
  it("renders a highlight behind the selected segment", () => {
    const { container } = render(
      <Segmented
        aria-label="Mode"
        value="b"
        onChange={() => {}}
        options={[
          { value: "a", label: "A" },
          { value: "b", label: "B" },
        ]}
      />,
    );
    const indicator = container.querySelector('span[aria-hidden][style*="translate3d"]');
    expect(indicator).not.toBeNull();
  });
});
