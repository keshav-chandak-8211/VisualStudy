import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { EmptyState } from "@/components/empty-state";

describe("EmptyState", () => {
  it("renders the empty-state heading", () => {
    render(<EmptyState />);
    expect(
      screen.getByRole("heading", {
        name: /import your first chapter to start building visual recall/i,
      })
    ).toBeInTheDocument();
  });

  it("renders a disabled Import Chapter button", () => {
    render(<EmptyState />);
    const button = screen.getByRole("button", { name: /import chapter/i });
    expect(button).toBeDisabled();
  });
});
