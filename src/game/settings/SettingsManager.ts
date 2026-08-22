import {
  DEFAULT_COMPETITIVE_MATCH_CONFIGURATION,
  getArenaMapDefinition,
  isArenaMapId,
  isBotDifficultyId,
  type ArenaMapId,
  type BotDifficultyId,
  type MatchConfiguration,
} from "../config/gameConfig";
import type { AudioSettingsPort, Disposable, PlayerSettingsPort } from "../core/contracts";

export type GraphicsQualityId = "performance" | "balanced" | "high";

export interface SettingsHudElements {
  readonly mouseSensitivity: HTMLInputElement;
  readonly mouseSensitivityValue: HTMLElement;
  readonly audioVolume: HTMLInputElement;
  readonly audioVolumeValue: HTMLElement;
  readonly muteButton: HTMLButtonElement;
  readonly graphicsQuality: HTMLSelectElement;
  readonly graphicsQualityValue: HTMLElement;
}

export interface GamePreferences {
  readonly mouseSensitivity: number;
  readonly audioVolume: number;
  readonly muted: boolean;
  readonly graphicsQuality: GraphicsQualityId;
  readonly competitiveMapId: ArenaMapId;
  readonly botDifficultyId: BotDifficultyId;
}

export interface SettingsManagerOptions {
  readonly applyGraphicsQuality: (quality: GraphicsQualityId) => void;
}

const STORAGE_KEY = "open-fps:lobby-preferences:v1";
const PREFERENCES_VERSION = 1;
const MIN_MOUSE_SENSITIVITY = 0.35;
const MAX_MOUSE_SENSITIVITY = 2;
const GRAPHICS_QUALITY_LABELS: Readonly<Record<GraphicsQualityId, string>> = {
  performance: "Performance",
  balanced: "Balanced",
  high: "High",
};

const DEFAULT_PREFERENCES: Readonly<GamePreferences> = {
  mouseSensitivity: 1,
  audioVolume: 100,
  muted: false,
  graphicsQuality: "balanced",
  competitiveMapId: DEFAULT_COMPETITIVE_MATCH_CONFIGURATION.selectedMapId,
  botDifficultyId: DEFAULT_COMPETITIVE_MATCH_CONFIGURATION.botDifficultyId,
};

interface PersistedPreferences extends GamePreferences {
  readonly version: number;
}

interface RuntimePorts {
  readonly player: PlayerSettingsPort;
  readonly audio: AudioSettingsPort;
}

function isGraphicsQualityId(value: string): value is GraphicsQualityId {
  return value in GRAPHICS_QUALITY_LABELS;
}

function clampSensitivity(value: number): number {
  const safeValue = Number.isFinite(value) ? value : DEFAULT_PREFERENCES.mouseSensitivity;
  return Math.min(MAX_MOUSE_SENSITIVITY, Math.max(MIN_MOUSE_SENSITIVITY, safeValue));
}

function clampVolume(value: number): number {
  const safeValue = Number.isFinite(value) ? value : DEFAULT_PREFERENCES.audioVolume;
  return Math.min(100, Math.max(0, Math.round(safeValue)));
}

function isCompetitiveMapId(value: string): value is ArenaMapId {
  return isArenaMapId(value) && getArenaMapDefinition(value).hasMatchTimer;
}

