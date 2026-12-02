import { Home, Car, UserPlus, RefreshCw, Search, Radio } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

export const CLIENT_NAV = [
  { label: "Home", path: "/ClientPortal", icon: Home },
  { label: "Inventory", path: "/ClientInventory", icon: Car },
  { label: "Register", path: "/ClientRegister", icon: UserPlus },
  { label: "Trade-In", path: "/ClientTradeIn", icon: RefreshCw },
  { label: "Request a Car", path: "/ClientCarRequest", icon: Search },
  { label: "Music Station", href: "https://zeno.fm/radio/KM-radio-neog/", icon: Radio, external: true },
];

// Desktop navigation — a segmented pill bar that follows the active route.
export default function ClientNav() {
  const { pathname } = useLocation();
  const links = CLIENT_NAV.filter((item) => !item.external);

  return (
    <nav className="kc-nav" aria-label="Client portal pages">
      {links.map(({ label, path }) => {
        const active = pathname === path || (path !== "/ClientPortal" && pathname.startsWith(`${path}/`));
        return (
          <Link
            key={label}
            to={path}
            aria-current={active ? "page" : undefined}
            className={`kc-nav-link ${active ? "active" : ""}`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
