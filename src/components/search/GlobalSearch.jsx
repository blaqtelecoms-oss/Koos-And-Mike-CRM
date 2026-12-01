import { Search, X } from "lucide-react";
import { useSearch } from "@/lib/SearchContext";

// Inline top-bar search: what you type filters the list on the page you are on.
export default function GlobalSearch() {
  const { query, setQuery } = useSearch();

  return (
    <label className="km-pill km-pill-search">
      <Search style={{ width: 16, height: 16, strokeWidth: 1.6 }} />
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search this page…"
        aria-label="Search this page"
      />
      {query && (
        <button type="button" onClick={() => setQuery("")} aria-label="Clear search">
          <X style={{ width: 14, height: 14 }} />
        </button>
      )}
    </label>
  );
}
