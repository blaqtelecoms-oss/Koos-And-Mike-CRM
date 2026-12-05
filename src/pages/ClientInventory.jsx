import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/supabaseClient";
import { Car, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import ClientLayout from "@/components/client/ClientLayout";
import ClientVehicleCard from "@/components/client/ClientVehicleCard";
import EmptyState from "@/components/premium/EmptyState";
import Pagination from "@/components/premium/Pagination";

const PAGE_SIZE = 100;

export default function ClientInventory() {
  const [search, setSearch] = useState("");
  const [make, setMake] = useState("All");
  const [page, setPage] = useState(1);

  const { data: vehicles = [], isLoading } = useQuery({
    queryKey: ["vehicles-public", "all"],
    queryFn: () => api.entities.Vehicle.filter({ status: "Available" }, "-created_date", 500),
  });

  // Make categories built from the live stock, busiest first.
  const makes = useMemo(() => {
    const counts = new Map();
    vehicles.forEach((vehicle) => {
      const name = (vehicle.make || "").trim();
      if (!name) return;
      const key = name.toLowerCase();
      const entry = counts.get(key) || { name, count: 0 };
      entry.count += 1;
      counts.set(key, entry);
    });
    return [...counts.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [vehicles]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return vehicles.filter((vehicle) => {
      const matchesTerm = !term || [vehicle.title, vehicle.make, vehicle.model, vehicle.stock_no]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
      const matchesMake = make === "All" || (vehicle.make || "").trim().toLowerCase() === make.toLowerCase();
      return matchesTerm && matchesMake;
    });
  }, [vehicles, search, make]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedVehicles = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  useEffect(() => { setPage(1); }, [search, make]);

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

        <span className={`km-chip ${make === "All" ? "active" : ""}`} onClick={() => setMake("All")}>All makes</span>
        {makes.map(({ name }) => (
          <span
            key={name}
            className={`km-chip ${make.toLowerCase() === name.toLowerCase() ? "active" : ""}`}
            onClick={() => setMake(name)}
          >
            {name}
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
          message="No vehicles match that search. Try another make or model."
          actionLabel="Clear filters"
          onAction={() => { setSearch(""); setMake("All"); }}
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
