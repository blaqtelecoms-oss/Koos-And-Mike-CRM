import { Link, useLocation } from "react-router-dom";
import { ShieldCheck, FileText, MessageCircle, ArrowUpRight } from "lucide-react";
import { PUBLIC_ASSETS } from "@/lib/supabaseUrl";
import { CLIENT_NAV, CLIENT_NAV_GROUPS, isClientNavActive } from "@/components/client/clientNav";

const WHATSAPP = "https://wa.me/27695498731";

// Legal pages live in the sidebar's "More" group only — the phone sheet lists
// them in its own Information group.
const LEGAL_NAV = [
  { label: "Privacy Policy", path: "/ClientPrivacy", icon: ShieldCheck },
  { label: "Terms of Service", path: "/ClientTerms", icon: FileText },
];

// Human label for the current route, used by the top bar.
export function clientSectionLabel(pathname) {
  const item = [...CLIENT_NAV, ...LEGAL_NAV].find((entry) => entry.path && isClientNavActive(entry.path, pathname));
  if (!item) return "Client portal";
  if (item.path === "/ClientInventory" && pathname !== "/ClientInventory") return "Vehicle details";
  return item.label;
}

export default function ClientSidebar() {
  const { pathname } = useLocation();

  return (
    <aside className="km-sidebar" aria-label="Client portal">
      {/* Brand — identical treatment to the admin sidebar */}
      <Link
        to="/ClientPortal"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          fontWeight: 700,
          fontSize: 15,
          letterSpacing: "-0.2px",
          color: "var(--sidebar-ink)",
          textDecoration: "none",
        }}
      >
        <img
          src={`${PUBLIC_ASSETS}/km-logo-round.png`}
          alt="Koos & Mike Cars"
          style={{ width: 40, height: 40, objectFit: "contain", filter: "drop-shadow(0 4px 10px rgba(0,0,0,.45))" }}
        />
        <div>
          <div>Koos &amp; Mike Cars</div>
          <small style={{ display: "block", fontWeight: 400, fontSize: "10.5px", color: "var(--sidebar-mut)", letterSpacing: ".3px" }}>
            CLIENT PORTAL
          </small>
        </div>
      </Link>

      <nav className="km-nav-scroll">
        {CLIENT_NAV_GROUPS.map((group) => {
          const items = CLIENT_NAV.filter((item) => item.group === group);
          if (group === "More") items.push(...LEGAL_NAV);

          return (
            <div key={group}>
              <div className="km-nav-group-label">{group}</div>
              {items.map((item) => {
                const Icon = item.icon;
                const active = item.path ? isClientNavActive(item.path, pathname) : false;

                const content = (
                  <>
                    <Icon style={{ width: 18, height: 18, strokeWidth: 1.6 }} />
                    <span>{item.label}</span>
                    {item.external && (
                      <ArrowUpRight style={{ width: 13, height: 13, marginLeft: "auto", opacity: .5 }} />
                    )}
                  </>
                );

                return item.external ? (
                  <a
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    className="km-nav-item"
                  >
                    {content}
                  </a>
                ) : (
                  <Link
                    key={item.label}
                    to={item.path}
                    aria-current={active ? "page" : undefined}
                    className={`km-nav-item ${active ? "active" : ""}`}
                  >
                    {content}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Footer card — same glass card the admin sidebar uses for its user */}
      <div style={{ marginTop: "auto" }}>
        <a
          className="km-user-card"
          href={WHATSAPP}
          target="_blank"
          rel="noreferrer"
          style={{ textDecoration: "none" }}
        >
          <span className="kc-side-icon"><MessageCircle /></span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <b>Talk to the floor</b>
            <small>We reply on WhatsApp</small>
          </div>
          <ArrowUpRight style={{ width: 14, height: 14, flexShrink: 0, color: "var(--sidebar-mut)" }} />
        </a>
      </div>
    </aside>
  );
}
