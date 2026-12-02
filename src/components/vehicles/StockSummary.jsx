import GlassCard from "@/components/premium/GlassCard";
import { formatRand } from "@/lib/vehicleStock";

const Tile = ({ label, value, hint, accent }) => (
  <div style={{ padding: "10px 12px", borderRadius: 12, background: "var(--glass)", border: "1px solid var(--glass-border)" }}>
    <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: ".6px", color: "var(--mut)" }}>{label}</div>
    <div style={{ fontSize: 18, fontWeight: 700, color: accent ? "var(--gold)" : "var(--ink)", marginTop: 2 }}>{value}</div>
    {hint && <div style={{ fontSize: 11, color: "var(--mut)", marginTop: 2 }}>{hint}</div>}
  </div>
);

export default function StockSummary({ summary }) {
  return (
    <GlassCard style={{ marginBottom: 14 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10 }}>
        <Tile label="Current stock" value={summary.currentStock} hint={`${summary.available} available · ${summary.reserved} reserved · ${summary.inPrep} in prep`} />
        <Tile label="Available asking value" value={formatRand(summary.askingValue)} />
        <Tile label="Available cost value" value={formatRand(summary.costValue)} />
        <Tile label="Est. gross" value={formatRand(summary.estGross)} hint="Asking less cost" />
        <Tile label="60+ days" value={summary.aged60} hint="Available stock" accent={summary.aged60 > 0} />
        <Tile label="Needs attention" value={summary.attention} hint="Data checks" accent={summary.attention > 0} />
      </div>
    </GlassCard>
  );
}
