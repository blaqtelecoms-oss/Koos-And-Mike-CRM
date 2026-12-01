import { Car } from "lucide-react";
import GlassCard from "@/components/premium/GlassCard";
import StatusPill from "@/components/premium/StatusPill";
import Avatar from "@/components/premium/Avatar";
import VehicleImage from "@/components/VehicleImage";

const formatPrice = (price) => (price ? `R ${Number(price).toLocaleString()}` : "Price on Request");

// What the dashboard shows while a search term is active: matching vehicles and leads.
export default function SearchResults({ query, leads = [], vehicles = [] }) {
  const term = query.trim();
  const total = leads.length + vehicles.length;

  return (
    <div style={{ maxWidth: "100%" }}>
      <div className="km-hero">
        <div>
          <h1 className="km-h1">Results for <b>{term}</b></h1>
          <div className="km-sub">
            {total} match{total === 1 ? "" : "es"} across vehicles and leads
          </div>
        </div>
      </div>

      {total === 0 ? (
        <div className="km-card km-empty">Nothing matches “{term}” — try a name, a car or a status.</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {vehicles.length > 0 && (
            <GlassCard>
              <div className="km-card-header">
                Vehicles <span className="km-chip">{vehicles.length}</span>
              </div>
              <div className="km-vehicle-grid">
                {vehicles.map(vehicle => (
                  <div key={vehicle.id}>
                    <div style={{ aspectRatio: "16/10", borderRadius: 16, overflow: "hidden", position: "relative", background: "rgba(0,0,0,.05)" }}>
                      {vehicle.images?.length > 0 ? (
                        <VehicleImage src={vehicle.images[0]} alt={vehicle.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Car style={{ width: 48, height: 48, color: "var(--mut)", opacity: 0.3 }} />
                        </div>
                      )}
                      <div style={{ position: "absolute", top: 8, right: 8 }}><StatusPill status={vehicle.status} /></div>
                    </div>
                    <div style={{ paddingTop: 12 }}>
                      <div style={{ fontWeight: 600, color: "var(--ink)", fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={vehicle.title}>
                        {vehicle.title}
                      </div>
                      <div style={{ fontSize: 16, fontWeight: 700, color: "var(--gold-deep)", whiteSpace: "nowrap" }}>{formatPrice(vehicle.price)}</div>
                      <div style={{ fontSize: 12, color: "var(--mut)", marginTop: 8, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {vehicle.stand && <span>Stand: {vehicle.stand}</span>}
                        {vehicle.mileage && <span> · {vehicle.mileage.toLocaleString()} km</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}

          {leads.length > 0 && (
            <GlassCard>
              <div className="km-card-header">
                Leads <span className="km-chip">{leads.length}</span>
              </div>
              <div className="km-table-wrap">
                <table className="km-table km-table-cards">
                  <thead>
                    <tr><th>Lead</th><th>Interest</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {leads.map(lead => (
                      <tr key={lead.id}>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: 10, fontWeight: 500, color: "var(--ink)" }}>
                            <Avatar name={lead.lead_name || "?"} />
                            {lead.lead_name}
                          </div>
                        </td>
                        <td style={{ color: "var(--mut)" }}>{lead.car_interested || "—"}</td>
                        <td><StatusPill status={lead.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </GlassCard>
          )}
        </div>
      )}
    </div>
  );
}
