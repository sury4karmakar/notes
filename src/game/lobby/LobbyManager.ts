import type { Disposable } from "../core/contracts";
import { getMapRegistryEntry } from "../arena/mapRegistry";
import {
  ARENA_MAPS,
  DEFAULT_COMPETITIVE_MATCH_CONFIGURATION,
  TRAINING_MATCH_CONFIGURATION,
  getArenaMapDefinition,
  isArenaMapAvailable,
  isArenaMapId,
  isBotDifficultyId,
  type ArenaMapDefinition,
  type MatchConfiguration,
} from "../config/gameConfig";

export type LobbyState =
  | "home"
  | "match-setup"
  | "settings"
  | "loading"
  | "error";

export interface LobbyHudElements {
  readonly root: HTMLElement;
  readonly homePanel: HTMLElement;
  readonly matchSetupPanel: HTMLElement;
  readonly settingsPanel: HTMLElement;
  readonly detailPanel: HTMLElement;
  readonly detailEyebrow: HTMLElement;
  readonly detailTitle: HTMLElement;
  readonly detailMessage: HTMLElement;
  readonly startMatchButton: HTMLButtonElement;
  readonly startTrainingButton: HTMLButtonElement;
  readonly settingsButton: HTMLButtonElement;
  readonly backButton: HTMLButtonElement;
  readonly matchSetupBackButton: HTMLButtonElement;
  readonly settingsBackButton: HTMLButtonElement;
  readonly matchMapSelect: HTMLSelectElement;
  readonly matchMapDescription: HTMLElement;
  readonly matchDifficultySelect: HTMLSelectElement;
  readonly startSelectedMatchButton: HTMLButtonElement;
  readonly retryButton: HTMLButtonElement;
}

export interface LobbyActivityRequest {
  readonly kind: "match" | "training";
  readonly configuration: MatchConfiguration;
}

export interface LobbyManagerOptions {
  readonly onActivityRequested: (request: LobbyActivityRequest) => Promise<void>;
  readonly onCompetitiveConfigurationChanged: (configuration: MatchConfiguration) => void;
  readonly initialCompetitiveConfiguration?: MatchConfiguration;
}

interface LobbyPanelCopy {
  readonly eyebrow: string;
  readonly title: string;
  readonly message: string;
}

const PANEL_COPY: Readonly<Record<"loading" | "error", LobbyPanelCopy>> = {
  loading: {
    eyebrow: "Loading",
    title: "Preparing activity",
    message: "The selected activity is loading. Please wait.",
  },
  error: {
    eyebrow: "Unable to continue",
    title: "Activity unavailable",
    message: "Return to the Lobby and try again.",
  },
};

/**
 * Owns the application-level UI before a map is loaded. Activity loading is
 * deliberately added in the following lobby section; this class establishes
 * the state, accessibility, and lifecycle boundary first.
 */
export class LobbyManager implements Disposable {
  private state: LobbyState = "home";
  private lastHomeTrigger: HTMLElement | null = null;
  private pendingActivity: LobbyActivityRequest | null = null;
  private competitiveMaps: readonly ArenaMapDefinition[] = [];

  public constructor(
    private readonly hud: LobbyHudElements,
    private readonly options: LobbyManagerOptions,
  ) {
    this.hud.startMatchButton.addEventListener("click", this.handleStartMatch);
    this.hud.startTrainingButton.addEventListener("click", this.handleStartTraining);
    this.hud.settingsButton.addEventListener("click", this.handleSettings);
    this.hud.backButton.addEventListener("click", this.handleBack);
    this.hud.matchSetupBackButton.addEventListener("click", this.handleBack);
    this.hud.settingsBackButton.addEventListener("click", this.handleBack);
    this.hud.matchMapSelect.addEventListener("change", this.handleMapChange);
    this.hud.matchDifficultySelect.addEventListener("change", this.handleDifficultyChange);
    this.hud.startSelectedMatchButton.addEventListener("click", this.handleConfirmMatch);
    this.hud.retryButton.addEventListener("click", this.handleRetry);
    this.populateCompetitiveMaps();
    this.render();
  }

