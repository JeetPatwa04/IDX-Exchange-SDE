import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import PropertyCard from "./PropertyCard";

const property = {
  L_ListingID: "1189612705",
  L_SystemPrice: 390000,
  L_Address: "967 Calle Aragon",
  L_City: "Laguna Woods",
  L_State: "CA",
  L_Keyword2: 2,
  LM_Dec_3: "2.0",
  LM_Int2_3: 1164,
  L_Photos: JSON.stringify(["https://x.com/1.jpg", "https://x.com/2.jpg"]),
};

// Shows the current URL so tests can check where a click navigated to
function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>;
}

function renderCard(overrides = {}) {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <Where />
      <Routes>
        <Route path="/" element={<PropertyCard property={{ ...property, ...overrides }} />} />
        <Route path="/property/:id" element={<p>Detail page</p>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("PropertyCard", () => {
  it("renders the price, stats, address, and city", () => {
    renderCard();
    expect(screen.getByText("$390,000")).toBeInTheDocument();
    expect(screen.getByText(/2 bd · 2 ba · 1,164 sqft/)).toBeInTheDocument();
    expect(screen.getByText("967 Calle Aragon")).toBeInTheDocument();
    expect(screen.getByText("Laguna Woods, CA")).toBeInTheDocument();
  });

  it("shows placeholders instead of null or NaN for missing data", () => {
    renderCard({ L_SystemPrice: null, L_Keyword2: null, LM_Int2_3: null, L_Address: null });
    expect(screen.getByText("Price unavailable")).toBeInTheDocument();
    expect(screen.getByText("Address unavailable")).toBeInTheDocument();
    expect(screen.getByText(/— bd · 2 ba · — sqft/)).toBeInTheDocument();
  });

  it("shows the first photo, or a placeholder when there are none", () => {
    const { unmount } = renderCard();
    expect(screen.getByRole("img")).toHaveAttribute("src", "https://x.com/1.jpg");
    unmount();

    renderCard({ L_Photos: "" });
    expect(screen.getByText("No photo available")).toBeInTheDocument();
  });

  it("links the address to the detail page", () => {
    renderCard();
    expect(screen.getByRole("link", { name: "967 Calle Aragon" })).toHaveAttribute(
      "href",
      "/property/1189612705"
    );
  });

  it("navigates to the detail page when the card is clicked", () => {
    renderCard();
    fireEvent.click(screen.getByRole("article"));
    expect(screen.getByText("Detail page")).toBeInTheDocument();
    expect(screen.getByTestId("where")).toHaveTextContent("/property/1189612705");
  });

  it("navigates when the address link is clicked", () => {
    renderCard();
    fireEvent.click(screen.getByRole("link", { name: "967 Calle Aragon" }));
    expect(screen.getByText("Detail page")).toBeInTheDocument();
  });

  it("does not navigate when a photo arrow is clicked", () => {
    renderCard();
    fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
    expect(screen.getByText("2 / 2")).toBeInTheDocument();
    expect(screen.getByTestId("where")).toHaveTextContent("/");
    expect(screen.queryByText("Detail page")).not.toBeInTheDocument();
  });

  it("has no link and does not navigate when the listing has no ID", () => {
    renderCard({ L_ListingID: null });
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("article"));
    expect(screen.getByTestId("where")).toHaveTextContent("/");
  });
});