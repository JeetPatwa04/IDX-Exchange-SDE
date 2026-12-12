import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import PropertyDetailPage from "./PropertyDetailPage";
import { fetchPropertyDetail, fetchOpenHouses } from "../api/client";

vi.mock("../api/client", () => ({
  fetchPropertyDetail: vi.fn(),
  fetchOpenHouses: vi.fn(),
}));

const property = {
  id: 1,
  L_ListingID: "1189612705",
  L_SystemPrice: 390000,
  L_Address: "967 Calle Aragon",
  L_City: "Laguna Woods",
  L_State: "CA",
  L_Zip: "92637",
  L_Keyword2: 2,
  LM_Dec_3: "2.0",
  LM_Int2_3: 1164,
  YearBuilt: 1965,
  L_Remarks: "Quaint and charming home.\r\nSecond line",
  L_Photos: "",
  L_Type_: "SingleFamilyResidence",
  L_Status: "Active",
  ListAgentFullName: "Amber Allen",
  LMD_MP_Latitude: null,
  LMD_MP_Longitude: null,
};

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/property/:id" element={<PropertyDetailPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe("PropertyDetailPage", () => {
  beforeEach(() => {
    fetchPropertyDetail.mockReset();
    fetchOpenHouses.mockReset();
    fetchOpenHouses.mockResolvedValue([]);
    window.scrollTo = vi.fn(); // jsdom does not implement scrollTo
  });

  it("shows a loading message, then the property details", async () => {
    fetchPropertyDetail.mockResolvedValue(property);
    renderAt("/property/1189612705");

    expect(screen.getByText("Loading property…")).toBeInTheDocument();
    expect(await screen.findByText("$390,000")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "967 Calle Aragon" })).toBeInTheDocument();
    expect(screen.getByText("Laguna Woods, CA 92637")).toBeInTheDocument();
    expect(screen.getByText("1,164")).toBeInTheDocument();
    expect(screen.getByText("1965")).toBeInTheDocument();
    expect(screen.getByText(/Quaint and charming home/)).toBeInTheDocument();
    expect(screen.getByText("Single Family Residence")).toBeInTheDocument();
    expect(screen.getByText("Amber Allen")).toBeInTheDocument();
    expect(await screen.findByText("No open houses scheduled")).toBeInTheDocument();
    expect(fetchPropertyDetail).toHaveBeenCalledWith("1189612705");
  });

  it("shows placeholders for missing data and hides the map without coordinates", async () => {
    fetchPropertyDetail.mockResolvedValue({ ...property, L_SystemPrice: null, L_Remarks: null });
    renderAt("/property/1189612705");

    expect(await screen.findByText("Price unavailable")).toBeInTheDocument();
    expect(screen.getByText("No description available.")).toBeInTheDocument();
    expect(screen.getByText("No photos available")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Location" })).not.toBeInTheDocument();
  });

  it("shows an error and a way back, not a crash, for an unknown listing", async () => {
    fetchPropertyDetail.mockRejectedValue(new Error("No property found with listing ID invalid-id"));
    renderAt("/property/invalid-id");

    expect(await screen.findByRole("alert")).toHaveTextContent("No property found with listing ID invalid-id");
    expect(screen.getByRole("link", { name: "Return to all listings" })).toHaveAttribute("href", "/");
    expect(fetchOpenHouses).not.toHaveBeenCalled();
  });

  it("has a Back link to the listings page", async () => {
    fetchPropertyDetail.mockResolvedValue(property);
    renderAt("/property/1189612705");
    expect(await screen.findByRole("link", { name: "Back" })).toHaveAttribute("href", "/");
  });
});