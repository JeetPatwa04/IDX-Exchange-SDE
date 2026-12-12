// Parses L_Photos into an array of usable photo URLs.
// Handles null, "", malformed JSON, non-arrays, empty arrays, and junk entries.
// The database stores the photo list as a JSON *string*, not a real array, and the data is
// messy: 211 listings have an empty string (JSON.parse("") throws), and a feed update could
// just as easily deliver null or malformed JSON. A photo problem must never crash the page,
// so every failure path returns [] and the UI shows its "no photo" state instead.

export function getPhotos(raw) {
  let list = raw;

  if (typeof raw === "string") {
    if (raw.trim() === "") return [];
    try {
      list = JSON.parse(raw);
    } catch {
      return [];
    }
  }

  // Valid JSON is not necessarily an array (it could be {} or 42)
  if (!Array.isArray(list)) return [];

  // Keep only http(s) URL strings: this drops nulls and empty strings, and also stops
  // values like "javascript:..." from ever reaching an <img src>.
  return list.filter((url) => typeof url === "string" && /^https?:\/\//i.test(url));
}

// First photo only, for callers that need a single image
export function getFirstPhoto(raw) {
  return getPhotos(raw)[0] ?? null;
}