import { createContext, useContext, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

const SearchContext = createContext({ query: "", setQuery: () => {} });

// One search term for the top bar; list pages filter their own rows with it.
export function SearchProvider({ children }) {
  const [query, setQuery] = useState("");
  const { pathname } = useLocation();

  // The term belongs to the page you are on, so it starts fresh after navigating.
  useEffect(() => { setQuery(""); }, [pathname]);

  return <SearchContext.Provider value={{ query, setQuery }}>{children}</SearchContext.Provider>;
}

export const useSearch = () => useContext(SearchContext);

// Live match for the top-bar term: true when any given field contains it.
export const matchesQuery = (query, ...fields) => {
  const term = (query || "").trim().toLowerCase();
  if (!term) return true;
  return fields.some((field) => String(field ?? "").toLowerCase().includes(term));
};
