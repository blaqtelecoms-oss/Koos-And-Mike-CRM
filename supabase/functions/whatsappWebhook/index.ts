import { db } from "../_shared/supabase.ts";
import { findVehicleImage } from "../_shared/vehicleImage.ts";

// Inbound WhatsApp Cloud API webhook.
//   GET  — Meta verification handshake (WHATSAPP_VERIFY_TOKEN)
//   POST — incoming messages: logged against the lead, unknown numbers become a new lead,
//          and the chatbot sends an automatic reply.
// Optional: WHATSAPP_APP_SECRET enables X-Hub-Signature-256 verification.
const GRAPH = "https://graph.facebook.com/v21.0";

const normalizePhone = (raw: string | null | undefined) => {
  const digits = (raw ?? "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("0")) return `27${digits.slice(1)}`;
  if (digits.length <= 9) return `27${digits}`;
  return digits;
};

const AUTO_REPLIES: Array<[RegExp, string]> = [
  [/\b(price|pricing|cost|how much)\b/i, "Thanks {name}! Send us the vehicle you are looking at and a consultant will confirm the price and availability."],
  [/\b(finance|financing|installment|instalment|deposit)\b/i, "A consultant can run a quick finance check for you. What is your monthly budget?"],
  [/\b(trade|trade-in|trade in)\b/i, "We do trade-ins. Send us your car's make, model, year and mileage and a consultant will come back with a value."],
  [/\b(test drive|viewing|view|visit|come in)\b/i, "Happy to arrange a viewing or test drive. Which day suits you?"],
  [/\b(hours|open|opening|closed)\b/i, "A consultant will confirm our trading hours for you shortly."],
  [/\b(hi|hello|hey|good (morning|afternoon|day))\b/i, "Hi {name}! Thanks for messaging Koos & Mike Cars. Which vehicle are you interested in?"],
];

const autoReply = (text: string, name: string) => {
  const rule = AUTO_REPLIES.find(([pattern]) => pattern.test(text));
  const template = rule ? rule[1] : "Thanks {name}! Your message has been received — a Koos & Mike consultant will reply shortly.";
  return template.replace("{name}", name || "there");
};

const signatureValid = async (raw: string, header: string | null) => {
  const secret = Deno.env.get("WHATSAPP_APP_SECRET");
  if (!secret) return true;
  if (!header?.startsWith("sha256=")) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw));
  const hex = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
  return hex === header.slice(7);
};

async function sendReply(to: string, text: string) {
  const token = Deno.env.get("WHATSAPP_ACCESS_TOKEN");
  const phoneId = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID");
  if (!token || !phoneId) return null;
  const res = await fetch(`${GRAPH}/${phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { preview_url: false, body: text } }),
  });
  const data: any = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error("WhatsApp reply failed:", data?.error?.message || res.status);
    return null;
  }
  return (data?.messages?.[0]?.id as string) ?? null;
}

// Sends the lead's car photo with the reply as its caption.
async function sendImage(to: string, link: string, caption: string) {
  const token = Deno.env.get("WHATSAPP_ACCESS_TOKEN");
  const phoneId = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID");
  if (!token || !phoneId) return null;
  const res = await fetch(`${GRAPH}/${phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "image",
      image: { link, caption },
    }),
  });
  const data: any = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error("WhatsApp image reply failed:", data?.error?.message || res.status);
    return null;
  }
  return (data?.messages?.[0]?.id as string) ?? null;
}

// Inbound voice notes, photos and documents: Meta only exposes the file behind an
// authenticated URL, so a copy is kept in the public bucket for the inbox.
async function storeInboundMedia(sb: ReturnType<typeof db>, message: any) {
  const kind = ["image", "audio", "video", "document", "sticker"].find((type) => message[type]);
  if (!kind) return null;
  const token = Deno.env.get("WHATSAPP_ACCESS_TOKEN");
  const mediaId = message[kind]?.id;
  if (!token || !mediaId) return null;
  try {
    const metaRes = await fetch(`${GRAPH}/${mediaId}`, { headers: { Authorization: `Bearer ${token}` } });
    const meta: any = await metaRes.json().catch(() => ({}));
    if (!metaRes.ok || !meta.url) return null;
    const fileRes = await fetch(meta.url, { headers: { Authorization: `Bearer ${token}` } });
    if (!fileRes.ok) return null;
    const mime = message[kind]?.mime_type || meta.mime_type || "application/octet-stream";
    const ext = (mime.split("/")[1] || "bin").split(";")[0].replace("mpeg", "mp3");
    const path = `inbound/${message.id}.${ext}`;
    const { error } = await sb.storage
      .from("whatsapp-media")
      .upload(path, new Uint8Array(await fileRes.arrayBuffer()), { contentType: mime, upsert: true });
    if (error) return null;
    const { data } = sb.storage.from("whatsapp-media").getPublicUrl(path);
    return {
      media_url: data.publicUrl,
      media_type: kind === "sticker" ? "image" : kind,
      media_mime: mime,
      media_name: message[kind]?.filename ?? null,
    };
  } catch (error) {
    console.error("WhatsApp media download failed:", error);
    return null;
  }
}

