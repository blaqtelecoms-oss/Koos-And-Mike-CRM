import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Car, Search, Users } from "lucide-react";
import { api } from "@/api/supabaseClient";
import { createPageUrl } from "@/utils";

const LIMIT = 6;

// Top-bar search: finds leads by name / phone / interest and vehicles by title.
export default function GlobalSearch() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const inputRef = useRef(null);

  const { data: leads = [] } = useQuery({
    queryKey: ["global-search", "leads"],
    queryFn: () => api.entities.Lead.listAll("-created_date"),
    enabled: open,
    staleTime: 60000,
  });

  const { data: vehicles = [] } = useQuery({
    queryKey: ["global-search", "vehicles"],
    queryFn: () => api.entities.Vehicle.listAll("title"),
    enabled: open,
    staleTime: 60000,
  });

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const query = term.trim().toLowerCase();

  const leadHits = useMemo(() => {
    if (!query) return [];
    return leads
      .filter((lead) =>
        [lead.lead_name, lead.phone, lead.car_interested, lead.email]
          .some((value) => value && String(value).toLowerCase().includes(query))
      )
      .slice(0, LIMIT);
  }, [leads, query]);

  const vehicleHits = useMemo(() => {
    if (!query) return [];
    return vehicles
      .filter((vehicle) =>
        [vehicle.title, vehicle.make, vehicle.model]
          .some((value) => value && String(value).toLowerCase().includes(query))
      )
      .slice(0, LIMIT);
  }, [vehicles, query]);

  const close = () => {
    setOpen(false);
    setTerm("");
  };

  const go = (page) => {
    close();
    navigate(createPageUrl(page));
  };

  const firstHit = leadHits[0] ? "Leads" : vehicleHits[0] ? "Vehicles" : null;

  const handleKeyDown = (event) => {
    if (event.key === "Escape") close();
    if (event.key === "Enter" && firstHit) go(firstHit);
  };

  return (
    <div className="km-search">
      <button
        type="button"
        className="km-pill km-pill-search"
        onClick={() => (open ? close() : setOpen(true))}
        aria-label="Search leads and vehicles"
      >
        <Search style={{ width: 16, height: 16, strokeWidth: 1.6 }} />
        <span>Search…</span>
      </button>

      {open && (
        <>
          <div className="km-notif-scrim" onClick={close} />
          <div className="km-search-panel" aria-label="Search">
            <div className="km-search-field">
              <Search style={{ width: 15, height: 15, strokeWidth: 1.8, color: "var(--mut)" }} />
              <input
                ref={inputRef}
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Search leads, phone numbers, vehicles…"
                aria-label="Search leads and vehicles"
              />
            </div>

            <div className="km-search-results">
              {!query && <div className="km-search-empty">Type a name, number or vehicle.</div>}

              {query && leadHits.length === 0 && vehicleHits.length === 0 && (
                <div className="km-search-empty">Nothing matches “{term.trim()}”.</div>
              )}

              {leadHits.length > 0 && (
                <>
                  <div className="km-notif-label">Leads</div>
                  {leadHits.map((lead) => (
                    <button type="button" className="km-notif-item" key={lead.id} onClick={() => go("Leads")}>
                      <span className="km-notif-ico"><Users style={{ width: 15, height: 15 }} /></span>
                      <div className="km-notif-body">
                        <b>{lead.lead_name || lead.phone}</b>
                        <span>{[lead.phone, lead.car_interested].filter(Boolean).join(" · ")}</span>
                      </div>
                    </button>
                  ))}
                </>
              )}

              {vehicleHits.length > 0 && (
                <>
                  <div className="km-notif-label">Vehicles</div>
                  {vehicleHits.map((vehicle) => (
                    <button type="button" className="km-notif-item" key={vehicle.id} onClick={() => go("Vehicles")}>
                      <span className="km-notif-ico"><Car style={{ width: 15, height: 15 }} /></span>
                      <div className="km-notif-body">
                        <b>{vehicle.title || [vehicle.make, vehicle.model].filter(Boolean).join(" ")}</b>
                        <span>
                          {[vehicle.status, vehicle.price ? `R ${Number(vehicle.price).toLocaleString("en-ZA")}` : null]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </div>
                    </button>
                  ))}
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
