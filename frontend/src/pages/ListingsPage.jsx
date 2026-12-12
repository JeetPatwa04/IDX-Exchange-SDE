import { useMemo, useState } from "react";
import useProperties from "../hooks/useProperties";
import PropertyCard from "../components/PropertyCard";
import PropertyFilters from "../components/PropertyFilters";
import Pagination from "../components/Pagination";
import SortSelect from "../components/SortSelect";
import SiteNav from "../components/SiteNav";
import { DEFAULT_SORT, parseSortValue } from "../utils/sortOptions";
import "./ListingsPage.css";

export default function ListingsPage() {
  const [appliedFilters, setAppliedFilters] = useState({});
  const [sort, setSort] = useState(DEFAULT_SORT);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);

  // Everything the request depends on, as one object (a new object means a new request)
  const params = useMemo(
    () => ({
      ...appliedFilters,
      ...parseSortValue(sort),
      limit: itemsPerPage,
      // Pages are 1-based in the UI, but the API wants a row offset:
      // page 3 at 20 per page starts at row 40.
      offset: (currentPage - 1) * itemsPerPage,
    }),
    [appliedFilters, sort, currentPage, itemsPerPage]
  );

  //Utilize hooks to fetch properties based on the current filters, sort, and pagination
  const { data, loading, error } = useProperties(params);

  // New filters go back to page 1 AND reset the sort (all updates batch into one fetch)
  const handleSearch = (filters) => {
    setAppliedFilters(filters);
    setCurrentPage(1);
    setSort(DEFAULT_SORT);
  };

  const handleClear = () => {
    setAppliedFilters({});
    setCurrentPage(1);
    setSort(DEFAULT_SORT);
  };

  // A new sort order starts from page 1
  const handleSortChange = (value) => {
    setSort(value);
    setCurrentPage(1);
  };

  // Filters and sort stay in state, so changing the page keeps both
  const handlePageChange = (page) => {
    setCurrentPage(page);
    window.scrollTo(0, 0);
  };

  // Total pages = rows / page size, rounded UP so a partial last page still counts
  // (55,212 rows / 20 = 2,760.6 -> 2,761 pages). "Showing X-Y" uses the offset the API
  // echoes back, so it stays correct on the last page where fewer than 20 rows return.
  const totalPages = data ? Math.ceil(data.total / itemsPerPage) : 0;
  const firstShown = data ? data.offset + 1 : 0;
  const lastShown = data ? data.offset + data.results.length : 0;
  const hasResults = data && !loading && !error && data.results.length > 0;

  return (
    <>
      <SiteNav />

      <main className="listings-page">
        <PropertyFilters onSearch={handleSearch} onClear={handleClear} />

        <div className="listings-toolbar">
          {hasResults && (
            <p className="listings-count">
              Showing {firstShown.toLocaleString()}-{lastShown.toLocaleString()} of{" "}
              {data.total.toLocaleString()} properties
            </p>
          )}
          <SortSelect value={sort} onChange={handleSortChange} />
        </div>

        {loading && <p className="listings-status">Loading properties…</p>}

        {error && (
          <div className="listings-error" role="alert">
            <strong>Something went wrong.</strong> {error}
          </div>
        )}

        {data && !loading && !error &&
          (data.results.length === 0 ? (
            <div className="listings-empty">
              <p><strong>No properties found.</strong></p>
              <p>Try widening your price range, removing a filter, or clearing all filters.</p>
            </div>
          ) : (
            <>
              <div className="listings-grid">
                {data.results.map((property) => (
                  <PropertyCard key={property.id} property={property} />
                ))}
              </div>
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
              />
            </>
          ))}
      </main>
    </>
  );
}