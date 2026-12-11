import { useEffect, useState } from "react";
import { fetchOpenHouses } from "../api/client";

// Fetches the open houses for a listing; re-fetches when the listing changes.
export default function useOpenHouses(listingId) {
  const [result, setResult] = useState({ listingId: null, rows: null, error: null });

  useEffect(() => {
    let cancelled = false;

    fetchOpenHouses(listingId)
      .then((rows) => {
        if (!cancelled) setResult({ listingId, rows, error: null });
      })
      .catch((err) => {
        if (!cancelled) setResult({ listingId, rows: null, error: err.message || "Request failed" });
      });

    return () => {
      cancelled = true;
    };
  }, [listingId]);

  const loading = result.listingId !== listingId;
  return {
    rows: loading ? null : result.rows,
    loading,
    error: loading ? null : result.error,
  };
}