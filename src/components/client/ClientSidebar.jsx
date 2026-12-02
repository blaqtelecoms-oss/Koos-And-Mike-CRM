import { Link, useLocation } from "react-router-dom";
import { ShieldCheck, FileText, MessageCircle, ArrowUpRight } from "lucide-react";
import { PUBLIC_ASSETS } from "@/lib/supabaseUrl";
import { CLIENT_NAV, CLIENT_NAV_GROUPS, isClientNavActive } from "@/components/client/clientNav";
import ThemeToggle from "@/components/ThemeToggle";

const WHATSAPP = "https://wa.me/27695498731";

// Legal pages live in the sidebar's "More" group only — the phone sheet lists
// them in its own Information group.
const LEGAL_NAV = [
  { label: "Privacy Policy", path: "/ClientPrivacy", icon: ShieldCheck },
  { label: "Terms of Service", path: "/ClientTerms", icon: FileText },
];

// Human label for the current route, used by the slim top bar.
export function clientSectionLabel(pathname) {
  const item = [...CLIENT_NAV, ...LEGAL_NAV].find((entry) => entry.path && isClientNavActive(entry.path, pathname));
  if (!item) return "Client portal";
  if (item.path === "/ClientInventory" && pathname !== "/ClientInventory") return "Vehicle details";
  return item.label;
}

export default function ClientSidebar() {
  const { pathname } = useLocation();

  return (
    <aside className="kc-side" aria-label="Client portal">
      <Link to="/ClientPortal" className="kc-side-brand">
        <span className="kc-side-logo">
          <img src={`${PUBLIC_ASSETS}/km-logo-round.png`} alt="Koos & Mike Cars" />
        </span>
        <span className="kc-side-brand-text">
          <b>Koos &amp; Mike</b>
          <small>Client portal</small>
        </span>
      </Link>

      <nav className="kc-side-nav">
        {CLIENT_NAV_GROUPS.map((group) => {
          const items = CLIENT_NAV.filter((item) => item.group === group);
          if (group === "More") items.push(...LEGAL_NAV);

          return (
            <div key={group} className="kc-side-group">
              <div className="kc-side-label">{group}</div>
              {items.map((item) => {
                const Icon = item.icon;
                const active = item.path ? isClientNavActive(item.path, pathname) : false;
                const content = (
                  <>
                    <Icon />
                    <span>{item.label}</span>
                    {item.external && <ArrowUpRight className="kc-side-ext" />}
                  </>
                );

                return item.external ? (
                  <a
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    className="kc-side-link"
                  >
                    {content}
                  </a>
                ) : (
                  <Link
                    key={item.label}
                    to={item.path}
                    aria-current={active ? "page" : undefined}
                    className={`kc-side-link ${active ? "active" : ""}`}
                  >
                    {content}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="kc-side-foot">
        <a className="kc-side-cta" href={WHATSAPP} target="_blank" rel="noreferrer">
          <span className="kc-side-cta-icon"><MessageCircle /></span>
          <span>
            <b>Talk to the floor</b>
            <small>We reply on WhatsApp</small>
          </span>
        </a>

        <div className="kc-side-meta">
          <span>© 2026 K&amp;M Cars</span>
          <ThemeToggle />
        </div>
      </div>
    </aside>
  );
}
