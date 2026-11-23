"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatRelativeTime } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { Smile, Image as ImageIcon, Mic, MicOff, X, Search } from "lucide-react";
import type { Profile, RoomMessage } from "@/lib/supabase/types";

type MessageWithProfile = RoomMessage & {
  profiles: { id: string; username: string; avatar_url: string | null };
};

/* ── Emoji data (compact set) ── */
const EMOJI_CATEGORIES = [
  {
    label: "Smileys",
    emojis: ["😀","😂","🥹","😊","😍","🥰","😎","🤩","😇","🤗","🤔","😏","😴","🥱","😤","😭","🤯","🥳","😈","💀"],
  },
  {
    label: "Gestures",
    emojis: ["👍","👎","👏","🙌","🤝","✌️","🤞","💪","🫡","🫶","❤️","🔥","⭐","💯","✅","🎉","🏆","📚","✏️","🧠"],
  },
  {
    label: "Study",
    emojis: ["📖","📝","💻","🎓","📊","📈","🔬","🧪","🎯","⏰","☕","🍵","🎵","🎧","💡","🗂️","📌","🔖","📋","🗓️"],
  },
];

interface RoomChatProps {
  roomId: string;
  profile: Profile;
  messages: MessageWithProfile[];
  typingUsers: string[];
  onTyping: () => void;
  isOwnerOrMod: boolean;
  isMuted?: boolean;
}

