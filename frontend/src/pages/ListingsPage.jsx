import { useEffect, useMemo, useState } from "react";
import { fetchProperties } from "../api/client";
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
  // The latest response, tagged with the request it answers
  const [result, setResult] = useState({ params: null, data: null, error: null });

  // Everything the request depends on, as one object (a new object means a new request)
  const params = useMemo(
    () => ({
      ...appliedFilters,
      ...parseSortValue(sort),
      limit: itemsPerPage,
      offset: (currentPage - 1) * itemsPerPage,
    }),
    [appliedFilters, sort, currentPage, itemsPerPage]
  );

  useEffect(() => {
    let cancelled = false; // ignore responses for requests that were replaced

    fetchProperties(params)
      .then((data) => {
        if (!cancelled) setResult({ params, data, error: null });
      })
      .catch((err) => {
        if (!cancelled) setResult({ params, data: null, error: err.message });
      });

    return () => {
      cancelled = true;
    };
  }, [params]);

  // Loading = the stored response is not for the current request yet.
  // This also hides stale results while a new request is in flight.
  const loading = result.params !== params;
  const data = loading ? null : result.data;
  const error = loading ? null : result.error;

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