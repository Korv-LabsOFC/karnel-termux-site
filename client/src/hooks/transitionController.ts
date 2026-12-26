export interface TransitionController {
  cover(): Promise<void>;
  reveal(): Promise<void>;
}

export const NAVIGATION_EVENT = "karnel:navigation";

export const transitionControllerRef = {
  current: null as TransitionController | null,
};
