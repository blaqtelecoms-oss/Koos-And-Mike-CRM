import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronRight, Search, SlidersHorizontal, X } from "lucide-react";

// Home search: type a make or model, tap a suggestion to see it in stock.
export default function ClientSearch({ vehicles = [] }) {
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const models = useMemo(() => {
    const seen = new Map();
    vehicles.forEach((vehicle) => {
      const make = (vehicle.make || "").trim();
      const model = (vehicle.model || "").trim();
      if (!make) return;
      const key = [make, model].filter(Boolean).join(" ");
      if (!seen.has(key)) seen.set(key, { key, make, model });
    });
    return [...seen.values()];
  }, [vehicles]);

  const query = term.trim().toLowerCase();
  const results = (query
    ? models.filter((entry) => entry.key.toLowerCase().includes(query))
    : models
  ).slice(0, 6);

  const go = (value) => {
    setOpen(false);
    navigate(`/ClientInventory?q=${encodeURIComponent(value)}`);
  };

  return (
    <div className="kc-searchbar">
      <form
        className="kc-searchbar-field"
        onSubmit={(event) => {
          event.preventDefault();
          if (term.trim()) go(term.trim());
          else setOpen(true);
        }}
      >
        <Search />
        <input
          value={term}
          onChange={(event) => {
            setTerm(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search models, makes"
          aria-label="Search models and makes"
        />
        {term && (
          <button
            type="button"
            className="kc-searchbar-clear"
            onClick={() => { setTerm(""); setOpen(true); }}
            aria-label="Clear search"
          >
            <X />
          </button>
        )}
      </form>

      <Link to="/ClientInventory" className="kc-searchbar-filter" aria-label="All filters" title="Filters">
        <SlidersHorizontal />
      </Link>

      {open && (
        <>
          <button
            type="button"
            className="kc-searchbar-scrim"
            aria-label="Close search"
            onClick={() => setOpen(false)}
          />
          <div className="kc-searchpanel">
            <div className="kc-searchpanel-head">
              <span>{results.length} model{results.length === 1 ? "" : "s"} in stock</span>
              <button type="button" onClick={() => { setOpen(false); setTerm(""); }}>Cancel</button>
            </div>

            {results.length === 0 ? (
              <div className="kc-searchempty">No stock matches “{term.trim()}”.</div>
            ) : (
              <div className="kc-searchpanel-list">
                {results.map((entry) => (
                  <Link
                    key={entry.key}
                    to={`/ClientInventory?q=${encodeURIComponent(entry.model || entry.make)}`}
                    className="kc-searchrow"
                    onClick={() => setOpen(false)}
                  >
                    <span className="kc-searchrow-mark">{entry.make[0]}</span>
                    <span className="kc-searchrow-name">
                      {entry.make.toUpperCase()}
                      {entry.model ? <> - {entry.model.toUpperCase()}</> : null}
                    </span>
                    <ChevronRight />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
