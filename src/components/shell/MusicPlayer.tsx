"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ListMusic,
  Music,
  Pause,
  Play,
  Repeat,
  Repeat1,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { musicPlayerConfig } from "@/config";
import { SiteImage } from "@/components/ui/SiteImage";
import type { MusicTrack } from "@/types/config";

function metingUrl() {
  return musicPlayerConfig.meting_api
    .replaceAll(":server", encodeURIComponent(musicPlayerConfig.server))
    .replaceAll(":type", encodeURIComponent(musicPlayerConfig.type))
    .replaceAll(":id", encodeURIComponent(musicPlayerConfig.id))
    .replaceAll(":auth", "")
    .replaceAll(":r", String(Date.now()));
}

function parseMetingPlaylist(payload: unknown): MusicTrack[] {
  const items = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object" && Array.isArray((payload as { data?: unknown }).data)
      ? (payload as { data: unknown[] }).data
      : [];
  return items.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const value = item as Record<string, unknown>;
    const title = value.title ?? value.name;
    const artist = value.artist ?? value.author;
    const cover = value.cover ?? value.pic;
    const url = value.url;
    return typeof title === "string" &&
      typeof artist === "string" &&
      typeof cover === "string" &&
      typeof url === "string"
      ? [{ title, artist, cover, url }]
      : [];
  });
}

interface MusicState {
  tracks: MusicTrack[];
  index: number;
  playing: boolean;
  current: number;
  duration: number;
  volume: number;
  muted: boolean;
  repeat: 0 | 1 | 2;
  play: () => void;
  next: () => void;
  prev: () => void;
  seek: (value: number) => void;
  setVolume: (value: number) => void;
  toggleMute: () => void;
  cycleRepeat: () => void;
  select: (index: number) => void;
}

const MusicContext = createContext<MusicState | null>(null);

