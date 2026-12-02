import { useState, useEffect } from "react";
import { api } from "@/api/supabaseClient";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, Car, Edit, Trash2, ExternalLink } from "lucide-react";
import GlassCard from "@/components/premium/GlassCard";
import StatusPill from "@/components/premium/StatusPill";
import EmptyState from "@/components/premium/EmptyState";
import VehicleImage from "@/components/VehicleImage";
import VehicleFormDialog from "@/components/vehicles/VehicleFormDialog";
import { STANDS, STATUSES, formatVehiclePrice } from "@/lib/vehicleOptions";

export default function Vehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterStand, setFilterStand] = useState("all");

  useEffect(() => { loadVehicles(); }, []);

  const loadVehicles = async () => { const data = await api.entities.Vehicle.list("-created_date", 500); setVehicles(data); setLoading(false); };

  const handleEdit = (vehicle) => { setEditingVehicle(vehicle); setShowForm(true); };
  const handleDelete = async (id) => { if (confirm("Are you sure you want to delete this vehicle?")) { await api.entities.Vehicle.delete(id); loadVehicles(); } };

  const filteredVehicles = vehicles.filter(v => {
    const ms = v.title?.toLowerCase().includes(search.toLowerCase()) || v.make?.toLowerCase().includes(search.toLowerCase()) || v.model?.toLowerCase().includes(search.toLowerCase());
    const mst = filterStatus === "all" || v.status === filterStatus;
    const msp = filterStand === "all" || v.stand === filterStand;
    return ms && mst && msp;
  });

  if (loading) return <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 400 }}><div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-400 rounded-full animate-spin" /></div>;

  return (
    <div>
      <div className="km-hero">
        <div>
          <h1 className="km-h1">Vehicles</h1>
          <div className="km-sub">{vehicles.filter(v => v.status === "Available").length} vehicles available</div>
        </div>
        <button className="km-btn-primary" onClick={() => { setEditingVehicle(null); setShowForm(true); }}>
          <Plus style={{ width: 16, height: 16 }} /> Add Vehicle
        </button>
      </div>

      {/* Filters */}
      <GlassCard style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <span className={`km-chip ${filterStatus === "all" ? "active" : ""}`} onClick={() => setFilterStatus("all")}>All · {vehicles.length}</span>
          {STATUSES.map(s => <span key={s} className={`km-chip ${filterStatus === s ? "active" : ""}`} onClick={() => setFilterStatus(s)}>{s}</span>)}
          <div style={{ position: "relative", flex: 1, minWidth: 180, marginLeft: "auto" }}>
            <Search style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", width: 16, height: 16, color: "var(--mut)" }} />
            <Input placeholder="Search by make, model, or title…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ paddingLeft: 36, background: "var(--glass)", border: "1px solid var(--glass-border)", borderRadius: 30, height: 40 }} />
          </div>
          <Select value={filterStand} onValueChange={setFilterStand}>
            <SelectTrigger style={{ width: 140, background: "var(--glass)", border: "1px solid var(--glass-border)", borderRadius: 30, height: 40 }}><SelectValue placeholder="Stand" /></SelectTrigger>
            <SelectContent><SelectItem value="all">All Stands</SelectItem>{STANDS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </GlassCard>

      {/* Vehicle grid */}
      <div className="km-vehicle-grid">
        {filteredVehicles.map(vehicle => (
          <GlassCard key={vehicle.id} tight>
            <div style={{ aspectRatio: "16/10", borderRadius: 16, overflow: "hidden", position: "relative", background: "rgba(0,0,0,.05)" }}>
              {vehicle.images?.length > 0 ? (
                vehicle.website_slug ? (
                  <a href={`https://www.koosandmike.co.za/vehicle/${vehicle.website_slug}`} target="_blank" rel="noreferrer" className="block w-full h-full group">
                    <VehicleImage src={vehicle.images[0]} alt={vehicle.title} className="w-full h-full object-cover group-hover:opacity-80 transition-opacity" />
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"><ExternalLink style={{ width: 32, height: 32, color: "#fff" }} /></div>
                  </a>
                ) : <VehicleImage src={vehicle.images[0]} alt={vehicle.title} className="w-full h-full object-cover" />
              ) : <div className="w-full h-full flex items-center justify-center"><Car style={{ width: 48, height: 48, color: "var(--mut)", opacity: 0.3 }} /></div>}
              <div style={{ position: "absolute", top: 8, right: 8 }}><StatusPill status={vehicle.status} /></div>
            </div>
            <div style={{ paddingTop: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 600, color: "var(--ink)", fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={vehicle.title}>{vehicle.title}</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: "var(--gold-deep)", whiteSpace: "nowrap" }}>{formatVehiclePrice(vehicle.price)}</div>
                </div>
                <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
                  <button onClick={() => handleEdit(vehicle)} style={{ background: "none", border: 0, cursor: "pointer", color: "var(--mut)", padding: 4 }}><Edit style={{ width: 16, height: 16 }} /></button>
                  <button onClick={() => handleDelete(vehicle.id)} style={{ background: "none", border: 0, cursor: "pointer", color: "var(--mut)", padding: 4 }}><Trash2 style={{ width: 16, height: 16 }} /></button>
                </div>
              </div>
              <div style={{ fontSize: 12, color: "var(--mut)", marginTop: 8, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {vehicle.stand && <span>Stand: {vehicle.stand}</span>}
                {vehicle.mileage && <span> · {vehicle.mileage.toLocaleString()} km</span>}
              </div>
              <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", columnGap: 8, rowGap: 2, marginTop: 8, paddingTop: 8, borderTop: "1px solid var(--line)" }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: vehicle.uploaded_to_website ? "var(--gold)" : "var(--mut)", opacity: vehicle.uploaded_to_website ? 1 : 0.3 }} />
                <span style={{ fontSize: 11, color: "var(--mut)", whiteSpace: "nowrap" }}>{vehicle.uploaded_to_website ? "On Website" : "Not Uploaded"}</span>
                {vehicle.finance_available && <span style={{ fontSize: 11, color: "var(--gold-deep)", whiteSpace: "nowrap" }}>· Finance Available</span>}
              </div>
            </div>
          </GlassCard>
        ))}
      </div>

      {filteredVehicles.length === 0 && (
        <EmptyState icon={<Car style={{ width: 20, height: 20, strokeWidth: 1.6 }} />} message="No vehicles found. Try adjusting your search or filters." actionLabel="Add Vehicle" onAction={() => { setEditingVehicle(null); setShowForm(true); }} />
      )}

      <VehicleFormDialog
        open={showForm}
        onOpenChange={(open) => { setShowForm(open); if (!open) setEditingVehicle(null); }}
        vehicle={editingVehicle}
        onSaved={loadVehicles}
      />
    </div>
  );
}
