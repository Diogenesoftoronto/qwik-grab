export interface Position {
  x: number;
  y: number;
}

export interface OverlayBounds {
  x: number;
  y: number;
  width: number;
  height: number;
  borderRadius: string;
}

export interface QwikGrabElementContext {
  element: Element;
  selector: string | null;
  html: string;
  text: string;
  tagName: string;
  qwikId: string | null;
  componentName: string | null;
  bounds: OverlayBounds;
  styles: Record<string, string>;
}

export interface SliderControl {
  id: string;
  label: string;
  property: string;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  defaultValue: number;
  transform?: (value: number) => string;
}

export interface TweakState {
  selector: string | null;
  element: Element | null;
  values: Record<string, number>;
  cssText: string;
}

export interface QwikGrabState {
  isActive: boolean;
  isEnabled: boolean;
  targetElement: Element | null;
  selectedElement: Element | null;
  targetContext: QwikGrabElementContext | null;
  tweakState: TweakState | null;
}

export type ActivationKey = string | ((event: KeyboardEvent) => boolean);

export interface QwikGrabOptions {
  enabled?: boolean;
  activationKey?: ActivationKey;
  copyOnSelect?: boolean;
  showToolbar?: boolean;
  showTweaks?: boolean;
  controls?: SliderControl[];
  getContent?: (context: QwikGrabElementContext) => string | Promise<string>;
  onSelect?: (context: QwikGrabElementContext) => void | Promise<void>;
  onCopy?: (context: QwikGrabElementContext, content: string, ok: boolean) => void;
  onTweak?: (state: TweakState) => void;
}

export interface QwikGrabAPI {
  activate: () => void;
  deactivate: () => void;
  toggle: () => void;
  isActive: () => boolean;
  isEnabled: () => boolean;
  setEnabled: (enabled: boolean) => void;
  getState: () => QwikGrabState;
  getElementContext: (element: Element) => QwikGrabElementContext;
  copyElement: (element: Element) => Promise<boolean>;
  setOptions: (options: Partial<QwikGrabOptions>) => void;
  dispose: () => void;
}
