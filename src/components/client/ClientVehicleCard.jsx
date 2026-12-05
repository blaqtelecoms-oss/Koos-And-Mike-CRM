import { Link } from "react-router-dom";
import { Cog, Fuel, ChevronRight } from "lucide-react";
import VehicleImage from "@/components/VehicleImage";
import { formatVehiclePrice } from "@/lib/vehicleOptions";

const MILEAGE_RE = /^\d[\d\s,.]*\s*km$/i;

export default function ClientVehicleCard({ vehicle }) {
  const raw = vehicle.title || [vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(" ");
  // Titles are stored as "2023 | MAKE | MODEL | 60,000 km" — split them so the
  // year and mileage can sit in a quiet label instead of shouting in the title.
  const segments = raw.split("|").map((part) => part.trim()).filter(Boolean);
  const year = segments.find((part) => /^\d{4}$/.test(part)) || vehicle.year || "";
  const mileage = vehicle.mileage
    ? Number(vehicle.mileage).toLocaleString()
    : (segments.find((part) => MILEAGE_RE.test(part)) || "").replace(/\s*km$/i, "");
  const title = segments.filter((part) => part !== year && !MILEAGE_RE.test(part)).join(" ") || raw;
  const specs = [vehicle.transmission, vehicle.fuel].filter(Boolean);

  return (
    <Link to={`/ClientInventory/${vehicle.id}`} className="kc-car">
      <div className="kc-car-media">
        <VehicleImage src={vehicle.images?.[0]} alt={title} />
        {vehicle.status && vehicle.status !== "Available" && (
          <span className="kc-car-tag">{vehicle.status}</span>
        )}
        {vehicle.price ? <span className="kc-car-price">{formatVehiclePrice(vehicle.price)}</span> : null}
      </div>

      <div className="kc-car-body">
        {(year || mileage) && (
          <div className="kc-car-eyebrow">
            {year && <span>{year}</span>}
            {mileage && <span>{mileage} km</span>}
          </div>
        )}

        <div className="kc-car-title">{title}</div>

        {specs.length > 0 && (
          <div className="kc-car-meta">
            {vehicle.transmission ? <span><Cog />{vehicle.transmission}</span> : null}
            {vehicle.fuel ? <span><Fuel />{vehicle.fuel}</span> : null}
          </div>
        )}

        <div className="kc-car-foot">
          <span>{vehicle.finance_available ? <b>Finance available</b> : vehicle.stand || "In stock"}</span>
          <ChevronRight />
        </div>
      </div>
    </Link>
  );
}