function loadPreferences(): GamePreferences {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return { ...DEFAULT_PREFERENCES };
    const stored = parsed as Partial<PersistedPreferences>;
    if (stored.version !== PREFERENCES_VERSION) return { ...DEFAULT_PREFERENCES };

    return {
      mouseSensitivity: clampSensitivity(Number(stored.mouseSensitivity)),
      audioVolume: clampVolume(Number(stored.audioVolume)),
      muted: typeof stored.muted === "boolean" ? stored.muted : DEFAULT_PREFERENCES.muted,
      graphicsQuality: typeof stored.graphicsQuality === "string" && isGraphicsQualityId(stored.graphicsQuality)
        ? stored.graphicsQuality
        : DEFAULT_PREFERENCES.graphicsQuality,
      competitiveMapId: typeof stored.competitiveMapId === "string" && isCompetitiveMapId(stored.competitiveMapId)
        ? stored.competitiveMapId
        : DEFAULT_PREFERENCES.competitiveMapId,
      botDifficultyId: typeof stored.botDifficultyId === "string" && isBotDifficultyId(stored.botDifficultyId)
        ? stored.botDifficultyId
        : DEFAULT_PREFERENCES.botDifficultyId,
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

/** Application-lifetime preferences with a scene-runtime binding when a map is active. */
export class SettingsManager implements Disposable {
  private preferences = loadPreferences();
  private runtime: RuntimePorts | null = null;
  private unsubscribeAudioState: (() => void) | null = null;

  public constructor(
    private readonly hud: SettingsHudElements,
    private readonly options: SettingsManagerOptions,
  ) {
    this.hud.mouseSensitivity.addEventListener("input", this.handleMouseSensitivity);
    this.hud.audioVolume.addEventListener("input", this.handleAudioVolume);
    this.hud.muteButton.addEventListener("click", this.handleMute);
    this.hud.graphicsQuality.addEventListener("change", this.handleGraphicsQuality);
    this.syncHud();
    this.applyCurrentGraphicsQuality();
  }

  public dispose(): void {
    this.hud.mouseSensitivity.removeEventListener("input", this.handleMouseSensitivity);
    this.hud.audioVolume.removeEventListener("input", this.handleAudioVolume);
    this.hud.muteButton.removeEventListener("click", this.handleMute);
    this.hud.graphicsQuality.removeEventListener("change", this.handleGraphicsQuality);
    this.unbindRuntime();
  }

  public get competitiveConfiguration(): MatchConfiguration {
    return {
      selectedMapId: this.preferences.competitiveMapId,
      botDifficultyId: this.preferences.botDifficultyId,
    };
  }

  public setCompetitiveConfiguration(configuration: MatchConfiguration): void {
    if (!isCompetitiveMapId(configuration.selectedMapId) || !isBotDifficultyId(configuration.botDifficultyId)) return;
    this.updatePreferences({
      competitiveMapId: configuration.selectedMapId,
      botDifficultyId: configuration.botDifficultyId,
    });
  }

  public bindRuntime(player: PlayerSettingsPort, audio: AudioSettingsPort): void {
    this.unbindRuntime();
    this.runtime = { player, audio };
    player.setMouseSensitivity(this.preferences.mouseSensitivity);
    audio.setVolume(this.preferences.audioVolume);
    audio.setMuted(this.preferences.muted);
    this.unsubscribeAudioState = audio.onStateChanged(this.handleRuntimeAudioState);
  }

  public unbindRuntime(): void {
    this.unsubscribeAudioState?.();
    this.unsubscribeAudioState = null;
    this.runtime = null;
  }

  public applyCurrentGraphicsQuality(): void {
    this.options.applyGraphicsQuality(this.preferences.graphicsQuality);
  }

  private readonly handleMouseSensitivity = (): void => {
    this.updatePreferences({ mouseSensitivity: clampSensitivity(Number(this.hud.mouseSensitivity.value)) });
    this.runtime?.player.setMouseSensitivity(this.preferences.mouseSensitivity);
  };

  private readonly handleAudioVolume = (): void => {
    this.updatePreferences({ audioVolume: clampVolume(Number(this.hud.audioVolume.value)) });
    this.runtime?.audio.setVolume(this.preferences.audioVolume);
  };

  private readonly handleMute = (): void => {
    this.updatePreferences({ muted: !this.preferences.muted });
    this.runtime?.audio.setMuted(this.preferences.muted);
  };

  private readonly handleGraphicsQuality = (): void => {
    const value = this.hud.graphicsQuality.value;
    this.updatePreferences({
      graphicsQuality: isGraphicsQualityId(value) ? value : DEFAULT_PREFERENCES.graphicsQuality,
    });
    this.applyCurrentGraphicsQuality();
  };

  private readonly handleRuntimeAudioState = (): void => {
    if (!this.runtime) return;
    this.updatePreferences({
      audioVolume: this.runtime.audio.volumePercent,
      muted: this.runtime.audio.isMuted,
    });
  };

  private updatePreferences(changes: Partial<GamePreferences>): void {
    this.preferences = { ...this.preferences, ...changes };
    this.syncHud();
    this.persist();
  }

  private syncHud(): void {
    this.hud.mouseSensitivity.value = this.preferences.mouseSensitivity.toFixed(2);
    this.hud.mouseSensitivityValue.textContent = `${this.preferences.mouseSensitivity.toFixed(2)}×`;
    this.hud.audioVolume.value = String(this.preferences.audioVolume);
    this.hud.audioVolumeValue.textContent = this.preferences.muted ? "Muted" : `${this.preferences.audioVolume}%`;
    this.hud.muteButton.textContent = this.preferences.muted ? "Unmute" : "Mute";
    this.hud.muteButton.setAttribute("aria-pressed", String(this.preferences.muted));
    this.hud.graphicsQuality.value = this.preferences.graphicsQuality;
    this.hud.graphicsQualityValue.textContent = GRAPHICS_QUALITY_LABELS[this.preferences.graphicsQuality];
  }

  private persist(): void {
    const saved: PersistedPreferences = { version: PREFERENCES_VERSION, ...this.preferences };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // Storage can be unavailable in privacy-constrained browser sessions.
    }
  }
}
