import "./client.css";
import { useLayoutEffect } from "react";
import { PUBLIC_ASSETS } from "@/lib/supabaseUrl";
import { Bell, HelpCircle } from "lucide-react";
import { Link } from "react-router-dom";
import ClientTopNav from "@/components/client/ClientTopNav";
import ClientMobileNav from "@/components/client/ClientMobileNav";

const WHATSAPP = "https://wa.me/27640815974";
const HELP_LINK = `${WHATSAPP}?text=${encodeURIComponent("Hi Koos & Mike, I need some help with a vehicle.")}`;

export default function ClientLayout({ children }) {
  // The client portal is dark only — lock the theme while it is mounted.
  useLayoutEffect(() => {
    const root = document.documentElement;
    const previous = root.getAttribute("data-theme");
    root.setAttribute("data-theme", "dark");
    return () => {
      if (previous) root.setAttribute("data-theme", previous);
      else root.removeAttribute("data-theme");
    };
  }, []);

  return (
    <div className="km-client km-app">
      <main className="km-content" data-page-content>
        <div className="km-topbar kc-apphead">
          {/* Brand + app actions, styled as the portal's warm espresso app bar */}
          <Link to="/ClientPortal" className="km-topbar-brand" style={{ textDecoration: "none" }}>
            <span className="km-topbar-logo">
              <img src={`${PUBLIC_ASSETS}/km-logo-round.png`} alt="Koos & Mike Cars" />
            </span>
            <div>
              <b>Koos &amp; Mike</b>
              <small>Cars</small>
            </div>
          </Link>

          <div className="km-topbar-actions kc-head-actions">
            <a
              className="kc-head-btn"
              href={WHATSAPP}
              target="_blank"
              rel="noreferrer"
              aria-label="Chat to us on WhatsApp"
              title="Chat on WhatsApp"
            >
              <Bell />
              <i className="kc-head-dot" aria-hidden="true" />
            </a>
            <a
              className="kc-head-btn"
              href={HELP_LINK}
              target="_blank"
              rel="noreferrer"
              aria-label="Get help"
              title="Help"
            >
              <HelpCircle />
            </a>
          </div>

          <ClientTopNav />
        </div>

        {children}
      </main>

      <ClientMobileNav />
    </div>
  );
}
