import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import PropertyMap from "./PropertyMap";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("PropertyMap", () => {
  it("renders an iframe pointing at the property, plus a directions link", () => {
    vi.stubEnv("VITE_GOOGLE_MAPS_API_KEY", "test-key");
    render(<PropertyMap lat="34.099106000000000" lng="-118.418132000000000" />);

    const src = screen.getByTitle("Property location").getAttribute("src");
    expect(src).toContain("key=test-key");
    expect(src).toContain("q=34.099106,-118.418132");

    const link = screen.getByRole("link", { name: "Get Directions" });
    expect(link.getAttribute("href")).toContain("destination=34.099106,-118.418132");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("renders nothing unless both coordinates are present", () => {
    vi.stubEnv("VITE_GOOGLE_MAPS_API_KEY", "test-key");
    for (const [lat, lng] of [[null, "-118.4"], ["34.1", null], ["", ""], [undefined, undefined], [0, 0]]) {
      const { container, unmount } = render(<PropertyMap lat={lat} lng={lng} />);
      expect(container).toBeEmptyDOMElement();
      unmount();
    }
  });

  it("explains what's missing when there is no API key, but still offers directions", () => {
    vi.stubEnv("VITE_GOOGLE_MAPS_API_KEY", "");
    render(<PropertyMap lat="34.1" lng="-118.4" />);
    expect(screen.getByText(/Map unavailable/)).toBeInTheDocument();
    expect(screen.queryByTitle("Property location")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Get Directions" })).toBeInTheDocument();
  });
});