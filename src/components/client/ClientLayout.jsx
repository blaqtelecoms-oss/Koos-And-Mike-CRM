import "./client.css";
import { PUBLIC_ASSETS } from "@/lib/supabaseUrl";
import { ChevronRight, MessageCircle } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import ClientSidebar, { clientSectionLabel } from "@/components/client/ClientSidebar";
import ClientMobileNav from "@/components/client/ClientMobileNav";
import ThemeToggle from "@/components/ThemeToggle";

const WHATSAPP = "https://wa.me/27695498731";

export default function ClientLayout({ children }) {
  const { pathname } = useLocation();
  const section = clientSectionLabel(pathname);

  return (
    <div className="km-client kc-shell">
      <ClientSidebar />

      <div className="kc-stage">
        <header className="kc-top">
          <div className="kc-top-inner">
            {/* Phones keep the compact brand bar; desktop shows the section trail */}
            <Link to="/ClientPortal" className="kc-brand kc-brand-mobile">
              <span className="kc-brand-logo">
                <img src={`${PUBLIC_ASSETS}/km-logo-round.png`} alt="Koos & Mike Cars" />
              </span>
              <span>
                <b>Koos &amp; Mike Cars</b>
                <small>Client Portal</small>
              </span>
            </Link>

            <div className="kc-crumb">
              <span>Client portal</span>
              <ChevronRight />
              <b>{section}</b>
            </div>

            <div className="kc-actions">
              <a
                className="kc-wa"
                href={WHATSAPP}
                target="_blank"
                rel="noreferrer"
                aria-label="Chat to us on WhatsApp"
              >
                <MessageCircle />
                <span>WhatsApp</span>
              </a>
              <ThemeToggle />
            </div>
          </div>
        </header>

        <main className="kc-main" data-page-content>{children}</main>

        <footer className="kc-foot">
          <div className="kc-foot-links">
            <Link to="/ClientPrivacy">Privacy Policy</Link>
            <Link to="/ClientTerms">Terms of Service</Link>
          </div>
          © 2026 Koos &amp; Mike Cars · Quality vehicles, trusted service.
        </footer>
      </div>

      <ClientMobileNav />
    </div>
  );
}