async function handleMessage(value: any) {
  const sb = db();
  const contacts = value?.contacts ?? [];
  const contactName = contacts[0]?.profile?.name ?? "";

  for (const message of value?.messages ?? []) {
    const phone = normalizePhone(message.from);
    if (!phone) continue;
    const text: string =
      message.text?.body ??
      message.button?.text ??
      message.interactive?.button_reply?.title ??
      message.interactive?.list_reply?.title ??
      "";

    const media = await storeInboundMedia(sb, message);

    // Meta retries webhooks — the unique wa_message_id makes this idempotent.
    const { data: inserted } = await sb
      .from("whatsapp_messages")
      .upsert(
        {
          phone,
          direction: "in",
          body: text || (media ? "" : `[${message.type}]`),
          ...(media ?? {}),
          status: "received",
          wa_message_id: message.id,
        },
        { onConflict: "wa_message_id", ignoreDuplicates: true },
      )
      .select("id");
    if (!inserted?.length) continue;

    const last9 = phone.slice(-9);
    const { data: existing } = await sb
      .from("leads")
      .select("id, lead_name, car_interested")
      .ilike("phone", `%${last9}%`)
      .limit(1);
    let lead = existing?.[0] ?? null;

    if (!lead) {
      const { data: created } = await sb
        .from("leads")
        .insert({
          lead_name: contactName || `+${phone}`,
          phone: `+${phone}`,
          status: "New",
          source: "WhatsApp",
          assigned_consultant: "Unassigned",
          notes: "Created automatically from an inbound WhatsApp message.",
        })
        .select("id, lead_name, car_interested")
        .single();
      lead = created ?? null;
    }

    if (!lead) continue;
    await sb.from("whatsapp_messages").update({ lead_id: lead.id }).eq("wa_message_id", message.id);

    const reply = autoReply(text, lead.lead_name || contactName);
    // Show the car the lead enquired about, with the reply as the caption.
    const car = String(lead.car_interested ?? "").trim();
    const image = car ? await findVehicleImage(sb, car) : "";
    const caption = image ? `Here's a picture of the ${car} you enquired about.\n\n${reply}` : reply;
    let body = reply;
    let waId = image ? await sendImage(phone, image, caption) : null;
    if (waId) body = caption;
    if (!waId) waId = await sendReply(phone, reply);
    await sb.from("whatsapp_messages").insert({
      lead_id: lead.id,
      phone,
      direction: "out",
      body,
      status: waId ? "sent" : "failed",
      wa_message_id: waId,
      error: waId ? null : "Auto-reply could not be sent",
    });
  }

  // Delivery receipts for messages we sent. Meta accepts a message and can still
  // fail it afterwards (e.g. it could not download the template image), so the
  // reason it reports is kept — otherwise the inbox can only say "failed".
  for (const status of value?.statuses ?? []) {
    const failure = Array.isArray(status.errors) ? status.errors[0] : null;
    const reason = failure
      ? [failure.message || failure.title, failure.error_data?.details].filter(Boolean).join(" — ")
      : "";
    await sb
      .from("whatsapp_messages")
      .update(reason ? { status: status.status, error: reason } : { status: status.status })
      .eq("wa_message_id", status.id);
  }
}

Deno.serve(async (req) => {
  const url = new URL(req.url);

  if (req.method === "GET") {
    const verifyToken = Deno.env.get("WHATSAPP_VERIFY_TOKEN");
    if (url.searchParams.get("hub.mode") === "subscribe" && verifyToken && url.searchParams.get("hub.verify_token") === verifyToken) {
      return new Response(url.searchParams.get("hub.challenge") ?? "", { status: 200 });
    }
    return new Response("Forbidden", { status: 403 });
  }

  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

  const raw = await req.text();
  if (!(await signatureValid(raw, req.headers.get("x-hub-signature-256")))) {
    return new Response("Invalid signature", { status: 401 });
  }

  try {
    const payload = JSON.parse(raw || "{}");
    for (const entry of payload.entry ?? []) {
      for (const change of entry.changes ?? []) {
        if (change.field === "messages") await handleMessage(change.value);
      }
    }
  } catch (error) {
    console.error("WhatsApp webhook error:", error);
  }

  return new Response("ok", { status: 200 });
});
