import { useEffect, useState } from "react";
import { fetchPropertyDetail } from "../api/client";

// Fetches one property by listing id; re-fetches when the id changes.
export default function usePropertyDetail(id) {
  // The latest response, tagged with the listing id it answers
  const [result, setResult] = useState({ id: null, property: null, error: null });

  useEffect(() => {
    let cancelled = false;

    fetchPropertyDetail(id)
      .then((property) => {
        if (!cancelled) setResult({ id, property, error: null });
      })
      .catch((err) => {
        if (!cancelled) setResult({ id, property: null, error: err.message || "Request failed" });
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  // Loading = the stored response is for a different listing than the one requested
  const loading = result.id !== id;
  return {
    property: loading ? null : result.property,
    loading,
    error: loading ? null : result.error,
  };
}