import { useEffect, useRef, useState } from "react";
import { Mic, Plus, Send, Smile, Trash2 } from "lucide-react";

const EMOJIS = ["👍", "🙏", "😊", "😁", "😂", "👌", "🚗", "✅", "🔥", "❤️", "💰", "📞"];

// Browsers record opus in ogg (Chrome, Firefox) or mp4 (Safari); WhatsApp only
// plays ogg/opus, so it is preferred when the browser can produce it.
const AUDIO_TYPES = ["audio/ogg;codecs=opus", "audio/ogg", "audio/webm;codecs=opus", "audio/mp4"];
const extensionFor = (type) => (type.includes("ogg") ? "ogg" : type.includes("mp4") ? "m4a" : "webm");
const kindFor = (file) => {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/")) return "video";
  if (file.type.startsWith("audio/")) return "audio";
  return "document";
};
const clock = (total) => `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;

// WhatsApp-style composer: attach a photo/video/document, record a voice note,
// or type a message.
export default function ChatComposer({ value, onChange, onSendText, onSendMedia, busy, inputRef }) {
  const fileRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const cancelledRef = useRef(false);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);

  const addEmoji = (emoji) => {
    onChange(`${value}${emoji}`);
    setEmojiOpen(false);
    inputRef.current?.focus();
  };

  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(() => setSeconds((current) => current + 1), 1000);
    return () => clearInterval(timer);
  }, [recording]);

  useEffect(() => () => recorderRef.current?.stream.getTracks().forEach((track) => track.stop()), []);

  const pickFile = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    onSendMedia({ file, kind: kindFor(file) });
  };

  const startRecording = async () => {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Voice notes need a microphone, which this browser does not provide.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = AUDIO_TYPES.find((type) => MediaRecorder.isTypeSupported?.(type)) || "";
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      cancelledRef.current = false;
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        setRecording(false);
        if (cancelledRef.current || !chunksRef.current.length) return;
        const type = recorder.mimeType || mimeType || "audio/webm";
        const file = new File([new Blob(chunksRef.current, { type })], `voice-note-${Date.now()}.${extensionFor(type)}`, { type });
        onSendMedia({ file, kind: "audio" });
      };
      recorder.start();
      recorderRef.current = recorder;
      setSeconds(0);
      setRecording(true);
    } catch (err) {
      setError(err?.message || "Could not start recording");
    }
  };

  const stopRecording = (cancel) => {
    cancelledRef.current = cancel;
    recorderRef.current?.stop();
    recorderRef.current = null;
  };

  return (
    <>
      <div className="wa-composer">
        {recording ? (
          <div className="wa-recording">
            <button type="button" className="wa-attach" onClick={() => stopRecording(true)} aria-label="Cancel voice note">
              <Trash2 style={{ width: 19, height: 19 }} />
            </button>
            <span className="wa-rec-dot" />
            <span className="wa-rec-time">{clock(seconds)}</span>
            <span className="wa-rec-hint">Recording voice note…</span>
            <button type="button" className="wa-send" onClick={() => stopRecording(false)} aria-label="Send voice note">
              <Send style={{ width: 18, height: 18 }} />
            </button>
          </div>
        ) : (
          <>
            <button type="button" className="wa-attach" onClick={() => fileRef.current?.click()} aria-label="Attach a photo, video or document">
              <Plus style={{ width: 20, height: 20 }} />
            </button>
            <div className="wa-emoji-wrap">
              <button type="button" className="wa-attach" onClick={() => setEmojiOpen((open) => !open)} aria-label="Insert an emoji">
                <Smile style={{ width: 19, height: 19 }} />
              </button>
              {emojiOpen && (
                <div className="wa-emoji-pop">
                  {EMOJIS.map((emoji) => (
                    <button key={emoji} type="button" onClick={() => addEmoji(emoji)}>{emoji}</button>
                  ))}
                </div>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
              hidden
              onChange={pickFile}
            />
            <textarea
              ref={inputRef}
              className="wa-input"
              value={value}
              onChange={(event) => onChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  onSendText();
                }
              }}
              rows={1}
              enterKeyHint="send"
              autoComplete="off"
              placeholder="Message"
            />
            {value.trim() ? (
              <button type="button" className="wa-send" onClick={onSendText} disabled={busy} aria-label="Send message">
                <Send style={{ width: 18, height: 18 }} />
              </button>
            ) : (
              <button type="button" className="wa-send wa-mic" onClick={startRecording} aria-label="Record a voice note">
                <Mic style={{ width: 19, height: 19 }} />
              </button>
            )}
          </>
        )}
      </div>
      {error && <div className="wa-composer-error">{error}</div>}
    </>
  );
}
