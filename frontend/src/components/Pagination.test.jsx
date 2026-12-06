import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Pagination from "./Pagination";

const setup = (currentPage, totalPages) => {
  const onPageChange = vi.fn();
  const utils = render(
    <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={onPageChange} />
  );
  return { onPageChange, ...utils };
};

const pageButton = (n) => screen.getByRole("button", { name: `Page ${n}` });

describe("Pagination", () => {
  it("renders nothing when there is only one page", () => {
    const { container } = setup(1, 1);
    expect(container).toBeEmptyDOMElement();
  });

  it("first page: Previous is disabled, Next is enabled, page 1 is active", () => {
    setup(1, 10);
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
    expect(pageButton(1)).toHaveAttribute("aria-current", "page");
  });

  it("last page: Next is disabled, Previous is enabled, last page is active", () => {
    setup(10, 10);
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Previous" })).toBeEnabled();
    expect(pageButton(10)).toHaveAttribute("aria-current", "page");
  });

  it("middle page: both arrows enabled, two ellipses, only nearby pages shown", () => {
    setup(5, 24);
    expect(screen.getByRole("button", { name: "Previous" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
    expect(screen.getAllByText("…")).toHaveLength(2);
    [1, 4, 5, 6, 24].forEach((n) => expect(pageButton(n)).toBeInTheDocument());
    expect(screen.queryByRole("button", { name: "Page 2" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Page 23" })).not.toBeInTheDocument();
  });

  it("near the start: one ellipsis, after page 5", () => {
    setup(2, 24);
    expect(screen.getAllByText("…")).toHaveLength(1);
    [1, 2, 3, 4, 5, 24].forEach((n) => expect(pageButton(n)).toBeInTheDocument());
  });

  it("near the end: one ellipsis, last page appears once", () => {
    setup(23, 24);
    expect(screen.getAllByText("…")).toHaveLength(1);
    [1, 20, 21, 22, 23, 24].forEach((n) => expect(pageButton(n)).toBeInTheDocument());
    expect(screen.getAllByRole("button", { name: "Page 24" })).toHaveLength(1);
  });

  it("shows no ellipsis when every page fits", () => {
    setup(3, 5);
    expect(screen.queryByText("…")).not.toBeInTheDocument();
    [1, 2, 3, 4, 5].forEach((n) => expect(pageButton(n)).toBeInTheDocument());
  });

  it("clicking a page number calls onPageChange with that page", () => {
    const { onPageChange } = setup(5, 24);
    fireEvent.click(pageButton(6));
    expect(onPageChange).toHaveBeenCalledWith(6);
  });

  it("Previous and Next move one page", () => {
    const { onPageChange } = setup(5, 24);
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onPageChange).toHaveBeenLastCalledWith(6);
    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    expect(onPageChange).toHaveBeenLastCalledWith(4);
  });

  it("does not navigate from a disabled button or to the current page", () => {
    const { onPageChange } = setup(1, 10);
    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    fireEvent.click(pageButton(1));
    expect(onPageChange).not.toHaveBeenCalled();
  });
});