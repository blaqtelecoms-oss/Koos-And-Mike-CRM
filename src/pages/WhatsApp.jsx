import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/supabaseClient";
import GlassCard from "@/components/premium/GlassCard";
import EmptyState from "@/components/premium/EmptyState";
import Avatar from "@/components/premium/Avatar";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertTriangle, ChevronLeft, Inbox, MessageCircle, MoreVertical, Phone, Search, Send, SquarePen, Video, Users } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import ChatComposer from "@/components/whatsapp/ChatComposer";
import MessageMedia from "@/components/whatsapp/MessageMedia";
import moment from "moment";

const BATCH = 25;
const digits = (value) => (value || "").replace(/\D/g, "");
const QUICK_REPLIES = ["Thanks for your enquiry!", "Are you still interested?", "When can we call you?"];
const MEDIA_LABELS = { image: "Photo", video: "Video", audio: "Voice note", document: "Document" };
const FILTERS = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "favourites", label: "Favourites" },
  { id: "groups", label: "Groups" },
];
const TICKS = { pending: "◷", sent: "✓", delivered: "✓✓", read: "✓✓", failed: "!" };

// One-line summary of a message for the conversation list.
const previewOf = (item) => {
  if (!item) return "";
  const text = item.body || (item.media_type === "document" ? item.media_name || "Document" : MEDIA_LABELS[item.media_type] || "");
  return item.direction === "out" ? `You: ${text}` : text;
};

