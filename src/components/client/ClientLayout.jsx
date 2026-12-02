import "./client.css";
import { PUBLIC_ASSETS } from "@/lib/supabaseUrl";
import { MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import ClientNav from "@/components/client/ClientNav";
import ClientMobileNav from "@/components/client/ClientMobileNav";
import ThemeToggle from "@/components/ThemeToggle";

const WHATSAPP = "https://wa.me/27695498731";

export default function ClientLayout({ children }) {
  return (
    <div className="km-client">
      <header className="kc-top">
        <div className="kc-top-inner">
          <Link to="/ClientPortal" className="kc-brand">
            <span className="kc-brand-logo">
              <img src={`${PUBLIC_ASSETS}/km-logo-round.png`} alt="Koos & Mike Cars" />
            </span>
            <span>
              <b>Koos &amp; Mike Cars</b>
              <small>Client Portal</small>
            </span>
          </Link>

          <ClientNav />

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

      <ClientMobileNav />
    </div>
  );
}
