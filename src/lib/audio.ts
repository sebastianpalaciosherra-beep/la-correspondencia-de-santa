'use client';

export type TrackId = 'suave' | 'festiva';

export interface AudioTrackInfo {
  id: TrackId;
  filename: string;
  url: string;
  labelEs: string;
  labelEn: string;
}

const DEFAULT_TRACKS: AudioTrackInfo[] = [
  {
    id: 'suave',
    filename: 'navidad-suave.mp3',
    url: '/audio/navidad-suave.mp3',
    labelEs: 'Navidad Acústica · Suave',
    labelEn: 'Cozy Acoustic Christmas',
  },
  {
    id: 'festiva',
    filename: 'navidad-festiva.mp3',
    url: '/audio/navidad-festiva.mp3',
    labelEs: 'Guitarra Festiva · Alegre',
    labelEn: 'Festive Holiday Guitar',
  },
];

export interface AudioStateSnapshot {
  isPlaying: boolean;
  isMuted: boolean;
  volume: number;
  currentTrackId: TrackId;
  tracks: AudioTrackInfo[];
  missingFiles: boolean;
}

class SantaAudioManager {
  private audioEl: HTMLAudioElement | null = null;
  private isPlaying = false;
  private isMuted = false;
  private targetVolume = 0.6;
  private currentTrackId: TrackId = 'suave';
  private tracks: AudioTrackInfo[] = DEFAULT_TRACKS;
  private statusFetched = false;
  private availableTracks: AudioTrackInfo[] = [];
  private fadeFrame: number | null = null;
  private playIntentId = 0;
  private pausedForVoice = false;
  private listeners = new Set<(state: AudioStateSnapshot) => void>();

