"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Music, Play, Pause, SkipForward, SkipBack,
  Volume2, VolumeX, ChevronDown, ChevronUp, Radio
} from "lucide-react";

/* ── Lofi streams & tracks ──────────────────────────────────────────
   These use free, publicly available lofi radio streams and audio.

   SETUP: To use your own hosted tracks instead of streams:
   1. Upload .mp3 files to your Supabase Storage bucket (e.g. "lofi-tracks")
   2. Replace the `url` values below with the public URLs from Supabase
   3. Set `isStream: false` for each track

   The player handles both finite tracks (with progress bar) and
   infinite streams (no progress bar, just play/pause).
   ─────────────────────────────────────────────────────────────────── */
const LOFI_TRACKS: Track[] = [
  {
    id: "1",
    title: "Lofi Radio — Chill Beats",
    artist: "Live Stream",
    url: "https://streams.ilovemusic.de/iloveradio17.mp3",
    isStream: true,
  },
  {
    id: "2",
    title: "Chillhop Radio",
    artist: "Live Stream",
    url: "https://streams.fluxfm.de/Chillhop/mp3-320/audio/",
    isStream: true,
  },
  {
    id: "3",
    title: "Jazz Lofi Radio",
    artist: "Live Stream",
    url: "https://streams.ilovemusic.de/iloveradio56.mp3",
    isStream: true,
  },
  {
    id: "4",
    title: "Ambient Focus",
    artist: "Live Stream",
    url: "https://streams.fluxfm.de/jazzkantine/mp3-320/audio/",
    isStream: true,
  },
  {
    id: "5",
    title: "Smooth Study Beats",
    artist: "Live Stream",
    url: "https://streams.ilovemusic.de/iloveradio2.mp3",
    isStream: true,
  },
  {
    id: "6",
    title: "Deep Focus Mix",
    artist: "Live Stream",
    url: "https://streams.ilovemusic.de/iloveradio21.mp3",
    isStream: true,
  },
];

interface Track {
  id: string;
  title: string;
  artist: string;
  url: string;
  isStream: boolean;
}

interface LofiPlayerProps {
  isAdmin: boolean;
  /** Broadcast a track change to all room members */
  onTrackChange?: (trackId: string, action: "play" | "pause" | "skip") => void;
  /** Currently playing track from broadcast (synced) */
  syncedTrackId?: string | null;
  syncedPlaying?: boolean;
}

