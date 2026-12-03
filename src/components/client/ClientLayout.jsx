import "./client.css";
import { PUBLIC_ASSETS } from "@/lib/supabaseUrl";
import { ChevronRight, MessageCircle } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import ClientSidebar, { clientSectionLabel } from "@/components/client/ClientSidebar";
import ClientMobileNav from "@/components/client/ClientMobileNav";
import ThemeToggle from "@/components/ThemeToggle";

const WHATSAPP = "https://wa.me/27640815974";

export default function ClientLayout({ children }) {
  const { pathname } = useLocation();
  const section = clientSectionLabel(pathname);

  return (
    <div className="km-client km-app">
      <ClientSidebar />

      <main className="km-content" data-page-content>
        <div className="km-topbar">
          {/* Phones keep the compact brand bar; desktop shows the section trail */}
          <Link to="/ClientPortal" className="km-topbar-brand" style={{ textDecoration: "none" }}>
            <span className="km-topbar-logo">
              <img src={`${PUBLIC_ASSETS}/km-logo-round.png`} alt="Koos & Mike Cars" />
            </span>
            <div>
              <b>Koos &amp; Mike</b>
              <small>Client Portal</small>
            </div>
          </Link>

          <div className="km-topbar-actions">
            <div className="km-pill km-pill-search kc-section-pill">
              <span>Client portal</span>
              <ChevronRight />
              <b>{section}</b>
            </div>
            <a
              className="km-pill"
              href={WHATSAPP}
              target="_blank"
              rel="noreferrer"
              aria-label="Chat to us on WhatsApp"
              style={{ textDecoration: "none" }}
            >
              <MessageCircle style={{ width: 17, height: 17, strokeWidth: 1.7 }} />
              <span className="km-pill-name">WhatsApp</span>
            </a>
            <ThemeToggle />
          </div>
        </div>

        {children}
      </main>

      <ClientMobileNav />
    </div>
  );
}