  subscribe(fn: (state: AudioStateSnapshot) => void): () => void {
    this.listeners.add(fn);
    fn(this.getSnapshot());
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit() {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  getSnapshot(): AudioStateSnapshot {
    return {
      isPlaying: this.isPlaying,
      isMuted: this.isMuted,
      volume: this.targetVolume,
      currentTrackId: this.currentTrackId,
      tracks: this.availableTracks.length > 0 ? this.availableTracks : this.tracks,
      missingFiles: this.statusFetched && this.availableTracks.length === 0,
    };
  }

  private cancelFade() {
    if (this.fadeFrame !== null) {
      window.clearInterval(this.fadeFrame);
      this.fadeFrame = null;
    }
  }

  async ensureTracksLoaded(): Promise<AudioTrackInfo[]> {
    if (this.statusFetched && this.availableTracks.length > 0) {
      return this.availableTracks;
    }
    try {
      const res = await fetch('/api/audio-status', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as {
          available?: boolean;
          tracks?: AudioTrackInfo[];
        };
        this.statusFetched = true;
        this.availableTracks = Array.isArray(data.tracks) ? data.tracks : [];
        if (
          this.availableTracks.length > 0 &&
          !this.availableTracks.some((t) => t.id === this.currentTrackId)
        ) {
          this.currentTrackId = this.availableTracks[0].id;
        }
        this.emit();
      }
    } catch {
      this.statusFetched = true;
      this.availableTracks = [];
    }
    return this.availableTracks;
  }

  private fadeVolume(
    el: HTMLAudioElement,
    from: number,
    to: number,
    durationMs: number,
    onDone?: () => void
  ) {
    this.cancelFade();
    const steps = Math.max(1, Math.round(durationMs / 30));
    let step = 0;
    el.volume = Math.min(1, Math.max(0, from));

    this.fadeFrame = window.setInterval(() => {
      step += 1;
      const ratio = Math.min(1, step / steps);
      el.volume = Math.min(1, Math.max(0, from + (to - from) * ratio));
      if (ratio >= 1) {
        this.cancelFade();
        onDone?.();
      }
    }, 30);
  }

  private attachAudioElement(track: AudioTrackInfo) {
    if (!this.audioEl) {
      this.audioEl = new Audio();
      this.audioEl.preload = 'auto';
      this.audioEl.setAttribute('playsinline', 'true');
      this.audioEl.muted = this.isMuted;
      this.audioEl.addEventListener('ended', () => {
        void this.playNextTrack();
      });
      this.audioEl.addEventListener('error', () => {
        this.cancelFade();
        this.isPlaying = false;
        this.emit();
      });
    }
    if (!this.audioEl.src.endsWith(track.url)) {
      this.audioEl.src = track.url;
    }
    this.audioEl.muted = this.isMuted;
  }

  private async playNextTrack() {
    const list = await this.ensureTracksLoaded();
    if (list.length === 0) return;
    const idx = list.findIndex((t) => t.id === this.currentTrackId);
    const next = list[(idx + 1) % list.length];
    await this.selectTrack(next.id, true);
  }

  setInitialPreferences(trackId?: TrackId, volume?: number) {
    if (trackId === 'suave' || trackId === 'festiva') {
      this.currentTrackId = trackId;
    }
    if (typeof volume === 'number' && !Number.isNaN(volume)) {
      this.targetVolume = Math.min(1, Math.max(0, volume));
    }
    this.emit();
  }

  async play(): Promise<{ playing: boolean; missingFiles: boolean }> {
    const intent = ++this.playIntentId;
    this.pausedForVoice = false;
    // Iniciar elemento síncronamente dentro del gesto de usuario (clave para Safari iOS/móvil)
    const immediateList =
      this.availableTracks.length > 0 ? this.availableTracks : this.tracks;
    const immediateTrack =
      immediateList.find((t) => t.id === this.currentTrackId) ?? immediateList[0];

    if (!immediateTrack) {
      this.isPlaying = false;
      this.emit();
      return { playing: false, missingFiles: true };
    }

    this.currentTrackId = immediateTrack.id;
    this.attachAudioElement(immediateTrack);

    const el = this.audioEl;
    if (!el) return { playing: false, missingFiles: false };

    const effectiveVol = this.isMuted ? 0 : this.targetVolume;
    try {
      this.cancelFade();
      el.muted = this.isMuted;
      el.volume = 0;
      await el.play();
      if (intent !== this.playIntentId) {
        return { playing: false, missingFiles: false };
      }
      this.isPlaying = true;
      this.emit();
      this.fadeVolume(el, 0, effectiveVol, 300);

      if (!this.statusFetched) {
        void this.ensureTracksLoaded();
      }
      return { playing: true, missingFiles: false };
    } catch {
      this.isPlaying = false;
      this.emit();
      const verified = await this.ensureTracksLoaded();
      return {
        playing: false,
        missingFiles: this.statusFetched && verified.length === 0,
      };
    }
  }

  pause() {
    const intent = ++this.playIntentId;
    this.pausedForVoice = false;
    this.isPlaying = false;
    this.emit();
    const el = this.audioEl;
    if (!el) return;
    this.fadeVolume(el, el.volume, 0, 260, () => {
      if (intent === this.playIntentId) {
        el.pause();
      }
    });
  }

  /** Pausa suavemente la música de fondo mientras Santa lee su postal en voz alta. */
  pauseForVoice() {
    if (!this.isPlaying) return;
    this.pausedForVoice = true;
    const intent = ++this.playIntentId;
    this.isPlaying = false;
    this.emit();
    const el = this.audioEl;
    if (!el) return;
    this.fadeVolume(el, el.volume, 0, 220, () => {
      if (intent === this.playIntentId) {
        el.pause();
      }
    });
  }

  /** Reanuda suavemente la música si estaba sonando antes de la lectura de Santa. */
  async resumeAfterVoice() {
    if (!this.pausedForVoice) return;
    this.pausedForVoice = false;
    if (this.isMuted || this.isPlaying) return;
    await this.play();
  }

  stop() {
    this.playIntentId += 1;
    this.pausedForVoice = false;
    this.isPlaying = false;
    this.cancelFade();
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.volume = 0;
    }
    this.emit();
  }

  async toggle(): Promise<{ playing: boolean; missingFiles: boolean }> {
    if (this.isPlaying) {
      this.pause();
      return { playing: false, missingFiles: false };
    }
    return this.play();
  }

  async selectTrack(id: TrackId, forcePlay = false) {
    const wasPlaying = this.isPlaying || forcePlay;
    const intent = ++this.playIntentId;
    this.pausedForVoice = false;
    this.currentTrackId = id;
    this.emit();

    const list =
      this.availableTracks.length > 0 ? this.availableTracks : this.tracks;
    const track = list.find((t) => t.id === id);
    if (!track) return;

    if (!wasPlaying || !this.audioEl) {
      this.attachAudioElement(track);
      if (forcePlay) {
        await this.play();
      }
      return;
    }

    const el = this.audioEl;
    const effectiveVol = this.isMuted ? 0 : this.targetVolume;
    this.fadeVolume(el, el.volume, 0, 260, async () => {
      if (intent !== this.playIntentId) return;
      el.src = track.url;
      el.muted = this.isMuted;
      try {
        await el.play();
        if (intent !== this.playIntentId) {
          el.pause();
          return;
        }
        this.isPlaying = true;
        this.emit();
        this.fadeVolume(el, 0, effectiveVol, 300);
      } catch {
        this.isPlaying = false;
        this.emit();
      }
    });
  }

  setVolume(val: number) {
    const clamped = Math.min(1, Math.max(0, val));
    this.targetVolume = clamped;
    if (clamped > 0 && this.isMuted) {
      this.isMuted = false;
    }
    if (this.audioEl) {
      this.audioEl.muted = this.isMuted;
      if (this.isPlaying) {
        this.cancelFade();
        this.audioEl.volume = this.isMuted ? 0 : clamped;
      }
    }
    this.emit();
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.audioEl) {
      this.audioEl.muted = this.isMuted;
      if (this.isPlaying) {
        this.cancelFade();
        this.audioEl.volume = this.isMuted ? 0 : this.targetVolume;
      }
    }
    this.emit();
  }
}

export const santaAudio = new SantaAudioManager();
