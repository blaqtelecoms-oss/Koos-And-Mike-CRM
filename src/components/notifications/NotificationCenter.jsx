import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { AlarmClock, Bell, Users, X } from "lucide-react";
import moment from "moment";
import { api } from "@/api/supabaseClient";
import { createPageUrl } from "@/utils";

// Nudge every 1h 20m while a lead who did not answer is still fresh (36h).
const REMIND_EVERY = 80 * 60 * 1000;
const REMIND_WINDOW = 36 * 60 * 60 * 1000;
const NEW_LEAD_WINDOW = 48 * 60 * 60 * 1000;
const SEEN_KEY = "km-notifications-seen";
const ackKey = (leadId) => `km-call-reminder-ack:${leadId}`;

// Bell in the top bar: new leads as they arrive, plus call reminders for
// leads who did not answer their phone.
export default function NotificationCenter() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [seenAt, setSeenAt] = useState(() => Number(localStorage.getItem(SEEN_KEY)) || 0);

  // Keeps the reminder cycle and the "3h ago" labels honest while the app stays open
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const { data: leads = [] } = useQuery({
    queryKey: ["notifications", "leads"],
    queryFn: () => api.entities.Lead.list("-created_date", 200),
    refetchInterval: 60000,
  });

  const { data: followUps = [] } = useQuery({
    queryKey: ["notifications", "follow-ups"],
    queryFn: () => api.entities.LeadFollowUp.list("-created_date", 300),
    refetchInterval: 60000,
  });

  const newLeads = useMemo(
    () => leads.filter((lead) => lead.created_date && now - new Date(lead.created_date).getTime() < NEW_LEAD_WINDOW),
    [leads, now],
  );
  const unread = newLeads.filter((lead) => new Date(lead.created_date).getTime() > seenAt).length;

  const reminders = useMemo(() => {
    // Only the newest follow-up per lead decides whether they still owe us a call
    const latest = new Map();
    for (const item of followUps) {
      const at = new Date(item.created_date || item.update_date).getTime();
      const current = latest.get(item.lead_id);
      if (!current || at > current.at) latest.set(item.lead_id, { ...item, at });
    }
    const due = [];
    for (const [leadId, item] of latest) {
      if (item.lead_response !== "No Answer") continue;
      const age = now - item.at;
      if (age < 0 || age > REMIND_WINDOW) continue;
      const acked = Number(localStorage.getItem(ackKey(leadId))) || 0;
      if (acked && now - acked < REMIND_EVERY) continue;
      const lead = leads.find((row) => row.id === leadId);
      due.push({ id: leadId, name: item.lead_name || lead?.lead_name || "Lead", phone: lead?.phone, at: item.at, age });
    }
    return due.sort((a, b) => a.at - b.at);
  }, [followUps, leads, now]);

  const badge = unread + reminders.length;

  const toggle = () => {
    if (!open) {
      const stamp = Date.now();
      localStorage.setItem(SEEN_KEY, String(stamp));
      setSeenAt(stamp);
    }
    setOpen((current) => !current);
  };

  const snooze = (leadId) => {
    localStorage.setItem(ackKey(leadId), String(Date.now()));
    setNow(Date.now());
  };

  return (
    <div className="km-notif">
      <button
        type="button"
        className="km-pill km-topbar-bell"
        onClick={toggle}
        aria-label={badge ? `Notifications, ${badge} new` : "Notifications"}
      >
        <Bell style={{ width: 17, height: 17, strokeWidth: 1.7 }} />
        {badge > 0 && <span className="km-notif-badge">{badge > 9 ? "9+" : badge}</span>}
      </button>

      {open && (
        <>
          <div className="km-notif-scrim" onClick={() => setOpen(false)} />
          <div className="km-notif-panel" aria-label="Notifications">
            <div className="km-notif-head">
              <b>Notifications</b>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close notifications">
                <X style={{ width: 15, height: 15 }} />
              </button>
            </div>

            <div className="km-notif-scroll">
              <div className="km-notif-label">Call reminders <span>every 1h 20m</span></div>
              {reminders.length === 0 ? (
                <div className="km-notif-empty">No one is waiting on a call back.</div>
              ) : reminders.map((item) => (
                <div className="km-notif-item" key={item.id}>
                  <span className="km-notif-ico"><AlarmClock style={{ width: 15, height: 15 }} /></span>
                  <div className="km-notif-body">
                    <b>{item.name}</b>
                    <span>No answer {moment(item.at).fromNow()} — call again</span>
                  </div>
                  {item.phone && (
                    <a className="km-notif-action" href={`tel:${item.phone}`} onClick={() => snooze(item.id)}>Call</a>
                  )}
                  <button type="button" className="km-notif-snooze" onClick={() => snooze(item.id)}>Snooze</button>
                </div>
              ))}

              <div className="km-notif-label">New leads <span>last 48 hours</span></div>
              {newLeads.length === 0 ? (
                <div className="km-notif-empty">No new leads in the last 48 hours.</div>
              ) : newLeads.slice(0, 10).map((lead) => (
                <button
                  type="button"
                  className="km-notif-item"
                  key={lead.id}
                  onClick={() => { setOpen(false); navigate(createPageUrl("Leads")); }}
                >
                  <span className="km-notif-ico"><Users style={{ width: 15, height: 15 }} /></span>
                  <div className="km-notif-body">
                    <b>{lead.lead_name || lead.phone}</b>
                    <span>{lead.car_interested || "New enquiry"} · {moment(lead.created_date).fromNow()}</span>
                  </div>
                  {new Date(lead.created_date).getTime() > seenAt && <i className="km-notif-new" />}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
