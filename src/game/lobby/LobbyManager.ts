import type { Disposable } from "../core/contracts";

export type LobbyState =
  | "home"
  | "match-setup"
  | "settings"
  | "controls"
  | "loading"
  | "error";

export interface LobbyHudElements {
  readonly root: HTMLElement;
  readonly homePanel: HTMLElement;
  readonly detailPanel: HTMLElement;
  readonly detailEyebrow: HTMLElement;
  readonly detailTitle: HTMLElement;
  readonly detailMessage: HTMLElement;
  readonly startMatchButton: HTMLButtonElement;
  readonly startTrainingButton: HTMLButtonElement;
  readonly settingsButton: HTMLButtonElement;
  readonly controlsButton: HTMLButtonElement;
  readonly backButton: HTMLButtonElement;
}

interface LobbyPanelCopy {
  readonly eyebrow: string;
  readonly title: string;
  readonly message: string;
}

const PANEL_COPY: Readonly<Record<Exclude<LobbyState, "home">, LobbyPanelCopy>> = {
  "match-setup": {
    eyebrow: "Competitive play",
    title: "Match setup",
    message: "Battlefield and difficulty selection will be connected in Lobby Module 1, Section 2.",
  },
  settings: {
    eyebrow: "Preferences",
    title: "Settings",
    message: "Persistent game settings will move here in Lobby Module 1, Section 3.",
  },
  controls: {
    eyebrow: "Player guide",
    title: "Controls",
    message: "The full control reference will move here in Lobby Module 1, Section 3.",
  },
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

  public constructor(private readonly hud: LobbyHudElements) {
    this.hud.startMatchButton.addEventListener("click", this.handleStartMatch);
    this.hud.startTrainingButton.addEventListener("click", this.handleStartTraining);
    this.hud.settingsButton.addEventListener("click", this.handleSettings);
    this.hud.controlsButton.addEventListener("click", this.handleControls);
    this.hud.backButton.addEventListener("click", this.handleBack);
    this.render();
  }

  public dispose(): void {
    this.hud.startMatchButton.removeEventListener("click", this.handleStartMatch);
    this.hud.startTrainingButton.removeEventListener("click", this.handleStartTraining);
    this.hud.settingsButton.removeEventListener("click", this.handleSettings);
    this.hud.controlsButton.removeEventListener("click", this.handleControls);
    this.hud.backButton.removeEventListener("click", this.handleBack);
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
    this.setState("match-setup", this.hud.startMatchButton);
  };

  private readonly handleStartTraining = (): void => {
    this.setState("loading", this.hud.startTrainingButton, {
      eyebrow: "Training Ground",
      title: "Training selection",
      message: "Training Ground launch will be connected in Lobby Module 1, Section 2.",
    });
  };

  private readonly handleSettings = (): void => {
    this.setState("settings", this.hud.settingsButton);
  };

  private readonly handleControls = (): void => {
    this.setState("controls", this.hud.controlsButton);
  };

  private readonly handleBack = (): void => {
    const focusTarget = this.lastHomeTrigger;
    this.setState("home");
    focusTarget?.focus();
  };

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
    this.hud.detailPanel.hidden = this.state === "home";

    if (this.state === "home") {
      window.requestAnimationFrame(() => this.hud.startMatchButton.focus());
      return;
    }

    const copy = { ...PANEL_COPY[this.state], ...override };
    this.hud.detailEyebrow.textContent = copy.eyebrow;
    this.hud.detailTitle.textContent = copy.title;
    this.hud.detailMessage.textContent = copy.message;
    window.requestAnimationFrame(() => this.hud.backButton.focus());
  }
}