  public dispose(): void {
    this.hud.startMatchButton.removeEventListener("click", this.handleStartMatch);
    this.hud.startTrainingButton.removeEventListener("click", this.handleStartTraining);
    this.hud.settingsButton.removeEventListener("click", this.handleSettings);
    this.hud.backButton.removeEventListener("click", this.handleBack);
    this.hud.matchSetupBackButton.removeEventListener("click", this.handleBack);
    this.hud.settingsBackButton.removeEventListener("click", this.handleBack);
    this.hud.matchMapSelect.removeEventListener("change", this.handleMapChange);
    this.hud.matchDifficultySelect.removeEventListener("change", this.handleDifficultyChange);
    this.hud.startSelectedMatchButton.removeEventListener("click", this.handleConfirmMatch);
    this.hud.retryButton.removeEventListener("click", this.handleRetry);
  }

  public show(): void {
    this.hud.root.hidden = false;
    this.setState("home", this.hud.startMatchButton);
  }

  public hide(): void {
    this.hud.root.hidden = true;
  }

  public showLoading(copy?: Partial<LobbyPanelCopy>): void {
    this.setState("loading", null, copy);
  }

  public showError(copy?: Partial<LobbyPanelCopy>): void {
    this.setState("error", null, copy);
  }

  private readonly handleStartMatch = (): void => {
    const selectedMapId = this.hud.matchMapSelect.value;
    const botDifficultyId = this.hud.matchDifficultySelect.value;
    if (
      !isArenaMapId(selectedMapId)
      || !isBotDifficultyId(botDifficultyId)
      || !this.competitiveMaps.some((map) => map.id === selectedMapId)
    ) {
      this.showError({
        title: "Match unavailable",
        message: "The 3v3 battlefield is not currently available.",
      });
      return;
    }

    this.persistCompetitiveConfiguration();
    void this.requestActivity({
      kind: "match",
      configuration: { selectedMapId, botDifficultyId },
    }, this.hud.startMatchButton);
  };

  private readonly handleStartTraining = (): void => {
    void this.requestActivity({
      kind: "training",
      configuration: TRAINING_MATCH_CONFIGURATION,
    }, this.hud.startTrainingButton);
  };

  private readonly handleSettings = (): void => {
    this.setState("settings", this.hud.settingsButton);
  };

  private readonly handleBack = (): void => {
    const focusTarget = this.lastHomeTrigger;
    this.setState("home");
    focusTarget?.focus();
  };

  private readonly handleMapChange = (): void => {
    this.updateMapDescription();
    this.persistCompetitiveConfiguration();
  };

  private readonly handleDifficultyChange = (): void => {
    this.persistCompetitiveConfiguration();
  };

  private readonly handleConfirmMatch = (): void => {
    const selectedMapId = this.hud.matchMapSelect.value;
    const difficultyId = this.hud.matchDifficultySelect.value;
    if (
      !isArenaMapId(selectedMapId)
      || !isBotDifficultyId(difficultyId)
      || !this.competitiveMaps.some((map) => map.id === selectedMapId)
    ) {
      this.showError({
        title: "Match setup unavailable",
        message: "Choose an available battlefield and bot difficulty, then try again.",
      });
      return;
    }

    this.persistCompetitiveConfiguration();

    void this.requestActivity({
      kind: "match",
      configuration: { selectedMapId, botDifficultyId: difficultyId },
    }, this.hud.startMatchButton);
  };

  private readonly handleRetry = (): void => {
    if (this.pendingActivity) void this.requestActivity(this.pendingActivity);
  };

  private async requestActivity(
    request: LobbyActivityRequest,
    trigger?: HTMLElement,
  ): Promise<void> {
    if (this.state === "loading") return;
    this.pendingActivity = request;
    this.setState("loading", trigger, {
      eyebrow: request.kind === "match" ? "Competitive play" : "Training Ground",
      title: request.kind === "match" ? "Loading match" : "Loading training",
      message: `Loading ${getArenaMapDefinition(request.configuration.selectedMapId).displayName}. Please wait.`,
    });

    try {
      await this.options.onActivityRequested(request);
      this.hide();
    } catch (error) {
      this.showError({
        title: "Unable to load activity",
        message: error instanceof Error
          ? error.message
          : "The selected activity could not be loaded. Please try again.",
      });
    }
  }

