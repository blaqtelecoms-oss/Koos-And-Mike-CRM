import { FileText } from "lucide-react";

// Renders the media attached to a WhatsApp message: photos, voice notes,
// videos and documents (both what we sent and what the lead sent).
export default function MessageMedia({ item }) {
  if (!item?.media_url) return null;
  const url = item.media_url;

  if (item.media_type === "image") {
    return (
      <a className="wa-media" href={url} target="_blank" rel="noreferrer">
        <img src={url} alt={item.media_name || "Photo"} loading="lazy" />
      </a>
    );
  }

  if (item.media_type === "audio") {
    return <audio className="wa-audio" src={url} controls preload="metadata" />;
  }

  if (item.media_type === "video") {
    return <video className="wa-video" src={url} controls preload="metadata" />;
  }

  return (
    <a className="wa-file" href={url} target="_blank" rel="noreferrer">
      <FileText style={{ width: 18, height: 18 }} />
      <span>{item.media_name || "Document"}</span>
    </a>
  );
}
