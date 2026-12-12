import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import PropertyImageCarousel from "./PropertyImageCarousel";

const photos = JSON.stringify([
  "https://x.com/1.jpg",
  "https://x.com/2.jpg",
  "https://x.com/3.jpg",
]);

describe("PropertyImageCarousel", () => {
  it("shows the first photo and a 1 / 3 counter", () => {
    render(<PropertyImageCarousel photos={photos} />);
    expect(screen.getByRole("img")).toHaveAttribute("src", "https://x.com/1.jpg");
    expect(screen.getByText("1 / 3")).toBeInTheDocument();
  });

  it("cycles forward and wraps around backward", () => {
    render(<PropertyImageCarousel photos={photos} />);
    fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
    expect(screen.getByText("2 / 3")).toBeInTheDocument();
    expect(screen.getByRole("img")).toHaveAttribute("src", "https://x.com/2.jpg");

    fireEvent.click(screen.getByRole("button", { name: "Previous photo" }));
    fireEvent.click(screen.getByRole("button", { name: "Previous photo" }));
    expect(screen.getByText("3 / 3")).toBeInTheDocument();
  });

  it("does not trigger the parent's click handler when an arrow is clicked", () => {
    const onParentClick = vi.fn();
    render(
      <div onClick={onParentClick}>
        <PropertyImageCarousel photos={photos} />
      </div>
    );
    fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
    expect(onParentClick).not.toHaveBeenCalled();
  });

  it("hides arrows and counter for a single photo", () => {
    render(<PropertyImageCarousel photos={JSON.stringify(["https://x.com/1.jpg"])} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByText("1 / 1")).not.toBeInTheDocument();
  });

  it("shows a placeholder for missing or malformed photos", () => {
    for (const bad of [null, "", "not json"]) {
      const { unmount } = render(<PropertyImageCarousel photos={bad} />);
      expect(screen.getByText("No photo available")).toBeInTheDocument();
      unmount();
    }
  });

  it("shows a fallback when the image fails to load", () => {
    render(<PropertyImageCarousel photos={photos} />);
    fireEvent.error(screen.getByRole("img"));
    expect(screen.getByText("Photo unavailable")).toBeInTheDocument();
  });
});