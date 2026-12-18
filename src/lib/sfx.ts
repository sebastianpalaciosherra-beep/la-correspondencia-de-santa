'use client';

const SFX_STORAGE_KEY = 'correspondencia-santa:sfx:v1';

class SantaSfxEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private loadedPref = false;
  private listeners = new Set<(enabled: boolean) => void>();

  private loadPreference() {
    if (this.loadedPref || typeof window === 'undefined') return;
    this.loadedPref = true;
    try {
      const raw = window.localStorage.getItem(SFX_STORAGE_KEY);
      if (raw !== null) {
        this.enabled = raw === 'true';
      }
    } catch {
      // Ignorar storage bloqueado
    }
  }

  subscribe(fn: (enabled: boolean) => void): () => void {
    this.loadPreference();
    this.listeners.add(fn);
    fn(this.enabled);
    return () => {
      this.listeners.delete(fn);
    };
  }

  isEnabled(): boolean {
    this.loadPreference();
    return this.enabled;
  }

  setEnabled(next: boolean) {
    this.loadPreference();
    this.enabled = next;
    try {
      window.localStorage.setItem(SFX_STORAGE_KEY, String(next));
    } catch {
      // Ignorar
    }
    this.listeners.forEach((fn) => fn(this.enabled));
  }

  toggle(): boolean {
    const next = !this.isEnabled();
    this.setEnabled(next);
    if (next) {
      this.playTabClick();
    }
    return next;
  }

  private getContext(): AudioContext | null {
    this.loadPreference();
    if (!this.enabled || typeof window === 'undefined') return null;

    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      if (this.ctx.state !== 'running') {
        return null;
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  /**
   * Ejecuta el sintetizador sin bloquear el hilo principal durante transiciones 3D en móvil:
   * si el AudioContext está suspendido, inicia resume() dentro del gesto y agenda los nodos al resolverse.
   */
  private withReadyContext(fn: (ctx: AudioContext) => void) {
    this.loadPreference();
    if (!this.enabled || typeof window === 'undefined') return;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      }
      const ctx = this.ctx;
      if (ctx.state === 'running') {
        window.requestAnimationFrame(() => {
          if (this.enabled && ctx.state === 'running') {
            fn(ctx);
          }
        });
        return;
      }
      void ctx
        .resume()
        .then(() => {
          if (this.enabled && ctx.state === 'running') {
            fn(ctx);
          }
        })
        .catch(() => {});
    } catch {
      // Ignorar bloqueo de autoplay
    }
  }

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  /** Toque suave de madera/cristal cálido al cambiar pestañas o ciudades */
  playTabClick() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(560, now);
    osc.frequency.exponentialRampToValueAtTime(790, now + 0.038);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  /** Sonido sutil y crujiente tipo papel/calcomanía */
  playPaperPop() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Crujido breve de papel filtrado
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.045);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2100, now);
    filter.Q.setValueAtTime(1.4, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.06, now);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);

    // Pop orgánico suave
    const osc = ctx.createOscillator();
    const pGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.032);
    pGain.gain.setValueAtTime(0.07, now);
    pGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

    osc.connect(pGain);
    pGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  /** Golpe cálido y redondo de sello de lacre */
  playWaxSeal() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(74, now + 0.11);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);

    // Toque sutil superior de cera firme
    const tap = ctx.createOscillator();
    const tGain = ctx.createGain();
    tap.type = 'triangle';
    tap.frequency.setValueAtTime(420, now);
    tap.frequency.exponentialRampToValueAtTime(240, now + 0.04);
    tGain.gain.setValueAtTime(0.045, now);
    tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    tap.connect(tGain);
    tGain.connect(ctx.destination);
    tap.start(now);
    tap.stop(now + 0.05);
  }

  /** Arpegio corto y brillante tipo celesta al enviar carta o abrir invitación */
  playMagicSend() {
    const ctx = this.getContext();
    if (!ctx) return;

    const notes = [1046.5, 1318.51, 1567.98, 2093.0]; // C6 E6 G6 C7
    const base = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const start = base + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.068, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.36);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.38);
    });
  }

  /** Destello cristalino corto para reacciones o clic en personajes 3D */
  playSparkle() {
    this.withReadyContext((ctx) => {
      const now = ctx.currentTime;
      [1318.51, 1975.53].forEach((freq, i) => {
        const start = now + i * 0.045;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.055, start + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.19);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.2);
      });
    });
  }

  /** Clic limpio de obturador fotográfico o confirmación de descarga */
  playCameraShutter() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [0, 0.042].forEach((offset, idx) => {
      const start = now + offset;
      const noise = ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer(ctx, 0.026);

      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(idx === 0 ? 2500 : 1900, start);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.095, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.025);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(start);
    });
  }

  /** Toque cristalino muy suave para los focos de la guirnalda */
  playBulbChime(index = 0) {
    const ctx = this.getContext();
    if (!ctx) return;

    const pentatonic = [1567.98, 1760.0, 1975.53, 2093.0, 2349.32, 2637.02];
    const freq = pentatonic[Math.abs(index) % pentatonic.length];
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.032, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  /** Sonido cálido al atrapar sobres o regalos en Trineo Express */
  playCatchGood() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(659.25, now);
    osc.frequency.exponentialRampToValueAtTime(987.77, now + 0.08);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  /** Destello ascendente al atrapar una Estrella Polar */
  playCatchStar() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [1046.5, 1318.51, 1567.98].forEach((freq, i) => {
      const start = now + i * 0.038;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.075, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }

  /** Golpe suave y grave al chocar con carbón o bola de nieve pesada */
  playHitObstacle() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.16);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  /** Acorde festivo al finalizar o desbloquear recompensa */
  playVictory() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const start = now + i * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.075, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.48);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.5);
    });
  }

  /** Timbre cristalino ascendente al activar un Power-Up táctico */
  playPowerUp() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [783.99, 987.77, 1318.51, 1567.98].forEach((freq, i) => {
      const start = now + i * 0.035;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.065, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.26);
    });
  }

  /** Destello metálico/hielo cuando el Escudo Ártico de Bimbo bloquea un impacto */
  playShieldBlock() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(460, now + 0.14);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  /** Toque celebratorio breve al completar una misión en partida */
  playMissionComplete() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [880, 1174.66, 1760].forEach((freq, i) => {
      const start = now + i * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.07, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.3);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.32);
    });
  }

  /** Acorde corto ascendente al subir de nivel en Supervivencia */
  playLevelUp() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [659.25, 880, 1318.51].forEach((freq, i) => {
      const start = now + i * 0.05;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.06, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.26);
    });
  }
}

export const santaSfx = new SantaSfxEngine();
