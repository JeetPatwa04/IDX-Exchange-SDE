// Each value is "<column>:<direction>", using the real rets_property column names.
export const DEFAULT_SORT = "";

export const SORT_OPTIONS = [
  { value: "", label: "Default" },
  { value: "L_SystemPrice:asc", label: "Price: Low to High" },
  { value: "L_SystemPrice:desc", label: "Price: High to Low" },
  { value: "ListingContractDate:desc", label: "Date listed: Newest" },
  { value: "ListingContractDate:asc", label: "Date listed: Oldest" },
  { value: "LM_Int2_3:desc", label: "Square footage: Largest" },
  { value: "LM_Int2_3:asc", label: "Square footage: Smallest" },
  { value: "L_Keyword2:desc", label: "Beds: Most" },
  { value: "L_Keyword2:asc", label: "Beds: Fewest" },
];

// "L_SystemPrice:asc" -> { sortBy: "L_SystemPrice", sortOrder: "asc" }; "" -> {}
export function parseSortValue(value) {
  if (!value) return {};
  const [sortBy, sortOrder] = value.split(":");
  return { sortBy, sortOrder };
}