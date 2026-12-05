import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Home, Car, RefreshCw, Menu, X, Plus, ExternalLink } from "lucide-react";
import { PUBLIC_ASSETS } from "@/lib/supabaseUrl";
import { CLIENT_NAV, isClientNavActive } from "@/components/client/clientNav";
import "@/components/client/dock.css";

// Phone dock: two tabs either side of a raised action button, plus the sheet.
const PRIMARY = [
  { label: "Home", path: "/ClientPortal", icon: Home },
  { label: "Vehicles", path: "/ClientInventory", icon: Car },
  { label: "Trade-In", path: "/ClientTradeIn", icon: RefreshCw },
];

export default function ClientMobileNav() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const left = PRIMARY.slice(0, 2);
  const right = PRIMARY.slice(2);
  const isActive = (item) => isClientNavActive(item.path, pathname);

  const tab = (item) => {
    const Icon = item.icon;
    return (
      <Link
        key={item.label}
        to={item.path}
        className={`km-mnav-tab ${isActive(item) ? "active" : ""}`}
        aria-label={item.label}
        title={item.label}
      >
        <Icon />
        <span className="kc-dock-label">{item.label}</span>
      </Link>
    );
  };

  return (
    <>
      {open && <div className="km-mnav-backdrop" onClick={() => setOpen(false)} />}

      {open && (
        <div className="km-mnav-sheet" role="dialog" aria-label="All pages">
          <div className="km-mnav-sheet-head">
            <div className="km-user-card" style={{ flex: 1 }}>
              <img src={`${PUBLIC_ASSETS}/km-logo-round.png`} alt="" style={{ width: 32, height: 32, objectFit: "contain" }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <b>Koos &amp; Mike Cars</b>
                <small>Client portal</small>
              </div>
            </div>
            <button className="km-mnav-close" onClick={() => setOpen(false)} aria-label="Close menu">
              <X style={{ width: 18, height: 18 }} />
            </button>
          </div>

          <div className="km-mnav-groups">
            <div>
              <div className="km-nav-group-label">Client Portal</div>
              {CLIENT_NAV.map((item) => {
                const Icon = item.icon;
                const row = (
                  <span className="km-nav-item">
                    <Icon style={{ width: 18, height: 18, strokeWidth: 1.6 }} />
                    <span>{item.label}</span>
                    {item.external && <ExternalLink style={{ width: 13, height: 13, marginLeft: "auto", opacity: .45 }} />}
                  </span>
                );
                return item.external ? (
                  <a key={item.label} href={item.href} target="_blank" rel="noreferrer" style={{ textDecoration: "none" }}>{row}</a>
                ) : (
                  <Link key={item.label} to={item.path} onClick={() => setOpen(false)} style={{ textDecoration: "none" }}>{row}</Link>
                );
              })}
            </div>

            <div>
              <div className="km-nav-group-label">Information</div>
              <Link to="/ClientPrivacy" onClick={() => setOpen(false)} style={{ textDecoration: "none" }}>
                <span className="km-nav-item"><span>Privacy Policy</span></span>
              </Link>
              <Link to="/ClientTerms" onClick={() => setOpen(false)} style={{ textDecoration: "none" }}>
                <span className="km-nav-item"><span>Terms of Service</span></span>
              </Link>
            </div>
          </div>
        </div>
      )}

      <div className="km-mnav-dock">
        <div className="km-mnav-wrap">
          <nav className="km-mnav" aria-label="Client portal navigation">
            {left.map(tab)}
            <span className="km-mnav-gap" aria-hidden="true" />
            {right.map(tab)}
            <button
              type="button"
              className={`km-mnav-tab kc-dock-more ${open ? "active" : ""}`}
              onClick={() => setOpen((current) => !current)}
              aria-expanded={open}
              aria-label="More"
              title="More"
            >
              {open ? <X /> : <Menu />}
              <span className="kc-dock-label">More</span>
            </button>

            <Link to="/ClientCarRequest" className="kc-dock-fab" aria-label="Request a car" title="Request a car">
              <Plus />
            </Link>
          </nav>
        </div>
      </div>
    </>
  );
}