export function RoomChat({
  roomId,
  profile,
  messages,
  typingUsers,
  onTyping,
  isOwnerOrMod,
  isMuted = false,
}: RoomChatProps) {
  const supabase = createClient();
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  /* Emoji picker */
  const [showEmoji, setShowEmoji] = useState(false);
  const [emojiSearch, setEmojiSearch] = useState("");
  const emojiRef = useRef<HTMLDivElement>(null);

  /* Image upload */
  const [uploading, setUploading] = useState(false);

  /* Voice recording */
  const [recording, setRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingUsers]);

  // Close emoji on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (emojiRef.current && !emojiRef.current.contains(e.target as Node)) {
        setShowEmoji(false);
      }
    };
    if (showEmoji) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [showEmoji]);

  const sendMessage = async (content?: string, type: string = "text") => {
    const text = content ?? input.trim();
    if (!text || sending || isMuted) return;

    setSending(true);
    if (!content) setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    try {
      await supabase.from("room_messages").insert({
        room_id: roomId,
        user_id: profile.id,
        content: text,
      });
    } finally {
      setSending(false);
    }
  };

  const deleteMessage = async (messageId: string) => {
    setDeletingId(messageId);
    try {
      await supabase.from("room_messages").delete().eq("id", messageId);
    } finally {
      setDeletingId(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    onTyping();
    const el = e.target;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 120) + "px";
  };

  /* ── Emoji ── */
  const insertEmoji = (emoji: string) => {
    setInput((prev) => prev + emoji);
    textareaRef.current?.focus();
  };

  const filteredEmojis = emojiSearch.trim()
    ? EMOJI_CATEGORIES.flatMap((c) => c.emojis)
    : null;

  /* ── Image upload ── */
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || isMuted) return;

    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      alert("Image must be under 5MB");
      return;
    }

    setUploading(true);
    try {
      const ext = file.name.split(".").pop() ?? "png";
      const path = `chat/${roomId}/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("chat-images")
        .upload(path, file);

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("chat-images")
        .getPublicUrl(path);

      // Send as image message (content = URL prefixed with [img])
      await sendMessage(`[img]${urlData.publicUrl}`);
    } catch (err) {
      console.error("Upload failed:", err);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  /* ── Voice recording ── */
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recordingChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordingChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(recordingChunksRef.current, { type: "audio/webm" });

        // Upload voice note
        try {
          const path = `voice/${roomId}/${Date.now()}_${Math.random().toString(36).slice(2)}.webm`;
          const { error: uploadError } = await supabase.storage
            .from("chat-images")
            .upload(path, blob);

          if (uploadError) throw uploadError;

          const { data: urlData } = supabase.storage
            .from("chat-images")
            .getPublicUrl(path);

          await sendMessage(`[voice]${urlData.publicUrl}`);
        } catch (err) {
          console.error("Voice upload failed:", err);
        }
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecording(true);
      setRecordingTime(0);

      recordingTimerRef.current = setInterval(() => {
        setRecordingTime((t) => t + 1);
      }, 1000);
    } catch (err) {
      console.error("Microphone access denied:", err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stream.getTracks().forEach((t) => t.stop());
      mediaRecorderRef.current = null;
    }
    setRecording(false);
    setRecordingTime(0);
    recordingChunksRef.current = [];
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  };

  const formatRecTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  /* ── Render message content (detect [img] and [voice] prefixes) ── */
  const renderContent = (content: string) => {
    if (content.startsWith("[img]")) {
      const url = content.slice(5);
      return (
        <img
          src={url}
          alt="Shared image"
          className="max-w-full rounded-lg cursor-pointer"
          style={{ maxHeight: 200, borderRadius: "var(--radius-md)" }}
          onClick={() => window.open(url, "_blank")}
        />
      );
    }
    if (content.startsWith("[voice]")) {
      const url = content.slice(7);
      return (
        <div className="flex items-center gap-2">
          <span style={{ fontSize: "var(--text-sm)" }}>🎤</span>
          <audio controls src={url} className="h-8" style={{ maxWidth: 200 }} />
        </div>
      );
    }
    return <span>{content}</span>;
  };

  // Group consecutive messages from same user
  const groupedMessages = messages.reduce<
    Array<{ messages: MessageWithProfile[]; profile: MessageWithProfile["profiles"] }>
  >((groups, msg) => {
    const last = groups[groups.length - 1];
    if (last && last.profile.id === msg.profiles.id) {
      last.messages.push(msg);
    } else {
      groups.push({ messages: [msg], profile: msg.profiles });
    }
    return groups;
  }, []);

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center py-12">
            <span className="text-3xl mb-3">💬</span>
            <p className="text-text-secondary text-sm font-medium">No messages yet</p>
            <p className="text-text-muted text-xs mt-1">Be the first to say something!</p>
          </div>
        )}

        {groupedMessages.map((group, gi) => {
          const isMe = group.profile.id === profile.id;
          return (
            <div key={gi} className={`flex gap-3 ${isMe ? "flex-row-reverse" : ""}`}>
              <img
                src={group.profile.avatar_url ?? `https://api.dicebear.com/9.x/thumbs/svg?seed=${group.profile.username}`}
                alt={group.profile.username}
                className="w-7 h-7 rounded-full shrink-0 mt-0.5"
              />
              <div className={`flex flex-col gap-1 max-w-[75%] ${isMe ? "items-end" : ""}`}>
                <span className="text-xs text-text-muted px-1">
                  {isMe ? "You" : group.profile.username}
                </span>
                {group.messages.map((msg, mi) => (
                  <div key={msg.id} className={`flex items-end gap-1.5 group ${isMe ? "flex-row-reverse" : ""}`}>
                    <div
                      className={`px-3 py-2 rounded-2xl text-sm leading-relaxed ${
                        isMe
                          ? "bg-ink text-[var(--color-on-accent)] rounded-br-md"
                          : "bg-sunken text-text-primary rounded-bl-md"
                      } ${mi === 0 && !isMe ? "rounded-tl-sm" : ""} ${mi === 0 && isMe ? "rounded-tr-sm" : ""}`}
                    >
                      {renderContent(msg.content)}
                    </div>
                    {(isMe || isOwnerOrMod) && (
                      <button
                        onClick={() => deleteMessage(msg.id)}
                        disabled={deletingId === msg.id}
                        className="opacity-0 group-hover:opacity-100 text-text-muted transition-opacity text-xs px-1"
                        onMouseEnter={(e) => (e.currentTarget.style.color = "var(--color-destructive)")}
                        onMouseLeave={(e) => (e.currentTarget.style.color = "")}
                        title="Delete"
                      >
                        ×
                      </button>
                    )}
                    {mi === group.messages.length - 1 && (
                      <span className="text-[10px] text-text-muted opacity-0 group-hover:opacity-100 transition-opacity pb-0.5">
                        {formatRelativeTime(msg.created_at)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        {/* Typing indicators */}
        <AnimatePresence>
          {typingUsers.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              className="flex items-center gap-2"
            >
              <div className="flex gap-1 items-center bg-sunken rounded-full px-3 py-2">
                {[0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    className="w-1.5 h-1.5 rounded-full bg-text-muted"
                    animate={{ opacity: [0.4, 1, 0.4] }}
                    transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
                  />
                ))}
                <span className="text-xs text-text-muted ml-1">
                  {typingUsers.join(", ")} {typingUsers.length === 1 ? "is" : "are"} typing
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={bottomRef} />
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleImageUpload}
      />

      {/* Input area */}
      <div className="p-3" style={{ borderTop: "1px solid var(--color-border)" }}>
        {isMuted ? (
          <div
            className="flex items-center justify-center gap-2 rounded-xl px-3 py-3"
            style={{
              background: "var(--color-card)",
              border: "1px solid var(--color-border)",
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--color-text-muted)" }}>
              <line x1="1" y1="1" x2="23" y2="23" />
              <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6" />
              <path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2c0 .33-.02.65-.07.97" />
              <line x1="12" y1="19" x2="12" y2="23" />
              <line x1="8" y1="23" x2="16" y2="23" />
            </svg>
            <span className="text-sm" style={{ color: "var(--color-text-muted)" }}>
              You have been muted by a moderator
            </span>
          </div>
        ) : recording ? (
          /* Voice recording UI */
          <div
            className="flex items-center gap-3 rounded-xl px-4 py-3"
            style={{
              background: "var(--color-card)",
              border: "1px solid var(--color-accent)",
            }}
          >
            <motion.div
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: "var(--color-destructive)" }}
              animate={{ opacity: [1, 0.3, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
            />
            <span
              className="font-mono"
              style={{ fontSize: "var(--text-sm)", color: "var(--color-text-primary)" }}
            >
              {formatRecTime(recordingTime)}
            </span>
            <span
              style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
            >
              Recording…
            </span>
            <div className="ml-auto flex items-center gap-2">
              <button
                onClick={cancelRecording}
                className="p-1.5 rounded-lg transition-colors"
                style={{ color: "var(--color-text-muted)" }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.color = "var(--color-destructive)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-muted)";
                }}
                title="Cancel"
              >
                <X size={16} />
              </button>
              <button
                onClick={stopRecording}
                className="p-1.5 rounded-lg transition-colors"
                style={{
                  backgroundColor: "var(--color-accent)",
                  color: "#fff",
                  borderRadius: "var(--radius-sm)",
                }}
                title="Send voice note"
              >
                <Mic size={14} />
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Emoji picker */}
            <AnimatePresence>
              {showEmoji && (
                <motion.div
                  ref={emojiRef}
                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="mb-2 overflow-hidden"
                  style={{
                    backgroundColor: "var(--color-elevated)",
                    border: "1px solid var(--color-border)",
                    borderRadius: "var(--radius-lg)",
                    boxShadow: "var(--shadow-float)",
                    maxHeight: 260,
                  }}
                >
                  {/* Emoji search */}
                  <div
                    className="px-3 py-2 flex items-center gap-2"
                    style={{ borderBottom: "1px solid var(--color-border)" }}
                  >
                    <Search size={12} style={{ color: "var(--color-text-muted)" }} />
                    <input
                      value={emojiSearch}
                      onChange={(e) => setEmojiSearch(e.target.value)}
                      placeholder="Search emoji…"
                      className="flex-1 bg-transparent outline-none"
                      style={{
                        fontSize: "var(--text-xs)",
                        color: "var(--color-text-primary)",
                      }}
                    />
                  </div>
                  <div
                    className="overflow-y-auto px-2 py-2"
                    style={{ maxHeight: 210, scrollbarWidth: "thin", scrollbarColor: "var(--color-scrollbar) transparent" }}
                  >
                    {filteredEmojis ? (
                      <div className="flex flex-wrap gap-1">
                        {filteredEmojis.map((e, i) => (
                          <button
                            key={i}
                            onClick={() => insertEmoji(e)}
                            className="w-8 h-8 flex items-center justify-center rounded hover:bg-[var(--color-hover-bg)] text-lg transition-colors"
                          >
                            {e}
                          </button>
                        ))}
                      </div>
                    ) : (
                      EMOJI_CATEGORIES.map((cat) => (
                        <div key={cat.label} className="mb-2">
                          <p
                            className="px-1 mb-1"
                            style={{
                              fontSize: "var(--text-xs)",
                              color: "var(--color-text-muted)",
                              fontWeight: 500,
                            }}
                          >
                            {cat.label}
                          </p>
                          <div className="flex flex-wrap gap-0.5">
                            {cat.emojis.map((e, i) => (
                              <button
                                key={i}
                                onClick={() => insertEmoji(e)}
                                className="w-8 h-8 flex items-center justify-center rounded transition-colors"
                                style={{ fontSize: "18px" }}
                                onMouseEnter={(ev) => {
                                  (ev.currentTarget as HTMLButtonElement).style.backgroundColor = "var(--color-hover-bg)";
                                }}
                                onMouseLeave={(ev) => {
                                  (ev.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent";
                                }}
                              >
                                {e}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div
              className="flex items-end gap-2 rounded-xl px-3 py-2"
              style={{
                background: "var(--color-card)",
                border: "1px solid var(--color-border)",
              }}
            >
              {/* Action buttons */}
              <div className="flex items-center gap-0.5 pb-0.5">
                <button
                  onClick={() => setShowEmoji((v) => !v)}
                  className="p-1 rounded transition-colors"
                  style={{ color: showEmoji ? "var(--color-accent)" : "var(--color-text-muted)" }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.color = "var(--color-accent)";
                  }}
                  onMouseLeave={(e) => {
                    if (!showEmoji) {
                      (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-muted)";
                    }
                  }}
                  title="Emoji"
                >
                  <Smile size={16} />
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="p-1 rounded transition-colors disabled:opacity-30"
                  style={{ color: "var(--color-text-muted)" }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.color = "var(--color-accent)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-muted)";
                  }}
                  title="Send image"
                >
                  <ImageIcon size={16} />
                </button>
                <button
                  onClick={startRecording}
                  className="p-1 rounded transition-colors"
                  style={{ color: "var(--color-text-muted)" }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.color = "var(--color-accent)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-muted)";
                  }}
                  title="Voice message"
                >
                  <Mic size={16} />
                </button>
              </div>

              <textarea
                ref={textareaRef}
                value={input}
                onChange={handleInput}
                onKeyDown={handleKeyDown}
                placeholder="Message the room"
                rows={1}
                className="flex-1 bg-transparent text-sm text-text-primary placeholder-text-muted resize-none outline-none leading-relaxed min-h-[22px]"
                style={{ maxHeight: "120px" }}
              />
              <button
                onClick={() => sendMessage()}
                disabled={!input.trim() || sending}
                className="shrink-0 w-9 h-9 rounded-full disabled:opacity-30 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
                aria-label="Send message"
                style={{ backgroundColor: "var(--color-ink)", color: "var(--color-on-accent)" }}
              >
                <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                  <path d="M11.5 1.5L1.5 6.5L6 7.5L7 12L11.5 1.5Z" fill="currentColor" />
                </svg>
              </button>
            </div>
            <p className="text-[11px] text-text-muted mt-1.5 text-center">
              Enter to send, Shift+Enter for a new line
            </p>
          </>
        )}
      </div>
    </div>
  );
}
