import type { Observer } from "@babylonjs/core/Misc/observable.js";
import type { Scene } from "@babylonjs/core/scene.js";
import type { TrainingGroundSectionId } from "../arena/trainingGround/sections/trainingGroundSectionTypes";
import {
  getArenaMapDefinition,
  getBotDifficultyDefinition,
  type ArenaMapId,
  type BotDifficultyId,
  type MatchConfiguration,
} from "../config/gameConfig";
import type {
  BotControlPort,
  KillOwner,
  MatchAudioPort,
  MatchCombatPort,
  PlayerControlPort,
  WeaponControlPort,
} from "../core/contracts";

const FIVE_MINUTES_MS = 5 * 60 * 1_000;

export type MatchState = "waiting" | "playing" | "finished";
type MatchResult = "player-win" | "bot-win" | "draw";

export type TrainingSectionRequestHandler = (
  sectionId: TrainingGroundSectionId,
) => Promise<void> | void;

export type TrainingHubRequestHandler = () => void;
export type ReturnToLobbyHandler = () => void;

export interface MatchHudElements {
  readonly state: HTMLElement;
  readonly timer: HTMLElement;
  readonly playerScore: HTMLElement;
  readonly botScore: HTMLElement;
  readonly overlay: HTMLElement;
  readonly eyebrow: HTMLElement;
  readonly title: HTMLElement;
  readonly message: HTMLElement;
  readonly finalScore: HTMLElement;
  readonly finalPlayerScore: HTMLElement;
  readonly finalBotScore: HTMLElement;
  readonly actionButton: HTMLButtonElement;
  readonly returnToLobbyButton: HTMLButtonElement;
  readonly difficulty: HTMLElement;
  readonly map: HTMLElement;
  readonly loadingStatus: HTMLElement;
  readonly exitMapButton: HTMLButtonElement;
  readonly trainingNavigation: HTMLElement;
  readonly shootingRangeButton: HTMLButtonElement;
  readonly movementTrainingButton: HTMLButtonElement;
  readonly returnToHubButton: HTMLButtonElement;
  readonly trainingNavigationStatus: HTMLElement;
  readonly trainingRangeStatus: HTMLElement;
  readonly scorePanel: HTMLElement;
  readonly botHealthCard: HTMLElement;
}

export class MatchManager {
  private readonly updateObserver: Observer<Scene>;

  private matchState: MatchState = "waiting";
  private playerKills = 0;
  private botKills = 0;
  private matchEndsAt = 0;
  private remainingMs: number;
  private displayedSecond = -1;
  private selectedDifficultyId: BotDifficultyId;
  private selectedMapId: ArenaMapId;
  private isLoadingTrainingSection = false;
  private isDisposed = false;

  public constructor(
    private readonly scene: Scene,
    private readonly playerController: PlayerControlPort,
    private readonly combatSystem: MatchCombatPort,
    private readonly botAI: BotControlPort,
    private readonly weaponSystem: WeaponControlPort,
    private readonly audioSystem: MatchAudioPort,
    private readonly hud: MatchHudElements,
    private readonly matchDurationMs = FIVE_MINUTES_MS,
    initialConfiguration: MatchConfiguration = {
      selectedMapId: "training-ground",
      botDifficultyId: "normal",
    },
    private readonly botEnabled = true,
    private readonly hasMatchTimer = true,
    private readonly onTrainingSectionRequested?: TrainingSectionRequestHandler,
    private readonly onTrainingHubRequested?: TrainingHubRequestHandler,
    private readonly onReturnToLobby?: ReturnToLobbyHandler,
  ) {
    if (!Number.isFinite(matchDurationMs) || matchDurationMs <= 0) {
      throw new Error("Match duration must be a positive number.");
    }

    this.remainingMs = matchDurationMs;
    this.selectedDifficultyId = initialConfiguration.botDifficultyId;
    this.selectedMapId = initialConfiguration.selectedMapId;
    this.hud.actionButton.addEventListener("click", this.handleAction);
    this.hud.returnToLobbyButton.addEventListener("click", this.handleReturnToLobby);
    this.hud.exitMapButton.addEventListener("click", this.handleExitMap);
    this.hud.shootingRangeButton.addEventListener("click", this.handleShootingRange);
    this.hud.movementTrainingButton.addEventListener("click", this.handleMovementTraining);
    this.hud.returnToHubButton.addEventListener("click", this.handleReturnToHub);
    this.updateObserver = scene.onAfterAnimationsObservable.add(() => {
      this.update();
    });
    this.enterWaitingState();
  }

