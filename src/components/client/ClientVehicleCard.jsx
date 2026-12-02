import { Link } from "react-router-dom";
import { Gauge, Cog, Fuel, ChevronRight } from "lucide-react";
import VehicleImage from "@/components/VehicleImage";
import { formatVehiclePrice } from "@/lib/vehicleOptions";

export default function ClientVehicleCard({ vehicle }) {
  const title = vehicle.title || [vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(" ");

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
        <div className="kc-car-title">{title}</div>

        <div className="kc-car-meta">
          {vehicle.mileage ? <span><Gauge />{Number(vehicle.mileage).toLocaleString()} km</span> : null}
          {vehicle.transmission ? <span><Cog />{vehicle.transmission}</span> : null}
          {vehicle.fuel ? <span><Fuel />{vehicle.fuel}</span> : null}
        </div>

        <div className="kc-car-foot">
          <span>{vehicle.finance_available ? <b>Finance available</b> : vehicle.stand || "In stock"}</span>
          <ChevronRight />
        </div>
      </div>
    </Link>
  );
}
