// Matches a lead's enquiry text against the vehicle inventory and returns the
// first public photo URL, so WhatsApp messages can show the actual car.
//
// Inventory descriptions and lead enquiries are written differently
// ("Nissan NP200 1.6i (Aircon) Safety Pack" vs "NP200 1.6 8V AC SAFETY PACK"),
// so a vehicle matches when its make appears in the enquiry, its model name
// (first model word) appears, and most remaining model words are present.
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

export const findVehicleImage = async (sb: any, carInterested: unknown) => {
  const text = String(carInterested ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  if (!text) return "";
  const textWords = text.split(" ").filter(Boolean);

  const { data } = await sb.from("vehicles").select("make, model, images").limit(2000);

  let best: any = null;
  let bestScore = 0;
  for (const vehicle of data ?? []) {
    if (!vehicle?.make || !vehicle?.model) continue;
    const makeWords = words(vehicle.make);
    if (!makeWords.length || !makeWords.every((w) => text.includes(w))) continue;
    const modelWords = words(vehicle.model);
    if (!modelWords.length || !wordPresent(modelWords[0], text, textWords)) continue;
    const score = modelWords.filter((w) => wordPresent(w, text, textWords)).length / modelWords.length;
    if (score > bestScore) {
      bestScore = score;
      best = vehicle;
    }
  }
  if (!best || bestScore < 0.6) return "";

  const image = Array.isArray(best.images) ? best.images[0] : best.images;
  return typeof image === "string" && image.startsWith("https://") ? image : "";
};
