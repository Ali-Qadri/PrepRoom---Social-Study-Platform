"use client";

import { useState, useCallback } from "react";
import {
  LiveKitRoom,
  RoomAudioRenderer,
  useParticipants,
  useLocalParticipant,
  TrackToggle,
  useTracks,
  AudioTrack,
} from "@livekit/components-react";
import { Track } from "livekit-client";
import "@livekit/components-styles";

interface RoomVoiceProps {
  roomId: string;
  userId: string;
  username: string;
  avatarUrl: string | null;
}

// Inner component — rendered only when connected
function VoiceParticipants() {
  const participants = useParticipants();
  const { localParticipant } = useLocalParticipant();
  const tracks = useTracks([Track.Source.Microphone], { onlySubscribed: false });

  return (
    <div className="flex flex-col h-full">
      {/* Audio renderer (plays all remote audio) */}
      <RoomAudioRenderer />

      {/* Participant grid */}
      <div className="flex-1 overflow-y-auto p-4">
        <p className="section-label mb-3">In Voice · {participants.length}</p>
        <div className="space-y-2">
          {participants.map((participant) => {
            const isLocal = participant.identity === localParticipant?.identity;
            const isSpeaking = participant.isSpeaking;
            const isMuted = participant.isMicrophoneEnabled === false;
            const meta = (() => {
              try {
                return participant.metadata ? JSON.parse(participant.metadata) : {};
              } catch {
                return {};
              }
            })();

            return (
              <div
                key={participant.identity}
                className="flex items-center gap-3 p-3 rounded-xl transition-colors"
                style={{
                  border: isSpeaking
                    ? "1px solid var(--color-accent)"
                    : "1px solid var(--color-border)",
                  background: isSpeaking
                    ? "var(--color-accent-muted)"
                    : "var(--color-card)",
                }}
              >
                <div className="relative shrink-0">
                  <img
                    src={
                      meta.avatar_url ??
                      `https://api.dicebear.com/9.x/thumbs/svg?seed=${participant.name ?? participant.identity}`
                    }
                    alt={participant.name ?? participant.identity}
                    className="w-9 h-9 rounded-full border-2 transition-colors"
                    style={{ borderColor: isSpeaking ? "var(--color-accent)" : "transparent" }}
                  />
                  {/* Speaking indicator */}
                  {isSpeaking && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-accent border-2 border-background flex items-center justify-center">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    </span>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-text-primary truncate">
                    {participant.name ?? participant.identity}
                    {isLocal && <span className="text-text-muted ml-1 text-xs">(you)</span>}
                  </p>
                  <p className={`text-xs ${isSpeaking ? "text-accent" : "text-text-muted"}`}>
                    {isSpeaking ? "speaking" : isMuted ? "muted" : "listening"}
                  </p>
                </div>

                {/* Mute icon */}
                {isMuted && (
                  <span className="text-sm" style={{ color: "var(--color-destructive)" }} title="Muted">
                    🔇
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Render audio tracks */}
      {tracks.map((track) => (
        track.participant.identity !== localParticipant?.identity && (
          <AudioTrack key={track.publication.trackSid} trackRef={track} />
        )
      ))}
    </div>
  );
}

// Controls bar shown at the bottom when connected
function VoiceControls({ onLeave }: { onLeave: () => void }) {
  return (
    <div
      className="p-3 bg-sidebar flex items-center justify-center gap-3"
      style={{ borderTop: "1px solid var(--color-border)" }}
    >
      <TrackToggle
        source={Track.Source.Microphone}
        className="flex items-center gap-2 px-4 py-2 rounded-xl text-text-secondary hover:text-text-primary transition-colors text-sm font-medium"
        style={{ background: "var(--color-card)", border: "1px solid var(--color-border)" }}
      >
        <span>🎙</span>
        <span>Mic</span>
      </TrackToggle>

      <button
        onClick={onLeave}
        className="flex items-center gap-2 px-4 py-2 rounded-xl transition-colors text-sm font-medium"
        style={{ backgroundColor: "var(--color-destructive-muted)", color: "var(--color-destructive)" }}
      >
        <span>📵</span>
        <span>Leave voice</span>
      </button>
    </div>
  );
}

export function RoomVoice({ roomId, userId, username, avatarUrl }: RoomVoiceProps) {
  const [token, setToken] = useState<string | null>(null);
  const [livekitUrl, setLivekitUrl] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);

  const joinVoice = useCallback(async () => {
    setJoining(true);
    setError(null);
    try {
      const res = await fetch("/api/livekit/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to get token");
      if (!data.url) throw new Error("LiveKit URL not configured — set NEXT_PUBLIC_LIVEKIT_URL in .env.local");
      setToken(data.token);
      setLivekitUrl(data.url);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setJoining(false);
    }
  }, [roomId]);

  const leaveVoice = useCallback(() => {
    setToken(null);
    setLivekitUrl(null);
    setConnected(false);
  }, []);

  // Not yet connected — show join button
  if (!token || !livekitUrl) {
    return (
      <div className="flex flex-col items-center justify-center h-full px-6 py-12 text-center">
        <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center mb-4 text-3xl">
          🎙
        </div>
        <p className="text-text-primary font-semibold mb-1">Voice Room</p>
        <p className="text-text-muted text-sm mb-6">
          Join the voice channel to talk with others in this room
        </p>
        {error && (
          <p className="text-red-400 text-sm mb-4 max-w-xs">
            {error}
          </p>
        )}
        <button
          onClick={joinVoice}
          disabled={joining}
          className="btn-primary flex items-center gap-2 disabled:opacity-50"
        >
          {joining ? (
            <>
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Connecting…
            </>
          ) : (
            <>
              <span>🎙</span>
              Join Voice
            </>
          )}
        </button>
      </div>
    );
  }

  // Connected
  return (
    <div className="flex flex-col h-full">
      <LiveKitRoom
        serverUrl={livekitUrl}
        token={token}
        connect={true}
        audio={true}
        video={false}
        onConnected={() => setConnected(true)}
        onDisconnected={leaveVoice}
        onError={(err) => {
          setError(err.message);
          leaveVoice();
        }}
        style={{ display: "contents" }}
      >
        <div className="flex-1 overflow-hidden">
          {connected && <VoiceParticipants />}
          {!connected && (
            <div className="flex items-center justify-center h-full">
              <div className="flex items-center gap-3 text-text-muted">
                <span className="w-5 h-5 border-2 border-text-muted/30 border-t-text-muted rounded-full animate-spin" />
                <span className="text-sm">Connecting to voice…</span>
              </div>
            </div>
          )}
        </div>
        <VoiceControls onLeave={leaveVoice} />
      </LiveKitRoom>
    </div>
  );
}
