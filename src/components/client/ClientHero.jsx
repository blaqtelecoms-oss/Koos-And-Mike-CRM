import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Car, RefreshCw, Search } from "lucide-react";
import VehicleImage from "@/components/VehicleImage";

const AUTOPLAY_MS = 7000;

const CAR_COPY = [
  {
    kicker: "Welcome to the K&M app",
    tag: "Featured stock",
    title: <>Find your next car,<br /><em>right here.</em></>,
    body: "Browse live stock, register your interest, trade in your car or ask us to source one — all in the app.",
    cta: { label: "Browse vehicles", to: "/ClientInventory" },
  },
  {
    kicker: "Just landed",
    tag: "Just landed",
    title: <>New arrivals,<br /><em>before anyone else.</em></>,
    body: "Every car is checked, photographed and priced the moment it reaches the floor — then it lands here first.",
    cta: { label: "Browse vehicles", to: "/ClientInventory" },
  },
  {
    kicker: "Finance in-house",
    tag: "Finance available",
    title: <>One team,<br /><em>from first look to keys.</em></>,
    body: "Finance, trade-in and paperwork are all arranged under one roof, so you can drive away sooner.",
    cta: { label: "Register interest", to: "/ClientRegister" },
  },
];

const SERVICE_SLIDES = [
  {
    kind: "service",
    key: "trade-in",
    kicker: "Trade-in service",
    title: <>Your car is worth<br /><em>more than a trade.</em></>,
    body: "Send us the details and we'll come back with a fair, no-obligation offer — settled and swapped in one visit.",
    cta: { label: "Value my trade-in", to: "/ClientTradeIn" },
    icon: RefreshCw,
  },
  {
    kind: "service",
    key: "sourcing",
    kicker: "Vehicle sourcing",
    title: <>Can't find it?<br /><em>We'll source it.</em></>,
    body: "Tell us the car you're after — spec, budget, colour — and our buyers will track one down for you.",
    cta: { label: "Request a car", to: "/ClientCarRequest" },
    icon: Search,
  },
];

export default function ClientHero({ vehicles = [] }) {
  const slides = useMemo(() => {
    const cars = vehicles.slice(0, 3).map((vehicle, i) => ({
      kind: "car",
      key: vehicle.id || `car-${i}`,
      vehicle,
      ...CAR_COPY[i],
    }));

    if (!cars.length) {
      cars.push({ kind: "intro", key: "intro", ...CAR_COPY[0], icon: Car });
    }

    return [...cars, ...SERVICE_SLIDES];
  }, [vehicles]);

  const count = slides.length;
  const [index, setIndex] = useState(0);
  const touchStart = useRef(null);

  useEffect(() => {
    setIndex((current) => (current >= count ? 0 : current));
  }, [count]);

  useEffect(() => {
    if (count < 2) return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const timer = setTimeout(() => setIndex((current) => (current + 1) % count), AUTOPLAY_MS);
    return () => clearTimeout(timer);
  }, [index, count]);

  const slide = slides[index] || slides[0];
  const vehicle = slide.vehicle;
  const title = vehicle
    ? vehicle.title || [vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(" ")
    : "";
  const ArtIcon = slide.icon || Car;

  const onTouchStart = (event) => {
    touchStart.current = event.touches[0]?.clientX ?? null;
  };

  const onTouchEnd = (event) => {
    if (touchStart.current == null) return;
    const delta = (event.changedTouches[0]?.clientX ?? touchStart.current) - touchStart.current;
    touchStart.current = null;
    if (Math.abs(delta) > 45) {
      setIndex((current) => (current + (delta < 0 ? 1 : -1) + count) % count);
    }
  };

  return (
    <section
      className="kc-app-hero"
      aria-roledescription="carousel"
      aria-label="Featured cars and services"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className="kc-app-hero-body">
        <div key={`copy-${slide.key}`} className="kc-app-hero-copy">
          <span className="kc-app-hero-kicker">{slide.kicker}</span>
          <h1>{slide.title}</h1>
          <p>{slide.body}</p>
          <Link className="kc-app-hero-cta" to={slide.cta.to}>
            {slide.cta.label} <ArrowRight />
          </Link>
        </div>

        <div key={`art-${slide.key}`} className="kc-app-hero-art">
          {vehicle ? (
            <Link to={`/ClientInventory/${vehicle.id}`} aria-label={`View ${title}`}>
              <VehicleImage src={vehicle.images?.[0]} alt={title} />
            </Link>
          ) : (
            <span className="kc-app-hero-orb"><ArtIcon /></span>
          )}
        </div>
      </div>

      <div className="kc-app-hero-foot">
        <div className="kc-app-hero-dots">
          {slides.map((entry, i) => (
            <button
              key={entry.key}
              type="button"
              className={`kc-app-hero-dot${i === index ? " active" : ""}`}
              onClick={() => setIndex(i)}
              aria-label={`Show slide ${i + 1}: ${entry.kicker}`}
              aria-current={i === index ? "true" : undefined}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