  private setState(
    state: LobbyState,
    trigger?: HTMLElement | null,
    override?: Partial<LobbyPanelCopy>,
  ): void {
    if (trigger) this.lastHomeTrigger = trigger;
    this.state = state;
    this.render(override);
  }

  private render(override?: Partial<LobbyPanelCopy>): void {
    this.hud.root.dataset.state = this.state;
    this.hud.root.dataset.active = String(!this.hud.root.hidden);
    this.hud.root.setAttribute("aria-busy", String(this.state === "loading"));
    this.hud.homePanel.hidden = this.state !== "home";
    this.hud.matchSetupPanel.hidden = this.state !== "match-setup";
    this.hud.settingsPanel.hidden = this.state !== "settings";
    this.hud.detailPanel.hidden = this.state === "home"
      || this.state === "match-setup"
      || this.state === "settings";

    if (this.state === "match-setup") {
      this.hud.detailPanel.hidden = true;
      window.requestAnimationFrame(() => this.hud.matchMapSelect.focus());
      return;
    }

    if (this.state === "home") {
      window.requestAnimationFrame(() => this.hud.startMatchButton.focus());
      return;
    }

    if (this.state === "settings") {
      window.requestAnimationFrame(() => this.hud.settingsBackButton.focus());
      return;
    }

    const copy = { ...PANEL_COPY[this.state], ...override };
    this.hud.detailEyebrow.textContent = copy.eyebrow;
    this.hud.detailTitle.textContent = copy.title;
    this.hud.detailMessage.textContent = copy.message;
    this.hud.retryButton.hidden = this.state !== "error" || !this.pendingActivity;
    window.requestAnimationFrame(() => this.hud.backButton.focus());
  }

  private populateCompetitiveMaps(): void {
    this.competitiveMaps = ARENA_MAPS.filter((map) => {
      const registryEntry = getMapRegistryEntry(map.id);
      return map.hasMatchTimer && isArenaMapAvailable(map.id) && registryEntry.load !== undefined;
    });
    this.hud.matchMapSelect.replaceChildren();
    for (const map of this.competitiveMaps) {
      const option = document.createElement("option");
      option.value = map.id;
      option.textContent = map.displayName;
      this.hud.matchMapSelect.append(option);
    }

    const initialConfiguration = this.options.initialCompetitiveConfiguration
      ?? DEFAULT_COMPETITIVE_MATCH_CONFIGURATION;
    const initialMapIsAvailable = this.competitiveMaps.some(
      (map) => map.id === initialConfiguration.selectedMapId,
    );
    this.hud.matchMapSelect.value = initialMapIsAvailable
      ? initialConfiguration.selectedMapId
      : this.competitiveMaps[0]?.id ?? "";
    this.hud.matchDifficultySelect.value = isBotDifficultyId(initialConfiguration.botDifficultyId)
      ? initialConfiguration.botDifficultyId
      : DEFAULT_COMPETITIVE_MATCH_CONFIGURATION.botDifficultyId;
    this.hud.startSelectedMatchButton.disabled = this.competitiveMaps.length === 0;
    this.updateMapDescription();
  }

  private updateMapDescription(): void {
    const mapId = this.hud.matchMapSelect.value;
    const map = isArenaMapId(mapId) ? getArenaMapDefinition(mapId) : null;
    this.hud.matchMapDescription.textContent = map
      ? map.description
      : "No competitive battlefield is currently available.";
  }

  private persistCompetitiveConfiguration(): void {
    const selectedMapId = this.hud.matchMapSelect.value;
    const botDifficultyId = this.hud.matchDifficultySelect.value;
    if (
      !isArenaMapId(selectedMapId)
      || !isBotDifficultyId(botDifficultyId)
      || !this.competitiveMaps.some((map) => map.id === selectedMapId)
    ) {
      return;
    }

    this.options.onCompetitiveConfigurationChanged({ selectedMapId, botDifficultyId });
  }
}
