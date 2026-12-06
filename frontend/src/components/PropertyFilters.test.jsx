import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PropertyFilters from "./PropertyFilters";

describe("PropertyFilters", () => {
  it("renders all six inputs and both buttons", () => {
    render(<PropertyFilters onSearch={vi.fn()} onClear={vi.fn()} />);
    expect(screen.getByLabelText("City")).toBeInTheDocument();
    expect(screen.getByLabelText("ZIP code")).toBeInTheDocument();
    expect(screen.getByLabelText("Min price")).toBeInTheDocument();
    expect(screen.getByLabelText("Max price")).toBeInTheDocument();
    expect(screen.getByLabelText("Beds")).toBeInTheDocument();
    expect(screen.getByLabelText("Baths")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Search" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Clear Filters" })).toBeInTheDocument();
  });

  it("submits only the filled-in values", async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    render(<PropertyFilters onSearch={onSearch} onClear={vi.fn()} />);

    await user.type(screen.getByLabelText("City"), "Irvine");
    await user.type(screen.getByLabelText("Min price"), "300000");
    await user.selectOptions(screen.getByLabelText("Beds"), "3");
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenCalledWith({ city: "Irvine", minPrice: "300000", beds: "3" });
  });

  it("sends nothing for blank or whitespace-only inputs", async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    render(<PropertyFilters onSearch={onSearch} onClear={vi.fn()} />);

    await user.type(screen.getByLabelText("City"), "   ");
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(onSearch).toHaveBeenCalledWith({});
  });

  it("clears the form and calls onClear without searching", async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    const onClear = vi.fn();
    render(<PropertyFilters onSearch={onSearch} onClear={onClear} />);

    await user.type(screen.getByLabelText("City"), "Irvine");
    await user.selectOptions(screen.getByLabelText("Beds"), "3");
    await user.click(screen.getByRole("button", { name: "Clear Filters" }));

    expect(screen.getByLabelText("City")).toHaveValue("");
    expect(screen.getByLabelText("Beds")).toHaveValue("");
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(onSearch).not.toHaveBeenCalled();
  });
});