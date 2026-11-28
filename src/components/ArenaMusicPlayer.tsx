import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  FolderOpen,
  Music,
  Pause,
  Play,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { type User } from 'firebase/auth';
import { getAccessToken, googleSignIn } from '../game/googleAuth';
import { fetchDriveAudioBlobUrl, listDriveAudioTracks } from '../game/googleDriveAudio';

const DEFAULT_TRACK_URL = '/assets/aistudio/Check_The_Snails_Funk__Slowed__128k_deb18a47.m4a';

interface PlaylistTrack {
  id: string;
  title: string;
  artist: string;
  source: 'builtin' | 'local' | 'drive';
  url?: string;
  file?: File;
  driveFileId?: string;
  mimeType?: string;
}

const BUILTIN_TRACK: PlaylistTrack = {
  id: 'builtin-snails-funk',
  title: 'CHECK THE SNAILS FUNK (Slowed)',
  artist: 'prodMXko',
  source: 'builtin',
  url: DEFAULT_TRACK_URL,
};

const SPEED_OPTIONS = [
  { label: '0.85x', rate: 0.85 },
  { label: '1x', rate: 1.0 },
  { label: '1.2x', rate: 1.2 },
] as const;

const MUSIC_GAIN_MULTIPLIER = 6.0; // +500% louder (100% base + 500% boost = 6.0x gain)