  public dispose(): void {
    this.isDisposed = true;
    this.scene.onAfterAnimationsObservable.remove(this.updateObserver);
    this.hud.actionButton.removeEventListener("click", this.handleAction);
    this.hud.returnToLobbyButton.removeEventListener("click", this.handleReturnToLobby);
    this.hud.exitMapButton.removeEventListener("click", this.handleExitMap);
    this.hud.shootingRangeButton.removeEventListener("click", this.handleShootingRange);
    this.hud.movementTrainingButton.removeEventListener("click", this.handleMovementTraining);
    this.hud.returnToHubButton.removeEventListener("click", this.handleReturnToHub);
  }

  public recordKill(killer: KillOwner): void {
    if (this.matchState !== "playing" || !this.hasMatchTimer) {
      return;
    }

    if (killer === "player") {
      this.playerKills += 1;
    } else {
      this.botKills += 1;
    }

    this.updateScoreHud();
  }

  public get state(): MatchState {
    return this.matchState;
  }

  /** Lets an in-world section exit synchronize the shared training navigation. */
  public reportTrainingHubReturned(): void {
    if (this.hasMatchTimer || this.matchState !== "playing") {
      return;
    }

    this.hud.returnToHubButton.hidden = true;
    this.setTrainingNavigationState("ready");
  }

  public startMatch(): void {
    if (this.matchState !== "waiting") {
      return;
    }

    this.beginMatch();
  }

  /** Restarts an already loaded match without rebuilding its scene. */
  public restartMatch(): void {
    if (this.matchState !== "finished" || !this.hasMatchTimer) {
      return;
    }

    this.beginMatch();
  }

  private beginMatch(): void {
    const now = performance.now();
    this.matchState = "playing";
    this.playerKills = 0;
    this.botKills = 0;
    this.remainingMs = this.matchDurationMs;
    this.matchEndsAt = this.hasMatchTimer ? now + this.matchDurationMs : 0;
    this.displayedSecond = -1;

    this.combatSystem.resetForMatch(now);
    this.weaponSystem.resetForMatch();
    if (this.hasMatchTimer) {
      this.audioSystem.playMatchStart();
    }
    this.setGameplayEnabled(true);
    this.updateScoreHud();
    if (this.hasMatchTimer) {
      this.updateTimerHud(true);
    }
    this.hud.state.textContent = this.hasMatchTimer ? "LIVE" : "PRACTICE";
    this.hud.state.dataset.state = "playing";
    this.hud.overlay.dataset.state = "playing";
    this.hud.overlay.setAttribute("aria-busy", "false");
    this.hud.loadingStatus.hidden = true;
    this.hud.exitMapButton.hidden = false;
    this.hud.exitMapButton.textContent = this.hasMatchTimer ? "Exit Map" : "Exit Training Ground";
    // Training currently enters Shooting Range directly; its hub and section
    // navigation remain implemented but are not player-accessible.
    this.hud.trainingNavigation.hidden = true;
    this.hud.returnToHubButton.hidden = true;
    this.hud.returnToLobbyButton.hidden = true;
    this.setTrainingNavigationState("ready");
  }

  private readonly handleAction = (): void => {
    if (this.matchState === "finished") {
      this.restartMatch();
      return;
    }

    if (this.matchState === "waiting") {
      this.startMatch();
    }
  };

  private readonly handleExitMap = (): void => {
    if (this.matchState !== "playing") return;
    this.setGameplayEnabled(false);
    this.onReturnToLobby?.();
  };

  private readonly handleReturnToLobby = (): void => {
    if (this.matchState !== "finished") return;
    this.onReturnToLobby?.();
  };

  private readonly handleShootingRange = (): void => {
    void this.requestTrainingSection("shooting-range");
  };

  private readonly handleMovementTraining = (): void => {
    void this.requestTrainingSection("movement-training");
  };

