import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/supabaseClient";
import { Car, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import ClientLayout from "@/components/client/ClientLayout";
import ClientVehicleCard from "@/components/client/ClientVehicleCard";
import EmptyState from "@/components/premium/EmptyState";
import Pagination from "@/components/premium/Pagination";
import { STANDS } from "@/lib/vehicleOptions";

const PAGE_SIZE = 100;

export default function ClientInventory() {
  // Home search and make tiles link here with ?q=<make or model>.
  const [params] = useSearchParams();
  const queryParam = params.get("q") || "";
  const [search, setSearch] = useState(queryParam);
  const [stand, setStand] = useState("All");
  const [page, setPage] = useState(1);

  useEffect(() => { setSearch(queryParam); }, [queryParam]);

  const { data: vehicles = [], isLoading } = useQuery({
    queryKey: ["vehicles-public", "all"],
    queryFn: () => api.entities.Vehicle.filter({ status: "Available" }, "-created_date", 500),
  });

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return vehicles.filter((vehicle) => {
      const matchesTerm = !term || [vehicle.title, vehicle.make, vehicle.model, vehicle.stock_no]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
      const matchesStand = stand === "All" || vehicle.stand === stand;
      return matchesTerm && matchesStand;
    });
  }, [vehicles, search, stand]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedVehicles = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  useEffect(() => { setPage(1); }, [search, stand]);

  return (
    <ClientLayout>
      <section className="kc-hero">
        <div>
          <div className="kc-eyebrow"><Car /> Live stock</div>
          <h1>Vehicles</h1>
          <p>Every vehicle below is on our floor right now. Tap a car to see the full details and enquire.</p>
        </div>
        <div className="kc-hero-actions">
          <span className="km-chip" style={{ cursor: "default" }}>
            {vehicles.length} available
          </span>
        </div>
      </section>

      <div className="kc-filters">
        <div className="kc-search">
          <Search />
          <Input
            placeholder="Search make, model or stock number…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search vehicles"
          />
        </div>

        <span className={`km-chip ${stand === "All" ? "active" : ""}`} onClick={() => setStand("All")}>All stands</span>
        {STANDS.map((option) => (
          <span
            key={option}
            className={`km-chip ${stand === option ? "active" : ""}`}
            onClick={() => setStand(option)}
          >
            {option}
          </span>
        ))}

        <span className="kc-count">{filtered.length} vehicle{filtered.length === 1 ? "" : "s"}</span>
      </div>

      {isLoading ? (
        <div style={{ display: "flex", justifyContent: "center", padding: "60px 0" }}>
          <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-400 rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Car style={{ width: 20, height: 20, strokeWidth: 1.6 }} />}
          message="No vehicles match that search. Try another make, model or stand."
          actionLabel="Clear filters"
          onAction={() => { setSearch(""); setStand("All"); }}
        />
      ) : (
        <>
          <div className="kc-cars">
            {pagedVehicles.map((vehicle) => <ClientVehicleCard key={vehicle.id} vehicle={vehicle} />)}
          </div>
          <Pagination
            page={safePage}
            totalPages={totalPages}
            onPageChange={setPage}
            from={(safePage - 1) * PAGE_SIZE + 1}
            to={Math.min(safePage * PAGE_SIZE, filtered.length)}
            total={filtered.length}
            itemLabel="vehicles"
          />
        </>
      )}
    </ClientLayout>
  );
}