export function LofiPlayer({
  isAdmin,
  onTrackChange,
  syncedTrackId,
  syncedPlaying,
}: LofiPlayerProps) {
  const [expanded, setExpanded] = useState(false);
  const [currentTrackIdx, setCurrentTrackIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.4);
  const [muted, setMuted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentSrcRef = useRef<string>("");

  const track = LOFI_TRACKS[currentTrackIdx];

  // Create / update audio element
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      // Note: do NOT set crossOrigin — radio streams typically lack CORS headers
    }
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
        currentSrcRef.current = "";
      }
    };
  }, []);

  // Sync volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
    }
  }, [volume, muted]);

  // Load & play/pause based on state
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const currentUrl = LOFI_TRACKS[currentTrackIdx].url;
    if (currentSrcRef.current !== currentUrl) {
      setLoading(true);
      setAudioError(false);
      audio.src = currentUrl;
      currentSrcRef.current = currentUrl;
      audio.load();
    }

    const handleCanPlay = () => {
      setLoading(false);
      if (playing) audio.play().catch(() => setAudioError(true));
    };
    const handleError = () => {
      setLoading(false);
      setAudioError(true);
    };

    audio.addEventListener("canplay", handleCanPlay);
    audio.addEventListener("error", handleError);

    if (playing && audio.readyState >= 3) {
      audio.play().catch(() => setAudioError(true));
    } else if (!playing) {
      audio.pause();
    }

    return () => {
      audio.removeEventListener("canplay", handleCanPlay);
      audio.removeEventListener("error", handleError);
    };
  }, [currentTrackIdx, playing]);

  // Sync from broadcast events (non-admin follows admin)
  useEffect(() => {
    if (!isAdmin && syncedTrackId !== undefined && syncedTrackId !== null) {
      const idx = LOFI_TRACKS.findIndex((t) => t.id === syncedTrackId);
      if (idx >= 0) setCurrentTrackIdx(idx);
    }
  }, [syncedTrackId, isAdmin]);

  useEffect(() => {
    if (!isAdmin && syncedPlaying !== undefined) {
      setPlaying(syncedPlaying);
    }
  }, [syncedPlaying, isAdmin]);

  const togglePlay = () => {
    const next = !playing;
    setPlaying(next);
    setAudioError(false);
    if (isAdmin) {
      onTrackChange?.(track.id, next ? "play" : "pause");
    }
  };

  const nextTrack = () => {
    if (!isAdmin) return;
    const nextIdx = (currentTrackIdx + 1) % LOFI_TRACKS.length;
    setCurrentTrackIdx(nextIdx);
    setPlaying(true);
    setAudioError(false);
    onTrackChange?.(LOFI_TRACKS[nextIdx].id, "play");
  };

  const prevTrack = () => {
    if (!isAdmin) return;
    const prevIdx = (currentTrackIdx - 1 + LOFI_TRACKS.length) % LOFI_TRACKS.length;
    setCurrentTrackIdx(prevIdx);
    setPlaying(true);
    setAudioError(false);
    onTrackChange?.(LOFI_TRACKS[prevIdx].id, "play");
  };

  const selectTrack = (idx: number) => {
    if (!isAdmin) return;
    setCurrentTrackIdx(idx);
    setPlaying(true);
    setAudioError(false);
    onTrackChange?.(LOFI_TRACKS[idx].id, "play");
  };

  return (
    <div
      className="overflow-hidden"
      style={{
        borderRadius: "var(--radius-md)",
        border: "1px solid var(--color-border)",
        backgroundColor: "var(--color-surface)",
      }}
    >
      {/* Compact bar */}
      <div
        className="flex items-center gap-3 px-3 py-2.5 cursor-pointer"
        onClick={() => setExpanded((v) => !v)}
        style={{ minHeight: 44 }}
      >
        <div
          className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: "var(--color-accent-muted)" }}
        >
          {track.isStream ? (
            <Radio size={14} style={{ color: "var(--color-music)" }} />
          ) : (
            <Music size={14} style={{ color: "var(--color-music)" }} />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <p
            className="truncate font-medium"
            style={{ fontSize: "var(--text-sm)", color: "var(--color-text-primary)" }}
          >
            {track.title}
          </p>
          <p
            className="truncate"
            style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
          >
            {loading ? "Connecting..." : audioError ? "Stream unavailable" : track.artist}
          </p>
        </div>

        {/* Play/pause (everyone can see, only admin controls) */}
        <div className="flex items-center gap-1.5">
          {playing && !audioError && (
            <motion.div className="flex items-end gap-0.5" style={{ height: 14 }}>
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  className="rounded-full"
                  style={{
                    width: 2.5,
                    backgroundColor: "var(--color-music)",
                  }}
                  animate={loading ? { height: [4, 6, 4] } : { height: [4, 12, 6, 10, 4] }}
                  transition={{
                    duration: loading ? 0.6 : 1.2,
                    repeat: Infinity,
                    delay: i * 0.15,
                    ease: "easeInOut",
                  }}
                />
              ))}
            </motion.div>
          )}

          <button
            onClick={(e) => {
              e.stopPropagation();
              togglePlay();
            }}
            className="p-1 rounded transition-colors"
            style={{ color: "var(--color-music)" }}
          >
            {playing ? <Pause size={16} /> : <Play size={16} />}
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              setExpanded((v) => !v);
            }}
            className="p-0.5"
            style={{ color: "var(--color-text-muted)" }}
          >
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>

      {/* Expanded panel */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
            style={{ borderTop: "1px solid var(--color-border)" }}
          >
            {/* Playback controls — everyone can play/pause, only admin can skip tracks */}
            <div
              className="flex items-center justify-center gap-4 py-3"
              style={{ borderBottom: "1px solid var(--color-border)" }}
            >
              {isAdmin && (
                <button
                  onClick={prevTrack}
                  className="p-1 rounded transition-colors"
                  style={{ color: "var(--color-text-muted)" }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-primary)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-muted)";
                  }}
                >
                  <SkipBack size={16} />
                </button>
              )}
              <button
                onClick={togglePlay}
                className="p-2 rounded-full transition-colors"
                style={{
                  backgroundColor: "var(--color-music)",
                  color: "#fff",
                }}
              >
                {playing ? <Pause size={18} /> : <Play size={18} />}
              </button>
              {isAdmin && (
                <button
                  onClick={nextTrack}
                  className="p-1 rounded transition-colors"
                  style={{ color: "var(--color-text-muted)" }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-primary)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-muted)";
                  }}
                >
                  <SkipForward size={16} />
                </button>
              )}
            </div>

            {/* Volume (personal — each user controls their own) */}
            <div className="flex items-center gap-2 px-3 py-2">
              <button
                onClick={() => setMuted((v) => !v)}
                className="p-0.5"
                style={{ color: "var(--color-text-muted)" }}
              >
                {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  setVolume(parseFloat(e.target.value));
                  setMuted(false);
                }}
                className="flex-1 h-1 rounded-full appearance-none cursor-pointer"
                style={{
                  background: `linear-gradient(to right, var(--color-music) ${(muted ? 0 : volume) * 100}%, var(--color-border) ${(muted ? 0 : volume) * 100}%)`,
                }}
              />
              <span
                style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)", width: 30, textAlign: "right" }}
              >
                {Math.round((muted ? 0 : volume) * 100)}%
              </span>
            </div>

            {/* Track list */}
            <div
              className="max-h-40 overflow-y-auto"
              style={{ scrollbarWidth: "thin", scrollbarColor: "var(--color-scrollbar) transparent" }}
            >
              {LOFI_TRACKS.map((t, idx) => {
                const isCurrent = idx === currentTrackIdx;
                return (
                  <button
                    key={t.id}
                    onClick={() => selectTrack(idx)}
                    disabled={!isAdmin}
                    className="flex items-center gap-3 w-full px-3 py-2 transition-colors text-left"
                    style={{
                      backgroundColor: isCurrent ? "var(--color-accent-muted)" : "transparent",
                      opacity: !isAdmin ? 0.7 : 1,
                      cursor: isAdmin ? "pointer" : "default",
                    }}
                    onMouseEnter={(e) => {
                      if (isAdmin && !isCurrent) {
                        (e.currentTarget as HTMLButtonElement).style.backgroundColor = "var(--color-hover-bg)";
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isCurrent) {
                        (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent";
                      }
                    }}
                  >
                    <span
                      style={{
                        fontSize: "var(--text-xs)",
                        color: isCurrent ? "var(--color-music)" : "var(--color-text-muted)",
                        width: 16,
                        textAlign: "center",
                      }}
                    >
                      {isCurrent && playing ? "♪" : idx + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p
                        className="truncate"
                        style={{
                          fontSize: "var(--text-sm)",
                          color: isCurrent ? "var(--color-music)" : "var(--color-text-primary)",
                          fontWeight: isCurrent ? 500 : 400,
                        }}
                      >
                        {t.title}
                      </p>
                      <p
                        className="truncate"
                        style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
                      >
                        {t.artist} {t.isStream && "· Live"}
                      </p>
                    </div>
                    {t.isStream && (
                      <span
                        className="flex items-center gap-1"
                        style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
                      >
                        <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: "var(--color-destructive)" }} />
                        LIVE
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {!isAdmin && (
              <p
                className="px-3 py-2 text-center"
                style={{
                  fontSize: "var(--text-xs)",
                  color: "var(--color-text-muted)",
                  borderTop: "1px solid var(--color-border)",
                }}
              >
                Only the room admin can change tracks
              </p>
            )}

            {audioError && (
              <p
                className="px-3 py-2 text-center"
                style={{
                  fontSize: "var(--text-xs)",
                  color: "#ef4444",
                  borderTop: "1px solid var(--color-border)",
                }}
              >
                Could not connect to stream. Try another station.
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
