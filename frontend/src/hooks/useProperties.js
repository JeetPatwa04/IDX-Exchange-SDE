import { useEffect, useState } from "react";
import { fetchProperties } from "../api/client";

// Fetches a page of properties whenever `params` changes.
// `params` must be memoized by the caller (a new object means a new request).
export default function useProperties(params) {
  // The latest response, tagged with the request it answers
  const [result, setResult] = useState({ params: null, data: null, error: null });

  useEffect(() => {
    let cancelled = false; // ignore responses for requests that were replaced

    fetchProperties(params)
      .then((data) => {
        if (!cancelled) setResult({ params, data, error: null });
      })
      .catch((err) => {
        if (!cancelled) setResult({ params, data: null, error: err.message || "Request failed" });
      });

    return () => {
      cancelled = true;
    };
  }, [params]);

  // Loading = the stored response is not for the current request yet.
  // This also hides stale results while a new request is in flight.
  const loading = result.params !== params;
  return {
    data: loading ? null : result.data,
    loading,
    error: loading ? null : result.error,
  };
}