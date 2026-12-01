import { createContext, useContext, useState } from "react";

const SearchContext = createContext({ query: "", setQuery: () => {} });

// One search term for the top bar; list pages filter their own rows with it.
export function SearchProvider({ children }) {
  const [query, setQuery] = useState("");
  return <SearchContext.Provider value={{ query, setQuery }}>{children}</SearchContext.Provider>;
}

export const useSearch = () => useContext(SearchContext);
