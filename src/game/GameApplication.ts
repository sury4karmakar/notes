import { Engine } from "@babylonjs/core/Engines/engine.js";
import { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator.js";
import { createScene, type SceneBuildResult } from "./createScene";
import type { AudioHudElements } from "./audio/AudioSystem";
import type { CombatHudElements } from "./combat/CombatSystem";
import {
  type MatchConfiguration,
} from "./config/gameConfig";
import type {
  MatchHudElements,
  ReturnToLobbyHandler,
} from "./match/MatchManager";
import type { WeaponHudElements } from "./weapon/WeaponSystem";
import {
  SettingsManager,
  type GraphicsQualityId,
  type SettingsHudElements,
} from "./settings/SettingsManager";

export interface GameApplicationOptions {
  readonly matchDurationMs?: number;
  readonly onReturnToLobby?: ReturnToLobbyHandler;
}

export class GameApplication {
  private engine: Engine | null = null;
  private runtime: SceneBuildResult | null = null;
  private settingsManager: SettingsManager | null = null;
  private isRenderLoopRunning = false;

  private readonly handleResize = (): void => {
    this.engine?.resize();
  };

  public constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly weaponHud: WeaponHudElements,
    private readonly combatHud: CombatHudElements,
    private readonly matchHud: MatchHudElements,
    private readonly audioHud: AudioHudElements,
    private readonly settingsHud: SettingsHudElements,
    options: GameApplicationOptions = {},
  ) {
    this.matchDurationMs = options.matchDurationMs;
    this.onReturnToLobby = options.onReturnToLobby;
  }

  private readonly matchDurationMs: number | undefined;
  private readonly onReturnToLobby: ReturnToLobbyHandler | undefined;

  public async start(): Promise<void> {
    if (this.engine) {
      return;
    }

    this.engine = new Engine(
      this.canvas,
      true,
      {
        preserveDrawingBuffer: false,
        stencil: true,
      },
      true,
    );

    try {
      this.settingsManager = new SettingsManager(this.settingsHud, {
        applyGraphicsQuality: this.applyGraphicsQuality,
      });
      this.engine.runRenderLoop(() => this.runtime?.scene.render());
      this.isRenderLoopRunning = true;
      window.addEventListener("resize", this.handleResize);
    } catch (error) {
      this.dispose();
      throw error;
    }
  }

  public get settings(): SettingsManager {
    if (!this.settingsManager) {
      throw new Error("The game settings are unavailable before the application starts.");
    }
    return this.settingsManager;
  }

  /**
   * Replaces the active arena and all map-bound gameplay systems. The engine,
   * canvas, render loop, and HUD controls remain in place across map changes.
   */
  public async loadMatch(
    matchConfiguration: MatchConfiguration,
    startImmediately = false,
  ): Promise<void> {
    if (!this.engine) {
      throw new Error("The game engine must be started before loading a match.");
    }

    this.disposeSceneResources();

    let gameScene: Awaited<ReturnType<typeof createScene>> | null = null;
    try {
      gameScene = await createScene(
        this.engine,
        this.canvas,
        this.weaponHud,
        this.combatHud,
        this.matchHud,
        this.audioHud,
        this.matchDurationMs,
        matchConfiguration,
        this.onReturnToLobby,
      );
      // Register resources before waiting so a readiness failure follows the
      // same complete disposal path as any later scene replacement.
      this.runtime = gameScene;
      await gameScene.scene.whenReadyAsync();

      this.settingsManager?.bindRuntime(
        gameScene.playerSettings,
        gameScene.audioSettings,
      );
      this.settingsManager?.applyCurrentGraphicsQuality();
      if (startImmediately) {
        gameScene.match.startMatch();
        // Match start resets the player to the map spawn. Activate direct
        // Training only afterwards so it can place the player in the range.
        await gameScene.activateInitialTrainingSection?.();
      }
    } catch (error) {
      this.disposeSceneResources();
      const reason = error instanceof Error ? ` ${error.message}` : "";
      throw new Error(
        `Unable to load the ${matchConfiguration.selectedMapId} match.${reason}`,
      );
    }
  }

  public dispose(): void {
    window.removeEventListener("resize", this.handleResize);
    if (this.isRenderLoopRunning) {
      this.engine?.stopRenderLoop();
      this.isRenderLoopRunning = false;
    }
    this.disposeSceneResources();
    this.settingsManager?.dispose();
    this.settingsManager = null;
    this.engine?.dispose();
    this.engine = null;
  }

  /** Returns to an application-level screen without destroying the engine or preferences. */
  public disposeSceneResources(): void {
    this.settingsManager?.unbindRuntime();
    this.runtime?.dispose();
    this.runtime = null;
  }

  private readonly applyGraphicsQuality = (quality: GraphicsQualityId): void => {
    const settings = {
      performance: { hardwareScaling: 1.65, shadowDarkness: 0, filtering: ShadowGenerator.QUALITY_LOW },
      balanced: { hardwareScaling: 1.25, shadowDarkness: 0.2, filtering: ShadowGenerator.QUALITY_MEDIUM },
      high: { hardwareScaling: 1, shadowDarkness: 0.28, filtering: ShadowGenerator.QUALITY_HIGH },
    }[quality];
    this.engine?.setHardwareScalingLevel(settings.hardwareScaling);
    if (this.runtime) {
      this.runtime.shadowGenerator.setDarkness(settings.shadowDarkness);
      this.runtime.shadowGenerator.filteringQuality = settings.filtering;
    }
    this.engine?.resize();
  };
}