export function MusicProvider({ children }: { children: React.ReactNode }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [tracks, setTracks] = useState<MusicTrack[]>(() => musicPlayerConfig.tracks ?? []);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, updateVolume] = useState(0.7);
  const [muted, setMuted] = useState(false);
  const [repeat, setRepeat] = useState<0 | 1 | 2>(0);

  useEffect(() => {
    const raw = localStorage.getItem("music-player-volume");
    const stored = raw == null ? Number.NaN : Number(raw);
    if (Number.isFinite(stored) && stored >= 0 && stored <= 1) updateVolume(stored);
  }, []);
  useEffect(() => {
    if (audio.current) {
      audio.current.volume = volume;
      audio.current.muted = muted;
    }
  }, [muted, volume]);
  useEffect(() => {
    if (playing) audio.current?.play().catch(() => setPlaying(false));
  }, [index, playing]);
  useEffect(() => {
    if (!musicPlayerConfig.enable || musicPlayerConfig.mode !== "meting") return;
    let active = true;
    void fetch(metingUrl(), { cache: "no-store" })
      .then((response) =>
        response.ok ? response.json() : Promise.reject(new Error("Meting failed"))
      )
      .then((payload) => {
        const playlist = parseMetingPlaylist(payload);
        if (active && playlist.length) {
          setTracks(playlist);
          setIndex(0);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const next = useCallback(
    () => setIndex((value) => (tracks.length ? (value + 1) % tracks.length : 0)),
    [tracks.length]
  );
  const prev = useCallback(
    () => setIndex((value) => (tracks.length ? (value - 1 + tracks.length) % tracks.length : 0)),
    [tracks.length]
  );
  const state = useMemo<MusicState>(
    () => ({
      tracks,
      index,
      playing,
      current,
      duration,
      volume,
      muted,
      repeat,
      play: () => {
        if (!audio.current) return;
        if (audio.current.paused)
          audio.current
            .play()
            .then(() => setPlaying(true))
            .catch(() => {});
        else {
          audio.current.pause();
          setPlaying(false);
        }
      },
      next,
      prev,
      seek: (value) => {
        if (audio.current && duration) audio.current.currentTime = value * duration;
      },
      setVolume: (value) => {
        updateVolume(value);
        localStorage.setItem("music-player-volume", String(value));
      },
      toggleMute: () => setMuted((value) => !value),
      cycleRepeat: () => setRepeat((value) => ((value + 1) % 3) as 0 | 1 | 2),
      select: (value) => {
        if (!tracks[value]) return;
        setIndex(value);
        setPlaying(true);
      },
    }),
    [current, duration, index, muted, next, playing, prev, repeat, tracks, volume]
  );

  if (!musicPlayerConfig.enable) return <>{children}</>;
  return (
    <MusicContext.Provider value={state}>
      {children}
      {tracks[index] && (
        <audio
          ref={audio}
          src={tracks[index].url}
          preload="metadata"
          onTimeUpdate={(event) => setCurrent(event.currentTarget.currentTime)}
          onLoadedMetadata={(event) => setDuration(event.currentTarget.duration || 0)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            if (repeat === 1 && audio.current) {
              audio.current.currentTime = 0;
              void audio.current.play();
            } else next();
          }}
        />
      )}
    </MusicContext.Provider>
  );
}

function useMusic() {
  const value = useContext(MusicContext);
  if (!value) throw new Error("MusicProvider is missing");
  return value;
}

function format(value: number) {
  if (!Number.isFinite(value)) return "0:00";
  return `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, "0")}`;
}

export function MusicWidget() {
  if (!musicPlayerConfig.enable) return null;
  return <MusicWidgetContent />;
}

function MusicWidgetContent() {
  const player = useMusic();
  const track = player.tracks[player.index];
  if (!track) return null;
  return (
    <section className="card-base onload-animation p-4">
      <header className="mb-3 flex items-center gap-2 font-bold">
        <Music size={18} className="text-[var(--primary)]" />
        Music Player
      </header>
      <div className="flex items-center gap-3">
        <SiteImage
          src={track.cover}
          alt=""
          width={56}
          height={56}
          className={`h-14 w-14 rounded-lg object-cover ${player.playing ? "animate-[spin_12s_linear_infinite]" : ""}`}
        />
        <div className="min-w-0">
          <div className="truncate font-bold">{track.title}</div>
          <div className="text-50 truncate text-xs">{track.artist}</div>
        </div>
      </div>
      <input
        aria-label="Track progress"
        className="my-3 w-full accent-[var(--primary)]"
        type="range"
        min="0"
        max="1"
        step="0.001"
        value={player.duration ? player.current / player.duration : 0}
        onChange={(event) => player.seek(Number(event.target.value))}
      />
      <div className="flex items-center justify-between">
        <span className="text-50 text-xs">
          {format(player.current)} / {format(player.duration)}
        </span>
        <div className="flex gap-1">
          <PlayerButton label="Previous" onClick={player.prev}>
            <SkipBack size={16} />
          </PlayerButton>
          <PlayerButton label={player.playing ? "Pause" : "Play"} onClick={player.play}>
            {player.playing ? <Pause size={18} /> : <Play size={18} />}
          </PlayerButton>
          <PlayerButton label="Next" onClick={player.next}>
            <SkipForward size={16} />
          </PlayerButton>
        </div>
      </div>
    </section>
  );
}

export function FloatingMusic() {
  if (!musicPlayerConfig.enable || !musicPlayerConfig.showFloatingPlayer) return null;
  return <FloatingMusicContent />;
}

function FloatingMusicContent() {
  const player = useMusic();
  const track = player.tracks[player.index];
  const [open, setOpen] = useState(false);
  const [playlist, setPlaylist] = useState(false);
  if (!track) return null;
  return (
    <>
      <button
        className="btn-card fixed right-3 bottom-4 z-50 flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--line-divider)] shadow-lg md:right-4 md:bottom-5 lg:right-5"
        data-entry-mode={musicPlayerConfig.floatingEntryMode ?? "default"}
        aria-label="Music player"
        onClick={() => setOpen(!open)}
      >
        {player.playing ? <Pause size={18} /> : <Music size={18} />}
      </button>
      {open && (
        <div className="card-base fixed right-3 bottom-[4.25rem] z-50 w-[min(23rem,calc(100vw-1.5rem))] p-4 shadow-2xl md:right-4 md:bottom-[4.5rem] lg:right-5">
          <div className="flex items-center gap-3">
            <SiteImage
              src={track.cover}
              alt=""
              width={64}
              height={64}
              className="h-16 w-16 rounded-xl object-cover"
            />
            <div className="min-w-0 flex-1">
              <div className="truncate font-bold">{track.title}</div>
              <div className="text-50 truncate text-sm">{track.artist}</div>
            </div>
            <button
              className="btn-plain h-8 w-8 rounded-lg"
              onClick={() => setOpen(false)}
              aria-label="Close"
            >
              <X size={15} />
            </button>
          </div>
          <input
            aria-label="Track progress"
            className="mt-4 w-full accent-[var(--primary)]"
            type="range"
            min="0"
            max="1"
            step="0.001"
            value={player.duration ? player.current / player.duration : 0}
            onChange={(event) => player.seek(Number(event.target.value))}
          />
          <div className="mt-2 flex items-center justify-between">
            <PlayerButton label={player.muted ? "Unmute" : "Mute"} onClick={player.toggleMute}>
              {player.muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </PlayerButton>
            <div className="flex gap-1">
              <PlayerButton label="Previous" onClick={player.prev}>
                <SkipBack size={18} />
              </PlayerButton>
              <PlayerButton label={player.playing ? "Pause" : "Play"} onClick={player.play}>
                {player.playing ? <Pause size={22} /> : <Play size={22} />}
              </PlayerButton>
              <PlayerButton label="Next" onClick={player.next}>
                <SkipForward size={18} />
              </PlayerButton>
            </div>
            <PlayerButton label="Repeat mode" onClick={player.cycleRepeat}>
              {player.repeat === 1 ? <Repeat1 size={18} /> : <Repeat size={18} />}
            </PlayerButton>
            <PlayerButton label="Playlist" onClick={() => setPlaylist(!playlist)}>
              <ListMusic size={18} />
            </PlayerButton>
          </div>
          {playlist && (
            <div className="mt-3 max-h-52 overflow-y-auto border-t border-[var(--line-divider)] pt-2">
              {player.tracks.map((item, itemIndex) => (
                <button
                  key={item.url}
                  className={`flex w-full items-center gap-2 rounded-lg p-2 text-left ${itemIndex === player.index ? "bg-[var(--btn-regular-bg)]" : "hover:bg-[var(--btn-plain-bg-hover)]"}`}
                  onClick={() => player.select(itemIndex)}
                >
                  <SiteImage
                    src={item.cover}
                    alt=""
                    width={36}
                    height={36}
                    className="h-9 w-9 rounded-md object-cover"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{item.title}</span>
                    <span className="text-50 block truncate text-xs">{item.artist}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}

function PlayerButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className="btn-plain flex h-9 w-9 items-center justify-center rounded-lg"
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