export default function WhatsApp() {
  const qc = useQueryClient();
  const [tab, setTab] = useState("inbox");
  const [audience, setAudience] = useState("new");
  const [message, setMessage] = useState(
    "Hi there, this is Koos & Mike Cars. We received your enquiry — are you still looking for a vehicle? Reply here and a consultant will assist you.",
  );
  const [sending, setSending] = useState(false);
  const [progress, setProgress] = useState(null);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  const [activePhone, setActivePhone] = useState("");
  const [threadOpen, setThreadOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [chatSearch, setChatSearch] = useState("");
  const [chatSearchOpen, setChatSearchOpen] = useState(false);
  const [reply, setReply] = useState("");
  const [replying, setReplying] = useState(false);
  const messagesRef = useRef(null);
  const threadRef = useRef(null);
  const inputRef = useRef(null);
  const focusPending = useRef(false);

  const { data: leads = [] } = useQuery({
    queryKey: ["leads", "whatsapp"],
    queryFn: () => api.entities.Lead.listAll("-created_date"),
  });

  const { data: messages = [] } = useQuery({
    queryKey: ["whatsapp-messages"],
    queryFn: () => api.entities.WhatsAppMessage.list("-created_at", 500),
    // Realtime pushes new messages instantly; the poll keeps the inbox fresh
    // if the socket drops (mobile browsers do this aggressively).
    refetchInterval: 15000,
  });

  useEffect(() => {
    const unsubscribe = api.entities.WhatsAppMessage.subscribe(() => qc.invalidateQueries(["whatsapp-messages"]));
    return unsubscribe;
  }, [qc]);

  const recipients = useMemo(
    () => leads.filter((lead) => digits(lead.phone) && (audience === "all" || lead.status === "New")),
    [leads, audience],
  );

  const conversations = useMemo(() => {
    const groups = new Map();
    for (const item of messages) {
      if (!groups.has(item.phone)) groups.set(item.phone, []);
      groups.get(item.phone).push(item);
    }
    return [...groups.entries()]
      .map(([phone, items]) => {
        const thread = [...items].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
        const lead = leads.find((l) => digits(l.phone).slice(-9) === phone.slice(-9));
        // Messages the lead sent after our last reply are still waiting on us.
        let unread = 0;
        for (let i = thread.length - 1; i >= 0 && thread[i].direction !== "out"; i -= 1) unread += 1;
        return { phone, thread, lead, last: thread[thread.length - 1], unread };
      })
      .sort((a, b) => new Date(b.last.created_at) - new Date(a.last.created_at));
  }, [messages, leads]);

  const visibleConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = conversations;
    if (filter === "unread") list = list.filter((c) => c.unread > 0);
    if (filter === "favourites" || filter === "groups") list = [];
    if (!q) return list;
    return list.filter((c) =>
      (c.lead?.lead_name || "").toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      (c.last.body || "").toLowerCase().includes(q)
    );
  }, [conversations, search, filter]);

  const listNote = filter === "favourites"
    ? "No favourites yet — starred chats appear here."
    : filter === "groups"
      ? "No groups yet — this inbox holds one-to-one chats."
      : filter === "unread"
        ? "No unread conversations — every lead has a reply."
        : search
          ? `No conversations match “${search}”.`
          : "No conversations yet.";

  const active = conversations.find((c) => c.phone === activePhone) || conversations[0] || null;
  const threadLength = active?.thread?.length || 0;

  const threadItems = useMemo(() => {
    const q = chatSearch.trim().toLowerCase();
    if (!active?.thread || !q) return active?.thread || [];
    return active.thread.filter((item) => (item.body || "").toLowerCase().includes(q));
  }, [active, chatSearch]);

  useEffect(() => {
    if (messagesRef.current) messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
  }, [active?.phone, threadLength, threadOpen]);

  // Keep the chat sized to the visible area so the composer stays above the mobile keyboard
  useEffect(() => {
    const thread = threadRef.current;
    const vv = window.visualViewport;
    if (!threadOpen || !thread || !vv) return;
    const apply = () => {
      if (window.innerWidth > 900) {
        thread.style.height = "";
        thread.style.top = "";
        return;
      }
      thread.style.height = `${vv.height}px`;
      thread.style.top = `${vv.offsetTop}px`;
      const box = messagesRef.current;
      if (box) box.scrollTop = box.scrollHeight;
    };
    apply();
    vv.addEventListener("resize", apply);
    vv.addEventListener("scroll", apply);
    return () => {
      vv.removeEventListener("resize", apply);
      vv.removeEventListener("scroll", apply);
      thread.style.height = "";
      thread.style.top = "";
    };
  }, [threadOpen, active?.phone]);

  // Focus the message box as the chat opens, like WhatsApp
  useEffect(() => {
    if (!threadOpen || !focusPending.current) return;
    focusPending.current = false;
    inputRef.current?.focus();
  }, [threadOpen, active?.phone]);

  const sendBroadcast = async () => {
    const text = message.trim();
    if (!text || !recipients.length) return;
    setError("");
    setSummary(null);
    setSending(true);
    setProgress({ done: 0, total: recipients.length });
    const totals = { sent: 0, failed: 0, errors: [] };
    try {
      for (let i = 0; i < recipients.length; i += BATCH) {
        const ids = recipients.slice(i, i + BATCH).map((lead) => lead.id);
        const { data } = await api.functions.invoke("whatsappSend", { lead_ids: ids, text });
        totals.sent += data.sent || 0;
        totals.failed += data.failed || 0;
        for (const result of data.results || []) {
          if (!result.ok && totals.errors.length < 5) totals.errors.push(`${result.phone}: ${result.error}`);
        }
        setProgress({ done: Math.min(i + BATCH, recipients.length), total: recipients.length });
      }
      setSummary(totals);
      qc.invalidateQueries(["whatsapp-messages"]);
    } catch (err) {
      setError(err.message || "Could not send WhatsApp messages");
    } finally {
      setSending(false);
    }
  };

  const sendReply = async () => {
    const text = reply.trim();
    if (!text || !active) return;
    setError("");
    const phone = active.phone;
    const leadId = active.lead?.id ?? null;
    // Show the bubble the instant Send is tapped, then swap it for the saved message
    const tempId = `pending-${Date.now()}`;
    const draft = { id: tempId, phone, direction: "out", body: text, status: "pending", created_at: new Date().toISOString() };
    setReply("");
    qc.setQueryData(["whatsapp-messages"], (prev = []) => [draft, ...(prev || [])]);
    setReplying(true);
    try {
      await api.functions.invoke("whatsappSend", { to: phone, lead_id: leadId, text });
      // Keep the bubble up until the saved message is back, so it never blinks out
      await qc.invalidateQueries(["whatsapp-messages"]);
      qc.setQueryData(["whatsapp-messages"], (prev = []) => (prev || []).filter((item) => item.id !== tempId));
    } catch (err) {
      qc.setQueryData(["whatsapp-messages"], (prev = []) => (prev || []).filter((item) => item.id !== tempId));
      setReply(text);
      setError(err.message || "Could not send the reply");
    } finally {
      setReplying(false);
    }
  };

  // Photos, voice notes, videos and documents: upload, then send as a media message.
  const sendMedia = async ({ file, kind }) => {
    if (!file || !active) return;
    setError("");
    setReplying(true);
    try {
      const { file_url } = await api.integrations.Core.UploadFile({ file, bucket: "whatsapp-media" });
      await api.functions.invoke("whatsappSend", {
        to: active.phone,
        lead_id: active.lead?.id ?? null,
        text: reply.trim() || null,
        media_url: file_url,
        media_type: kind,
        media_mime: file.type,
        media_name: file.name,
      });
      setReply("");
      qc.invalidateQueries(["whatsapp-messages"]);
    } catch (err) {
      setError(err.message || "Could not send the file");
    } finally {
      setReplying(false);
    }
  };

  // The chat takes over the whole page, so the page heading and tabs step aside
  const fullChat = tab === "inbox" && conversations.length > 0;

  return (
    <div className={`wa-page ${fullChat ? "wa-page-inbox" : ""}`}>
      {!fullChat && (
        <>
          <div className="km-hero">
            <div>
              <h1 className="km-h1">WhatsApp</h1>
              <div className="km-sub">Message leads on the number they gave us and answer their replies</div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
            <span className={`km-chip ${tab === "broadcast" ? "active" : ""}`} onClick={() => { setTab("broadcast"); setThreadOpen(false); }}>
              <Users style={{ width: 14, height: 14 }} /> Send to leads
            </span>
            <span className={`km-chip ${tab === "inbox" ? "active" : ""}`} onClick={() => { setTab("inbox"); setThreadOpen(false); }}>
              <Inbox style={{ width: 14, height: 14 }} /> Conversations
            </span>
          </div>
        </>
      )}

      {error && (
        <div style={{ display: "flex", gap: 8, alignItems: "flex-start", padding: "10px 14px", marginBottom: 14, borderRadius: 12, background: "#dc26261a", border: "1px solid #dc262655", color: "var(--ink)", fontSize: 12.5 }}>
          <AlertTriangle style={{ width: 15, height: 15, marginTop: 1, color: "#dc2626", flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      {tab === "broadcast" ? (
        <GlassCard>
          <div style={{ display: "grid", gap: 12 }}>
            <div>
              <div style={{ fontSize: 12, color: "var(--mut)", marginBottom: 6 }}>Send to</div>
              <Select value={audience} onValueChange={setAudience}>
                <SelectTrigger style={{ width: "100%", maxWidth: 260, background: "var(--glass)", border: "1px solid var(--glass-border)", borderRadius: 30, height: 40 }}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="new">New leads only</SelectItem>
                  <SelectItem value="all">All leads with a phone number</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <div style={{ fontSize: 12, color: "var(--mut)", marginBottom: 6 }}>Message</div>
              <Textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={5}
                style={{ background: "var(--glass)", border: "1px solid var(--glass-border)", borderRadius: 12, color: "var(--ink)" }}
              />
            </div>

            <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              <button className="km-btn-primary" onClick={sendBroadcast} disabled={sending || !recipients.length || !message.trim()}>
                <Send style={{ width: 16, height: 16 }} /> {sending ? "Sending…" : `Send to ${recipients.length} lead${recipients.length === 1 ? "" : "s"}`}
              </button>
              <span style={{ fontSize: 11.5, color: "var(--mut)" }}>
                Leads who have not messaged us in the last 24 hours receive your approved message template.
              </span>
            </div>

            {progress && sending && (
              <div style={{ fontSize: 12, color: "var(--mut)" }}>Sending {progress.done} of {progress.total}…</div>
            )}

            {summary && (
              <div style={{ display: "grid", gap: 4, fontSize: 12.5 }}>
                <div style={{ color: "var(--ink)" }}>Sent {summary.sent} · Failed {summary.failed}</div>
                {summary.errors.map((line) => (
                  <div key={line} style={{ color: "#dc2626" }}>{line}</div>
                ))}
              </div>
            )}
          </div>
        </GlassCard>
      ) : conversations.length === 0 ? (
        <EmptyState icon={<MessageCircle style={{ width: 20, height: 20 }} />} message="No WhatsApp conversations yet. Messages you send and replies from leads appear here." />
      ) : (
        <div className="wa-inbox">
          <div className="wa-list">
            <div className="wa-list-head">
              <div className="wa-list-title">Chats <span>{conversations.length}</span></div>
              <div className="wa-list-actions">
                <button type="button" className="wa-icon-btn" title="New message" aria-label="New message" onClick={() => { setTab("broadcast"); setThreadOpen(false); }}>
                  <SquarePen style={{ width: 17, height: 17 }} />
                </button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button type="button" className="wa-icon-btn" title="More" aria-label="More options">
                      <MoreVertical style={{ width: 17, height: 17 }} />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52">
                    <DropdownMenuItem onClick={() => { setTab("broadcast"); setThreadOpen(false); }}>
                      <Users style={{ width: 14, height: 14 }} /> Send to leads
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => qc.invalidateQueries(["whatsapp-messages"])}>
                      Refresh inbox
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
            <div className="wa-search">
              <Search style={{ width: 14, height: 14 }} />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search conversations" />
            </div>
            <div className="wa-filters">
              {FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`wa-filter ${filter === item.id ? "active" : ""}`}
                  onClick={() => setFilter(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="wa-list-scroll">
              {visibleConversations.length === 0 ? (
                <div className="wa-empty">{listNote}</div>
              ) : visibleConversations.map((conversation) => (
                <button
                  key={conversation.phone}
                  type="button"
                  className={`wa-row ${active?.phone === conversation.phone ? "active" : ""}`}
                  onClick={() => { focusPending.current = true; setActivePhone(conversation.phone); setThreadOpen(true); }}
                >
                  <Avatar name={conversation.lead?.lead_name || conversation.phone} size={44} />
                  <div className="wa-row-body">
                    <div className="wa-row-top">
                      <span className="wa-row-name">{conversation.lead?.lead_name || `+${conversation.phone}`}</span>
                      <span className="wa-row-time">
                        {moment(conversation.last.created_at).calendar(null, { sameDay: "HH:mm", lastDay: "[Yesterday]", lastWeek: "dddd", sameElse: "DD/MM/YYYY" })}
                      </span>
                    </div>
                    <div className="wa-row-bottom">
                      <span className="wa-row-msg">{previewOf(conversation.last)}</span>
                      {conversation.unread > 0 && <span className="wa-row-badge">{conversation.unread}</span>}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {active && (
            <div ref={threadRef} className={`wa-thread ${threadOpen ? "wa-open" : ""}`}>
              <div className="wa-thread-head">
                <button type="button" className="wa-back" onClick={() => setThreadOpen(false)} aria-label="Back to conversations">
                  <ChevronLeft style={{ width: 22, height: 22 }} />
                </button>
                <Avatar name={active.lead?.lead_name || active.phone} size={36} />
                <div className="wa-thread-id">
                  <b>{active.lead?.lead_name || `+${active.phone}`}</b>
                  <span>+{active.phone}</span>
                </div>
                <div className="wa-thread-actions">
                  <a className="wa-icon-btn" href={`https://wa.me/${active.phone}`} target="_blank" rel="noreferrer" title="Open in WhatsApp" aria-label="Open in WhatsApp">
                    <Video style={{ width: 17, height: 17 }} />
                  </a>
                  <a className="wa-icon-btn" href={`tel:+${active.phone}`} title="Call lead" aria-label="Call lead">
                    <Phone style={{ width: 17, height: 17 }} />
                  </a>
                  <button type="button" className={`wa-icon-btn ${chatSearchOpen ? "active" : ""}`} title="Search in conversation" aria-label="Search in conversation" onClick={() => { setChatSearchOpen((open) => !open); setChatSearch(""); }}>
                    <Search style={{ width: 17, height: 17 }} />
                  </button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button type="button" className="wa-icon-btn" title="More" aria-label="More options">
                        <MoreVertical style={{ width: 17, height: 17 }} />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-52">
                      <DropdownMenuItem onClick={() => { setTab("broadcast"); setThreadOpen(false); }}>
                        <Users style={{ width: 14, height: 14 }} /> Send to leads
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <a href={`https://wa.me/${active.phone}`} target="_blank" rel="noreferrer">Open in WhatsApp</a>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              {chatSearchOpen && (
                <div className="wa-chat-search">
                  <Search style={{ width: 14, height: 14 }} />
                  <input autoFocus value={chatSearch} onChange={(e) => setChatSearch(e.target.value)} placeholder="Search in conversation" />
                  <button type="button" onClick={() => { setChatSearchOpen(false); setChatSearch(""); }} aria-label="Close search">×</button>
                </div>
              )}

              <div className="wa-messages" ref={messagesRef}>
                {threadItems.length === 0 && chatSearch && (
                  <div className="wa-empty">No messages match “{chatSearch}”.</div>
                )}
                {threadItems.map((item, index) => {
                  const day = moment(item.created_at).format("DD MMM YYYY");
                  const prevDay = index > 0 ? moment(threadItems[index - 1].created_at).format("DD MMM YYYY") : null;
                  return (
                    <Fragment key={item.id}>
                      {day !== prevDay && (
                        <div className="wa-day">
                          {moment(item.created_at).calendar(null, { sameDay: "[Today]", lastDay: "[Yesterday]", lastWeek: "dddd", sameElse: "DD MMM YYYY" })}
                        </div>
                      )}
                      <div className={`wa-bubble ${item.direction === "out" ? "out" : "in"}`}>
                        <MessageMedia item={item} />
                        {item.body && <div className="wa-text">{item.body}</div>}
                        <span className="wa-time">
                          {moment(item.created_at).format("HH:mm")}
                          {item.direction === "out" && TICKS[item.status] && (
                            <span className={`wa-tick ${item.status}`}>{TICKS[item.status]}</span>
                          )}
                        </span>
                        {item.status === "failed" && item.error && (
                          <span className="wa-fail">{item.error}</span>
                        )}
                      </div>
                    </Fragment>
                  );
                })}
              </div>

              <div className="wa-quick">
                {QUICK_REPLIES.map((text) => (
                  <button key={text} type="button" className="wa-quick-chip" onClick={() => { setReply(text); inputRef.current?.focus(); }}>{text}</button>
                ))}
              </div>
              <ChatComposer
                value={reply}
                onChange={setReply}
                onSendText={sendReply}
                onSendMedia={sendMedia}
                busy={replying}
                inputRef={inputRef}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
