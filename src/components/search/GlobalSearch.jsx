import { useRef } from "react";
import { Search } from "lucide-react";
import { useSearch } from "@/lib/SearchContext";

// Inline top-bar search: what you type filters the list on the page you are on.
export default function GlobalSearch() {
  const { query, setQuery } = useSearch();
  const inputRef = useRef(null);

  // A tap anywhere on the pill must land the caret in the field, ready to type.
  const focusInput = (event) => {
    if (event.target === inputRef.current) return;
    event.preventDefault();
    inputRef.current?.focus();
  };
  const ensureFocused = () => {
    if (document.activeElement !== inputRef.current) inputRef.current?.focus();
  };

  return (
    <label className="km-pill km-pill-search" onMouseDown={focusInput} onClick={ensureFocused}>
      <Search style={{ width: 16, height: 16, strokeWidth: 1.6 }} />
      <input
        ref={inputRef}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search this page…"
        aria-label="Search this page"
      />
    </label>
  );
}
