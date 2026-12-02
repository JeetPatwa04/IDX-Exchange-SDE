import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ListingsPage from "./ListingsPage";
import { fetchProperties } from "../api/client";

vi.mock("../api/client", () => ({ fetchProperties: vi.fn() }));

const makePage = (params) => ({
  total: 100,
  limit: params.limit,
  offset: params.offset,
  results: Array.from({ length: 20 }, (_, i) => ({
    id: params.offset + i + 1,
    L_ListingID: String(params.offset + i + 1),
    L_Address: `${params.offset + i + 1} Test St`,
    L_SystemPrice: 500000,
  })),
});

const lastCall = () => fetchProperties.mock.calls.at(-1)[0];
const sortSelect = () => screen.getByLabelText("Sort by");

async function renderPage() {
  render(
    <MemoryRouter>
      <ListingsPage />
    </MemoryRouter>
  );
  await screen.findByText(/Showing 1-20 of 100/);
}

describe("ListingsPage sorting", () => {
  beforeEach(() => {
    fetchProperties.mockReset();
    fetchProperties.mockImplementation(async (params) => makePage(params));
    window.scrollTo = vi.fn(); // jsdom does not implement scrollTo
  });

  it("sends the chosen sort to the API", async () => {
    await renderPage();
    fireEvent.change(sortSelect(), { target: { value: "L_SystemPrice:desc" } });
    await waitFor(() =>
      expect(lastCall()).toMatchObject({ sortBy: "L_SystemPrice", sortOrder: "desc", offset: 0 })
    );
  });

  it("keeps the sort when the page changes", async () => {
    await renderPage();
    fireEvent.change(sortSelect(), { target: { value: "L_SystemPrice:asc" } });
    await waitFor(() => expect(lastCall()).toMatchObject({ sortBy: "L_SystemPrice" }));

    fireEvent.click(await screen.findByRole("button", { name: "Page 2" }));
    await waitFor(() =>
      expect(lastCall()).toMatchObject({ sortBy: "L_SystemPrice", sortOrder: "asc", offset: 20 })
    );
    expect(sortSelect()).toHaveValue("L_SystemPrice:asc");
  });

  it("goes back to page 1 when the sort changes", async () => {
    await renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Page 3" }));
    await waitFor(() => expect(lastCall().offset).toBe(40));

    fireEvent.change(sortSelect(), { target: { value: "L_Keyword2:desc" } });
    await waitFor(() => expect(lastCall()).toMatchObject({ sortBy: "L_Keyword2", offset: 0 }));
  });

  it("resets the sort when new filters are applied", async () => {
    await renderPage();
    fireEvent.change(sortSelect(), { target: { value: "L_SystemPrice:asc" } });
    await waitFor(() => expect(lastCall()).toMatchObject({ sortBy: "L_SystemPrice" }));

    fireEvent.change(screen.getByLabelText("City"), { target: { value: "Irvine" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    await waitFor(() => expect(lastCall()).toEqual({ city: "Irvine", limit: 20, offset: 0 }));
    expect(sortSelect()).toHaveValue("");
  });

  it("resets the sort when filters are cleared", async () => {
    await renderPage();
    fireEvent.change(sortSelect(), { target: { value: "L_SystemPrice:asc" } });
    await waitFor(() => expect(lastCall()).toMatchObject({ sortBy: "L_SystemPrice" }));

    fireEvent.click(screen.getByRole("button", { name: "Clear Filters" }));
    await waitFor(() => expect(lastCall()).toEqual({ limit: 20, offset: 0 }));
    expect(sortSelect()).toHaveValue("");
  });
});