  private readonly handleReturnToHub = (): void => {
    if (this.hasMatchTimer || this.matchState !== "playing" || this.isLoadingTrainingSection) {
      return;
    }

    this.onTrainingHubRequested?.();
    this.reportTrainingHubReturned();
  };

  private enterWaitingState(): void {
    if (!this.hasMatchTimer) {
      this.onTrainingHubRequested?.();
    }
    this.matchState = "waiting";
    this.playerKills = 0;
    this.botKills = 0;
    this.remainingMs = this.matchDurationMs;
    this.setGameplayEnabled(false);
    this.updateScoreHud();
    this.updateTimerHud(true);
    this.hud.state.textContent = "WAITING";
    this.hud.state.dataset.state = "waiting";
    this.hud.overlay.dataset.state = "waiting";
    this.hud.overlay.setAttribute("aria-busy", "false");
    this.hud.timer.hidden = !this.hasMatchTimer;
    this.hud.exitMapButton.hidden = true;
    this.hud.exitMapButton.textContent = this.hasMatchTimer ? "Exit Map" : "Exit Training Ground";
    this.hud.trainingNavigation.hidden = true;
    this.hud.returnToHubButton.hidden = true;
    this.hud.returnToLobbyButton.hidden = true;
    this.hud.scorePanel.hidden = !this.botEnabled;
    // Team matches reveal only the player's own health; the opposing team's
    // individual health must not be exposed through the HUD.
    this.hud.botHealthCard.hidden = !this.botEnabled || this.isTeamMatch;
    this.hud.eyebrow.textContent = this.hasMatchTimer
      ? this.isTeamMatch ? "Five-minute 3v3 team duel" : "Five-minute duel"
      : "Free practice";
    this.hud.title.textContent = this.hasMatchTimer
      ? this.isTeamMatch ? "Ready for 3v3 Foundry?" : "Ready for the match?"
      : "Ready for free practice?";
    this.hud.message.textContent = this.hasMatchTimer
      ? this.isTeamMatch
        ? "Lead Blue Team with two allied bots against three Red bots. Friendly fire is disabled."
        : "Score more eliminations than the bot before the clock reaches zero."
      : "Explore and test your equipment with no opponent or countdown.";
    this.hud.finalScore.hidden = true;
    this.hud.actionButton.textContent = this.hasMatchTimer
      ? "Start Match"
      : "Enter Training Ground";
    this.hud.actionButton.disabled = false;
    this.hud.loadingStatus.hidden = true;
    this.isLoadingTrainingSection = false;
    delete this.hud.overlay.dataset.result;
    this.updateSelectionHud();
  }

  private update(): void {
    if (this.matchState !== "playing" || !this.hasMatchTimer) {
      return;
    }

    this.remainingMs = Math.max(0, this.matchEndsAt - performance.now());
    this.updateTimerHud();

    if (this.remainingMs <= 0) {
      this.finishMatch();
    }
  }

  private finishMatch(): void {
    this.matchState = "finished";
    this.remainingMs = 0;
    this.setGameplayEnabled(false);
    this.updateTimerHud(true);

    const result = this.getResult();
    const resultCopy = this.getResultCopy(result);
    this.audioSystem.playMatchEnd(result);
    this.hud.state.textContent = "FINISHED";
    this.hud.state.dataset.state = "finished";
    this.hud.overlay.dataset.state = "finished";
    this.hud.overlay.setAttribute("aria-busy", "false");
    this.hud.overlay.dataset.result = result;
    this.hud.eyebrow.textContent = "Match complete";
    this.hud.title.textContent = resultCopy.title;
    this.hud.message.textContent = resultCopy.message;
    this.hud.finalPlayerScore.textContent = String(this.playerKills);
    this.hud.finalBotScore.textContent = String(this.botKills);
    this.hud.finalScore.hidden = false;
    this.hud.actionButton.textContent = "Play Again";
    this.hud.actionButton.disabled = false;
    this.hud.returnToLobbyButton.hidden = false;
    this.hud.exitMapButton.hidden = true;
  }

  private setGameplayEnabled(enabled: boolean): void {
    this.combatSystem.setCombatEnabled(enabled);
    this.botAI.setEnabled(enabled && this.botEnabled);
    this.weaponSystem.setEnabled(enabled);
    this.playerController.setEnabled(enabled);
  }