function formatTime(secs: number): string {
  if (!Number.isFinite(secs) || secs < 0) return '0:00';
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

interface ArenaMusicPlayerProps {
  menuOpen: boolean;
  uiHidden: boolean;
  autoPlayTrigger?: number;
  onDriveAuthSync?: (user: User) => void;
}

export function ArenaMusicPlayer({
  menuOpen,
  uiHidden,
  autoPlayTrigger = 0,
  onDriveAuthSync,
}: ArenaMusicPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const userPausedRef = useRef<boolean>(false);
  const activeBlobUrlRef = useRef<string | null>(null);
  const shouldPlayOnReadyRef = useRef<boolean>(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const mediaSourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const boostGainRef = useRef<GainNode | null>(null);

  const [playlist, setPlaylist] = useState<PlaylistTrack[]>([BUILTIN_TRACK]);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [activeSrc, setActiveSrc] = useState<string>(DEFAULT_TRACK_URL);
  const [loadingTrack, setLoadingTrack] = useState<boolean>(false);
  const [driveLoading, setDriveLoading] = useState<boolean>(false);
  const [driveNote, setDriveNote] = useState<string>('');

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [shuffle, setShuffle] = useState<boolean>(false);
  const [speedIdx, setSpeedIdx] = useState<number>(1);
  const [volume, setVolume] = useState<number>(100);
  const [muted, setMuted] = useState<boolean>(false);
  const [expanded, setExpanded] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);

  const activeTrack = playlist[activeIndex] ?? BUILTIN_TRACK;
  const playbackRate = SPEED_OPTIONS[speedIdx]?.rate ?? 1.0;

  const revokeActiveBlob = useCallback(() => {
    if (activeBlobUrlRef.current) {
      URL.revokeObjectURL(activeBlobUrlRef.current);
      activeBlobUrlRef.current = null;
    }
  }, []);

  const ensureAudioBoostGraph = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      if (!audioCtxRef.current) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const source = ctx.createMediaElementSource(audio);
        const gain = ctx.createGain();
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -2;
        limiter.knee.value = 4;
        limiter.ratio.value = 16;
        limiter.attack.value = 0.001;
        limiter.release.value = 0.08;

        source.connect(gain);
        gain.connect(limiter);
        limiter.connect(ctx.destination);

        audioCtxRef.current = ctx;
        mediaSourceRef.current = source;
        boostGainRef.current = gain;
      }
      if (audioCtxRef.current.state === 'suspended') {
        void audioCtxRef.current.resume().catch(() => {});
      }
    } catch {
      // Fall back to standard <audio> element output if Web Audio wiring is unsupported
    }
  }, []);

  useEffect(() => {
    return () => {
      revokeActiveBlob();
      mediaSourceRef.current = null;
      boostGainRef.current = null;
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => {});
      }
      audioCtxRef.current = null;
    };
  }, [revokeActiveBlob]);

  const syncAudioSettings = useCallback(
    (vol: number, isMuted: boolean, rate: number) => {
      const audio = audioRef.current;
      if (!audio) return;
      audio.muted = isMuted;
      audio.playbackRate = rate;
      if (boostGainRef.current && audioCtxRef.current) {
        audio.volume = 1.0;
        const targetGain = isMuted ? 0 : Math.max(0, vol / 100) * MUSIC_GAIN_MULTIPLIER;
        boostGainRef.current.gain.setTargetAtTime(
          targetGain,
          audioCtxRef.current.currentTime,
          0.02,
        );
      } else {
        audio.volume = Math.max(0, Math.min(1, vol / 100));
      }
    },
    [],
  );

  useEffect(() => {
    syncAudioSettings(volume, muted, playbackRate);
  }, [muted, playbackRate, syncAudioSettings, volume]);

  // Resolve only the single active track on demand (zero extra files held as Blob URLs)
  const activateTrack = useCallback(
    async (track: PlaylistTrack, index: number, autoPlay: boolean) => {
      setActiveIndex(index);
      setCurrentTime(0);
      shouldPlayOnReadyRef.current = autoPlay;

      if (track.source === 'builtin' && track.url) {
        revokeActiveBlob();
        setActiveSrc(track.url);
        return;
      }

      if (track.source === 'local' && track.file) {
        revokeActiveBlob();
        const url = URL.createObjectURL(track.file);
        activeBlobUrlRef.current = url;
        setActiveSrc(url);
        return;
      }

      if (track.source === 'drive' && track.driveFileId) {
        setLoadingTrack(true);
        setDriveNote('');
        try {
          const token = await getAccessToken();
          if (!token) {
            setDriveNote('Drive session expired — reconnect Drive');
            setLoadingTrack(false);
            return;
          }
          const url = await fetchDriveAudioBlobUrl(token, track.driveFileId, track.mimeType);
          revokeActiveBlob();
          activeBlobUrlRef.current = url;
          setActiveSrc(url);
        } catch (err) {
          setDriveNote(err instanceof Error ? err.message : 'Failed to stream track');
        } finally {
          setLoadingTrack(false);
        }
      }
    },
    [revokeActiveBlob],
  );

  // Auto-start music on PLAY click unless user explicitly paused it
  useEffect(() => {
    if (autoPlayTrigger <= 0 || userPausedRef.current) return;
    const audio = audioRef.current;
    if (!audio || !audio.paused) return;
    ensureAudioBoostGraph();
    syncAudioSettings(volume, muted, playbackRate);
    void audio.play().catch(() => {});
  }, [autoPlayTrigger, ensureAudioBoostGraph, muted, playbackRate, syncAudioSettings, volume]);

  const handleAudioReady = () => {
    const audio = audioRef.current;
    if (!audio) return;
    setDuration(audio.duration || 0);
    syncAudioSettings(volume, muted, playbackRate);
    if (shouldPlayOnReadyRef.current) {
      shouldPlayOnReadyRef.current = false;
      ensureAudioBoostGraph();
      syncAudioSettings(volume, muted, playbackRate);
      void audio.play().catch(() => {});
    }
  };

  const handleTogglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      userPausedRef.current = false;
      ensureAudioBoostGraph();
      syncAudioSettings(volume, muted, playbackRate);
      void audio.play().catch(() => {});
    } else {
      userPausedRef.current = true;
      audio.pause();
    }
  };

  const handleStepTrack = useCallback(
    (dir: 1 | -1) => {
      if (playlist.length <= 1) {
        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          if (!userPausedRef.current) void audioRef.current.play().catch(() => {});
        }
        return;
      }
      let nextIdx: number;
      if (shuffle && playlist.length > 2) {
        do {
          nextIdx = Math.floor(Math.random() * playlist.length);
        } while (nextIdx === activeIndex);
      } else {
        nextIdx = (activeIndex + dir + playlist.length) % playlist.length;
      }
      const nextTrack = playlist[nextIdx];
      if (nextTrack) {
        userPausedRef.current = false;
        void activateTrack(nextTrack, nextIdx, true);
      }
    },
    [activateTrack, activeIndex, playlist, shuffle],
  );

  const handleUploadFiles = (files: FileList | null) => {
    if (!files?.length) return;
    const added: PlaylistTrack[] = Array.from(files).map((file, i) => ({
      id: `local-${Date.now()}-${i}-${file.name}`,
      title: file.name.replace(/\.[^.]+$/, ''),
      artist: 'Local File',
      source: 'local',
      file,
    }));
    const startIdx = playlist.length;
    setPlaylist((prev) => [...prev, ...added]);
    userPausedRef.current = false;
    setExpanded(true);
    void activateTrack(added[0], startIdx, true);
  };

  const handleLoadDriveFunk = async () => {
    setDriveLoading(true);
    setDriveNote('');
    try {
      let token = await getAccessToken();
      if (!token) {
        const res = await googleSignIn();
        if (!res) {
          setDriveLoading(false);
          return;
        }
        token = res.accessToken;
        onDriveAuthSync?.(res.user);
      }
      const driveTracks = await listDriveAudioTracks(token);
      if (!driveTracks.length) {
        setDriveNote('No .mp3/.m4a/.wav audio found on Drive');
        return;
      }
      const mapped: PlaylistTrack[] = driveTracks.map((t) => ({
        id: `drive-${t.id}`,
        title: t.title,
        artist: 'Google Drive',
        source: 'drive',
        driveFileId: t.id,
        mimeType: t.mimeType,
      }));
      setPlaylist((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        const fresh = mapped.filter((m) => !existingIds.has(m.id));
        return [...prev, ...fresh];
      });
      setDriveNote(`Loaded ${driveTracks.length} tracks from Drive`);
      setExpanded(true);
    } catch (err) {
      setDriveNote(err instanceof Error ? err.message : 'Drive audio lookup failed');
    } finally {
      setDriveLoading(false);
    }
  };

  const handleRemoveTrack = (idx: number) => {
    if (idx === 0) return; // keep built-in track
    const nextList = playlist.filter((_, i) => i !== idx);
    setPlaylist(nextList);
    if (idx === activeIndex) {
      const fallbackIdx = Math.max(0, idx - 1);
      void activateTrack(nextList[fallbackIdx] ?? BUILTIN_TRACK, fallbackIdx, isPlaying);
    } else if (idx < activeIndex) {
      setActiveIndex((prev) => Math.max(0, prev - 1));
    }
  };

  const handleVolumeChange = (nextVol: number) => {
    setVolume(nextVol);
    const nextMuted = nextVol === 0;
    if (muted && nextVol > 0) setMuted(false);
    syncAudioSettings(nextVol, nextMuted, playbackRate);
  };

  const handleToggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    syncAudioSettings(volume, nextMuted, playbackRate);
  };

  const hiddenInMatch = !menuOpen && uiHidden;

  return (
    <div
      className={`fixed transition-opacity duration-200 ${
        menuOpen ? 'top-4 right-6 z-110 w-[264px]' : 'top-4 left-6 z-20 w-[248px]'
      } ${hiddenInMatch ? 'pointer-events-none opacity-0' : 'pointer-events-auto opacity-100'}`}
    >
      <audio
        ref={audioRef}
        src={activeSrc}
        loop={playlist.length <= 1}
        preload="metadata"
        onPlay={() => {
          ensureAudioBoostGraph();
          syncAudioSettings(volume, muted, playbackRate);
          setIsPlaying(true);
        }}
        onPause={() => setIsPlaying(false)}
        onLoadedMetadata={handleAudioReady}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onEnded={() => {
          if (playlist.length > 1) {
            handleStepTrack(1);
          }
        }}
      />

      <div className="overflow-hidden rounded-xl border border-sky-400/30 bg-[#081024]/92 shadow-2xl backdrop-blur-md">
        {/* Ultra-compact 1-row bar */}
        <div className="flex items-center justify-between gap-1.5 px-2.5 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                isPlaying ? 'bg-sky-500/30 text-sky-200' : 'bg-sky-500/15 text-sky-300'
              }`}
            >
              <Music className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-[10.5px] font-bold tracking-wider text-white uppercase">
                {loadingTrack ? 'Streaming...' : activeTrack.title}
              </div>
              <div className="truncate text-[9.5px] font-medium text-sky-300/90">
                {activeTrack.artist} · {activeIndex + 1}/{playlist.length}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {playlist.length > 1 && (
              <button
                type="button"
                onClick={() => handleStepTrack(-1)}
                title="Previous Track"
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-white/15 bg-white/5 text-slate-300 hover:border-sky-400/50 hover:text-white"
              >
                <SkipBack className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              onClick={handleTogglePlay}
              disabled={loadingTrack}
              title={isPlaying ? 'Pause Music' : 'Play Music'}
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-sky-400/40 bg-sky-500/20 text-white hover:bg-sky-500/40 disabled:opacity-50"
            >
              {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            </button>
            {playlist.length > 1 && (
              <button
                type="button"
                onClick={() => handleStepTrack(1)}
                title="Next Track"
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-white/15 bg-white/5 text-slate-300 hover:border-sky-400/50 hover:text-white"
              >
                <SkipForward className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              title={expanded ? 'Collapse radio' : 'Queue & controls'}
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-white/15 bg-white/5 text-slate-300 hover:border-sky-400/50 hover:text-white"
            >
              {expanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Expandable slim drawer */}
        {expanded && (
          <div className="flex flex-col gap-2 border-t border-white/10 p-2.5">
            {/* Scrubber */}
            <div className="flex items-center gap-1.5">
              <span className="font-mono-num w-7 text-[9.5px] text-slate-400">
                {formatTime(currentTime)}
              </span>
              <input
                type="range"
                min={0}
                max={duration || 1}
                step={0.1}
                value={Math.min(currentTime, duration || 1)}
                onChange={(e) => {
                  const t = Number(e.target.value);
                  if (audioRef.current) audioRef.current.currentTime = t;
                  setCurrentTime(t);
                }}
                aria-label="Track Progress"
                className="h-1 flex-1 cursor-pointer accent-sky-400"
              />
              <span className="font-mono-num w-7 text-right text-[9.5px] text-slate-400">
                {formatTime(duration)}
              </span>
            </div>

            {/* Volume + Speed + Shuffle */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleToggleMute}
                title={muted ? 'Unmute' : 'Mute'}
                className="cursor-pointer text-slate-300 hover:text-white"
              >
                {muted || volume === 0 ? (
                  <VolumeX className="h-3.5 w-3.5 text-rose-300" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 text-sky-300" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={muted ? 0 : volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                aria-label="Music Volume"
                className="h-1 flex-1 cursor-pointer accent-sky-400"
              />
              <button
                type="button"
                onClick={() => setSpeedIdx((prev) => (prev + 1) % SPEED_OPTIONS.length)}
                title="Playback Speed (Slowed / Normal / Sped Up)"
                className="font-mono-num cursor-pointer rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-300 hover:border-amber-400/50"
              >
                {SPEED_OPTIONS[speedIdx].label}
              </button>
              <button
                type="button"
                onClick={() => setShuffle((prev) => !prev)}
                title="Shuffle Playlist"
                className={`cursor-pointer rounded border p-1 transition-colors ${
                  shuffle
                    ? 'border-sky-400 bg-sky-500/25 text-white'
                    : 'border-white/15 bg-white/5 text-slate-400 hover:text-white'
                }`}
              >
                <Shuffle className="h-3 w-3" />
              </button>
            </div>

            {/* Zero-storage-waste sources: Stream from Drive or queue local files */}
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={driveLoading}
                onClick={() => void handleLoadDriveFunk()}
                title="Stream audio files directly from your Google Drive (0 storage used)"
                className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded border border-sky-400/35 bg-sky-500/15 px-2 py-1 text-[10px] font-bold tracking-wider text-sky-100 uppercase hover:bg-sky-500/30 disabled:opacity-50"
              >
                <FolderOpen className="h-3 w-3" />
                {driveLoading ? 'Scanning...' : 'Drive Audio'}
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Queue multiple MP3 / M4A / WAV files from your device"
                className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded border border-emerald-400/35 bg-emerald-500/15 px-2 py-1 text-[10px] font-bold tracking-wider text-emerald-100 uppercase hover:bg-emerald-500/30"
              >
                <Upload className="h-3 w-3" />
                + Add Files
              </button>
            </div>

            {driveNote && (
              <div className="truncate text-[10px] text-sky-200">{driveNote}</div>
            )}

            {/* Compact Queue */}
            <div className="ts-panel-scroll flex max-h-[112px] flex-col gap-1 overflow-y-auto pr-0.5">
              {playlist.map((track, idx) => {
                const selected = idx === activeIndex;
                return (
                  <div
                    key={track.id}
                    className={`flex items-center justify-between gap-1 rounded border px-2 py-1 text-[10px] ${
                      selected
                        ? 'border-sky-400/70 bg-sky-500/20 text-white'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        userPausedRef.current = false;
                        void activateTrack(track, idx, true);
                      }}
                      className="min-w-0 flex-1 cursor-pointer truncate text-left font-medium"
                    >
                      {idx + 1}. {track.title}
                    </button>
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveTrack(idx)}
                        title="Remove from queue"
                        className="shrink-0 cursor-pointer text-slate-400 hover:text-rose-300"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              multiple
              className="hidden"
              onChange={(e) => {
                handleUploadFiles(e.target.files);
                e.target.value = '';
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
