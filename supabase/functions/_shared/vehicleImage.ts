// Matches a lead's enquiry text against the vehicle inventory and returns the
// first public photo URL, so WhatsApp messages can show the actual car.
//
// Inventory descriptions and lead enquiries are written differently
// ("Nissan NP200 1.6i (Aircon) Safety Pack" vs "NP200 1.6 8V AC SAFETY PACK"),
// so a vehicle matches when its make appears in the enquiry, its model name
// (first model word) appears, and most remaining model words are present.
//
// Platform enquiries (AutoTrader, cars.co.za) often name only the base model —
// "2020 Toyota Hilux", "2027 iCaur V27" — which never reached that majority, so
// those messages went out with the logo instead of the car. When the enquiry
// names fewer words than the variant, every distinctive word it does name must
// still be part of the inventory model, so "Corolla Cross" is never answered
// with a Corolla Quest.
//
// The photo on the inventory record can also be gone: listings are
// re-photographed and the dealership website's old uploads are deleted, so the
// stored link answers with the site's 404 page. The vehicle's own listing page
// still shows its current photo, so that is used instead.
const words = (value: unknown) =>
  String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);

// A word counts as present when the enquiry contains it, or a word that either
// side starts with: "pa" vs "pack", "ac" vs "aircon", "1.6" vs "1.6i".
const wordPresent = (word: string, text: string, textWords: string[]) => {
  if (text.includes(word)) return true;
  if (word.length < 2) return false;
  return textWords.some((w) => w.startsWith(word) || (word.startsWith(w) && w.length >= 3));
};

const supabaseHost = () => {
  try {
    return new URL(Deno.env.get("SUPABASE_URL") ?? "").host;
  } catch {
    return "";
  }
};

// Meta downloads the header image itself, so a link that is not an image makes
// the whole template message fail after Meta has accepted it. Storage links are
// always images; any other link is checked first.
const imageLinkCache = new Map<string, boolean>();

const isImageLink = async (link: string) => {
  const cached = imageLinkCache.get(link);
  if (cached !== undefined) return cached;
  let ok = false;
  try {
    const res = await fetch(link, { method: "HEAD", signal: AbortSignal.timeout(4000) });
    ok = res.ok && (res.headers.get("content-type") ?? "").startsWith("image/");
  } catch {
    ok = false;
  }
  imageLinkCache.set(link, ok);
  return ok;
};

const usableImage = async (images: unknown) => {
  const links = (Array.isArray(images) ? images : [images]).filter(
    (link): link is string => typeof link === "string" && link.startsWith("https://"),
  );
  const host = supabaseHost();
  const ordered = host ? [...links].sort((a, b) => Number(!a.includes(host)) - Number(!b.includes(host))) : links;
  for (const link of ordered) {
    if (host && link.includes(host)) return link;
    if (await isImageLink(link)) return link;
  }
  return "";
};

// The photo of a listing as it is on the dealership website right now.
const listingImage = async (slug: string) => {
  if (!slug) return "";
  try {
    const res = await fetch(`https://koosandmike.co.za/listing/${encodeURIComponent(slug)}/`, {
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return "";
    const html = await res.text();
    const match =
      html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ??
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
    const link = match?.[1] ?? "";
    // A listing without a photo falls back to the site's own logo as og:image.
    if (!link.startsWith("https://") || /logo/i.test(link)) return "";
    return (await isImageLink(link)) ? link : "";
  } catch {
    return "";
  }
};

const scoreVehicle = (vehicle: any, text: string, textWords: string[]) => {
  if (!vehicle?.make || !vehicle?.model) return 0;
  const makeWords = words(vehicle.make);
  if (!makeWords.length || !makeWords.every((w) => text.includes(w))) return 0;
  const modelWords = words(vehicle.model);
  if (!modelWords.length || !wordPresent(modelWords[0], text, textWords)) return 0;

  const score = modelWords.filter((w) => wordPresent(w, text, textWords)).length / modelWords.length;
  if (score >= 0.6) return score;

  // The enquiry names only the base model ("2020 Toyota Hilux"): accept it when
  // every distinctive word it names is part of this variant. Years are skipped.
  const makeSet = new Set(makeWords);
  const named = textWords.filter(
    (w) => !makeSet.has(w) && w.length >= 2 && !/^\d+$/.test(w) && !/^(19|20)\d\d$/.test(w),
  );
  const modelText = modelWords.join(" ");
  if (!named.length || !named.every((w) => wordPresent(w, modelText, modelWords))) return 0;
  return score;
};

export const findVehicleImage = async (sb: any, carInterested: unknown) => {
  const text = String(carInterested ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  if (!text) return "";
  const textWords = text.split(" ").filter(Boolean);

  const { data } = await sb.from("vehicles").select("make, model, images, website_slug, status").limit(2000);

  const ranked = (data ?? [])
    .map((vehicle: any) => ({ vehicle, score: scoreVehicle(vehicle, text, textWords) }))
    .filter((candidate: { score: number }) => candidate.score > 0)
    // A car still on the floor is the one a customer enquired about; a sold
    // record of the same model only supplies its photo.
    .sort(
      (a: any, b: any) =>
        b.score - a.score ||
        Number(b.vehicle.status === "Available") - Number(a.vehicle.status === "Available"),
    )
    .slice(0, 10);

  for (const { vehicle } of ranked) {
    const stored = await usableImage(vehicle.images);
    if (stored) return stored;
    const live = await listingImage(String(vehicle.website_slug ?? ""));
    if (live) return live;
  }
  return "";
};
