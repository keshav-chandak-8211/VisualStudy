import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { EmptyState } from "@/components/empty-state";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

describe("EmptyState", () => {
  beforeEach(() => push.mockClear());

  it("explains how to start when there are no chapters", () => {
    render(<EmptyState />);
    expect(screen.getByRole("heading", { name: /import your first chapter/i })).toBeInTheDocument();
  });

  it("opens the chapter library from its action button", () => {
    render(<EmptyState />);
    fireEvent.click(screen.getByRole("button", { name: /open chapter library/i }));
    expect(push).toHaveBeenCalledWith("/chapters");
  });
});