  private getResult(): MatchResult {
    if (this.playerKills > this.botKills) {
      return "player-win";
    }

    if (this.botKills > this.playerKills) {
      return "bot-win";
    }

    return "draw";
  }

  private getResultCopy(result: MatchResult): {
    readonly title: string;
    readonly message: string;
  } {
    if (result === "player-win") {
      return {
        title: this.isTeamMatch ? "Blue Team Wins" : "Player Wins",
        message: this.isTeamMatch
          ? "Blue Team finished the round with the most eliminations."
          : "You finished the round with the most eliminations.",
      };
    }

    if (result === "bot-win") {
      return {
        title: this.isTeamMatch ? "Red Team Wins" : "Bot Wins",
        message: this.isTeamMatch
          ? "Red Team finished the round with the most eliminations."
          : "The bot finished the round with the most eliminations.",
      };
    }

    return {
      title: "Draw",
      message: this.isTeamMatch
        ? "Blue and Red finished with the same number of eliminations."
        : "Both combatants finished with the same number of eliminations.",
    };
  }

  private get isTeamMatch(): boolean {
    return this.selectedMapId === "foundry";
  }

  private updateScoreHud(): void {
    this.hud.playerScore.textContent = String(this.playerKills);
    this.hud.botScore.textContent = String(this.botKills);
  }

  private async requestTrainingSection(sectionId: TrainingGroundSectionId): Promise<void> {
    if (
      this.hasMatchTimer ||
      this.matchState !== "playing" ||
      this.isLoadingTrainingSection
    ) {
      return;
    }

    this.isLoadingTrainingSection = true;
    this.setTrainingNavigationState("loading", sectionId);

    try {
      if (!this.onTrainingSectionRequested) {
        throw new Error(
          "This training module is not available in the current build.",
        );
      }

      await this.onTrainingSectionRequested(sectionId);
      if (!this.isDisposed && this.matchState === "playing") {
        this.hud.returnToHubButton.hidden = false;
        this.setTrainingNavigationState("ready", sectionId);
      }
    } catch (error) {
      if (!this.isDisposed) {
        this.setTrainingNavigationState(
          "error",
          error instanceof Error ? error.message : "Unable to load this training module.",
        );
      }
    } finally {
      this.isLoadingTrainingSection = false;
    }
  }

  private setTrainingNavigationState(
    state: "ready" | "loading" | "error",
    detail?: TrainingGroundSectionId | string,
  ): void {
    const isLoading = state === "loading";
    this.hud.shootingRangeButton.disabled = isLoading;
    this.hud.movementTrainingButton.disabled = isLoading;
    this.hud.trainingNavigationStatus.dataset.state = state;

    if (state === "ready") {
      this.hud.trainingNavigationStatus.textContent =
        "Choose Shooting Range for aim practice or Movement Training for mobility practice.";
      return;
    }

    if (state === "loading") {
      const label = detail === "movement-training" ? "Movement Training" : "Shooting Range";
      this.hud.trainingNavigationStatus.textContent = `Loading ${label}…`;
      return;
    }

    this.hud.trainingNavigationStatus.textContent = detail ?? "Unable to load this training module.";
  }

  private updateSelectionHud(): void {
    const difficulty = getBotDifficultyDefinition(this.selectedDifficultyId);
    const map = getArenaMapDefinition(this.selectedMapId);
    this.hud.difficulty.textContent = difficulty.displayName;
    this.hud.difficulty.dataset.difficulty = difficulty.id;
    this.hud.map.textContent = map.displayName;
    this.hud.map.dataset.map = map.id;
  }

  private updateTimerHud(force = false): void {
    const totalSeconds = Math.ceil(this.remainingMs / 1_000);

    if (!force && totalSeconds === this.displayedSecond) {
      return;
    }

    this.displayedSecond = totalSeconds;
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    this.hud.timer.textContent = `${String(minutes).padStart(2, "0")}:${String(
      seconds,
    ).padStart(2, "0")}`;
    this.hud.timer.dataset.urgent = String(
      this.matchState === "playing" && totalSeconds <= 30,
    );
  }
}
