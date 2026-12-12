import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PropertyImageGallery from "./PropertyImageGallery";
import Lightbox from "./Lightbox";

const urls = ["https://x.com/1.jpg", "https://x.com/2.jpg", "https://x.com/3.jpg"];
const photos = JSON.stringify(urls);

describe("PropertyImageGallery", () => {
  it("clicking a thumbnail updates the main image", () => {
    render(<PropertyImageGallery photos={photos} alt="Home" />);
    fireEvent.click(screen.getByRole("button", { name: "Show photo 2" }));
    const main = screen.getByRole("button", { name: "Open photo in full screen" });
    expect(within(main).getByRole("img")).toHaveAttribute("src", urls[1]);
  });

  it("has no thumbnail strip for a single photo, and shows a message for none", () => {
    const { unmount } = render(<PropertyImageGallery photos={JSON.stringify([urls[0]])} />);
    expect(screen.queryByRole("button", { name: /Show photo/ })).not.toBeInTheDocument();
    unmount();
    render(<PropertyImageGallery photos="" />);
    expect(screen.getByText("No photos available")).toBeInTheDocument();
  });

  it("opens the lightbox on click and closes it with Escape", async () => {
    const user = userEvent.setup();
    render(<PropertyImageGallery photos={photos} alt="Home" />);
    await user.click(screen.getByRole("button", { name: "Open photo in full screen" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("Lightbox", () => {
  const setup = (index = 0) => {
    const onClose = vi.fn();
    const onIndexChange = vi.fn();
    render(
      <Lightbox photos={urls} index={index} onIndexChange={onIndexChange} onClose={onClose} alt="Home" />
    );
    return { onClose, onIndexChange };
  };

  // userEvent sends keys to the FOCUSED element, so this fails if the overlay isn't focusable
  it("closes on Escape", async () => {
    const user = userEvent.setup();
    const { onClose } = setup();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("left and right arrow keys navigate, wrapping at the ends", async () => {
    const user = userEvent.setup();
    const { onIndexChange } = setup(0);
    await user.keyboard("{ArrowRight}");
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
    await user.keyboard("{ArrowLeft}");
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
  });

  it("the on-screen arrows navigate too", () => {
    const { onIndexChange } = setup(1);
    fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
    fireEvent.click(screen.getByRole("button", { name: "Previous photo" }));
    expect(onIndexChange).toHaveBeenLastCalledWith(0);
  });

  it("closes when the backdrop or the close button is clicked, but not when the photo is", () => {
    const { onClose } = setup();
    fireEvent.click(screen.getByRole("img"));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("dialog"));
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});