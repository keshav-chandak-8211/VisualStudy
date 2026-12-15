import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PrimaryButton } from "@/components/primary-button";

describe("PrimaryButton", () => {
  it("renders its children inside a button", () => {
    render(<PrimaryButton>Import Chapter</PrimaryButton>);
    const button = screen.getByRole("button", { name: /import chapter/i }) as HTMLButtonElement;
    expect(button).toBeInTheDocument();
    expect(button.type).toBe("button");
  });

  it("applies the disabled attribute when disabled", () => {
    render(<PrimaryButton disabled>Import Chapter</PrimaryButton>);
    const button = screen.getByRole("button", { name: /import chapter/i });
    expect(button).toBeDisabled();
  });
});
