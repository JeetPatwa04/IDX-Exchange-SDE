import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import OpenHouses from "./OpenHouses";
import { fetchOpenHouses } from "../api/client";

vi.mock("../api/client", () => ({ fetchOpenHouses: vi.fn() }));

const row = (overrides = {}) => ({
  id: 1,
  OpenHouseDate: "2027-01-16T06:00:00.000Z",
  OH_StartTime: "10:00:00",
  OH_EndTime: "11:00:00",
  all_data: JSON.stringify({ OpenHouseRemarks: "Light refreshments" }),
  ...overrides,
});

describe("OpenHouses", () => {
  beforeEach(() => {
    fetchOpenHouses.mockReset();
  });

  it("shows the date, formatted times, and remarks pulled from all_data", async () => {
    fetchOpenHouses.mockResolvedValue([row()]);
    render(<OpenHouses listingId="1189612705" />);

    expect(await screen.findByText(/Jan 16, 2027/)).toBeInTheDocument();
    expect(screen.getByText(/10:00 AM/)).toBeInTheDocument();
    expect(screen.getByText(/11:00 AM/)).toBeInTheDocument();
    expect(screen.getByText("Light refreshments")).toBeInTheDocument();
  });

  it("omits remarks when there are none", async () => {
    fetchOpenHouses.mockResolvedValue([row({ all_data: JSON.stringify({ OpenHouseRemarks: null }) })]);
    const { container } = render(<OpenHouses listingId="1189612705" />);

    await screen.findByText(/Jan 16, 2027/);
    expect(container.querySelector(".open-house__remarks")).toBeNull();
  });

  it("shows a loading message first", () => {
    fetchOpenHouses.mockResolvedValue([]);
    render(<OpenHouses listingId="1189612705" />);
    expect(screen.getByText("Loading open houses…")).toBeInTheDocument();
  });

  it("shows a message when there are no open houses", async () => {
    fetchOpenHouses.mockResolvedValue([]);
    render(<OpenHouses listingId="1189612705" />);
    expect(await screen.findByText("No open houses scheduled")).toBeInTheDocument();
  });

  it("shows an error message when the request fails", async () => {
    fetchOpenHouses.mockRejectedValue(new Error("boom"));
    render(<OpenHouses listingId="1189612705" />);
    expect(await screen.findByText(/boom/)).toBeInTheDocument();
  });
});