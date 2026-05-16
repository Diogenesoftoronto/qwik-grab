import type {
  OverlayBounds,
  QwikGrabAPI,
  QwikGrabElementContext,
  QwikGrabOptions,
  QwikGrabState,
  SliderControl,
  TweakState,
} from "./types";

declare global {
  interface Window {
    __QWIK_GRAB__?: QwikGrabAPI;
    __QWIK_GRAB_DISABLED__?: boolean;
  }
}

const OVERLAY_ATTR = "data-qwik-grab";

export const defaultControls: SliderControl[] = [
  { id: "opacity", label: "Opacity", property: "opacity", min: 0.1, max: 1, step: 0.05, defaultValue: 1 },
  { id: "scale", label: "Scale", property: "transform", min: 0.5, max: 1.8, step: 0.05, defaultValue: 1, transform: (value) => `scale(${value})` },
  { id: "radius", label: "Radius", property: "border-radius", min: 0, max: 48, step: 1, unit: "px", defaultValue: 8 },
  { id: "padding", label: "Padding", property: "padding", min: 0, max: 64, step: 1, unit: "px", defaultValue: 16 },
  { id: "margin", label: "Margin", property: "margin", min: 0, max: 48, step: 1, unit: "px", defaultValue: 0 },
  { id: "rotate", label: "Rotate", property: "rotate", min: -20, max: 20, step: 1, unit: "deg", defaultValue: 0 },
  { id: "blur", label: "Blur", property: "filter", min: 0, max: 12, step: 0.5, defaultValue: 0, transform: (value) => `blur(${value}px)` },
  { id: "hue", label: "Hue", property: "filter", min: 0, max: 360, step: 1, defaultValue: 0, transform: (value) => `hue-rotate(${value}deg)` },
  { id: "x", label: "X", property: "translate", min: -120, max: 120, step: 1, unit: "px", defaultValue: 0 },
  { id: "y", label: "Y", property: "translate", min: -120, max: 120, step: 1, unit: "px", defaultValue: 0 },
];

const css = `
[data-qwik-grab-root] {
  position: fixed;
  inset: 0;
  z-index: 2147483647;
  pointer-events: none;
  font: 12px/1.4 ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  color: #111827;
}
[data-qwik-grab-box] {
  position: fixed;
  border: 2px solid #14b8a6;
  background: rgba(20, 184, 166, 0.12);
  box-shadow: 0 0 0 1px rgba(255,255,255,0.85), 0 10px 30px rgba(15, 23, 42, 0.18);
  transition: transform 90ms ease, width 90ms ease, height 90ms ease, opacity 90ms ease;
  pointer-events: none;
}
[data-qwik-grab-label], [data-qwik-grab-toolbar], [data-qwik-grab-panel] {
  position: fixed;
  pointer-events: auto;
  background: #ffffff;
  border: 1px solid #d1d5db;
  box-shadow: 0 14px 40px rgba(15, 23, 42, 0.18);
}
[data-qwik-grab-label] {
  padding: 5px 8px;
  border-radius: 6px;
  color: #0f172a;
  max-width: min(360px, calc(100vw - 24px));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
[data-qwik-grab-toolbar] {
  right: 16px;
  bottom: 16px;
  display: flex;
  gap: 6px;
  align-items: center;
  padding: 7px;
  border-radius: 8px;
}
[data-qwik-grab-toolbar] button, [data-qwik-grab-panel] button {
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #0f172a;
  border-radius: 6px;
  padding: 5px 8px;
  cursor: pointer;
  font: inherit;
}
[data-qwik-grab-toolbar] button[aria-pressed="true"] {
  background: #0f766e;
  color: white;
  border-color: #0f766e;
}
[data-qwik-grab-panel] {
  top: 16px;
  right: 16px;
  width: min(320px, calc(100vw - 32px));
  max-height: calc(100vh - 32px);
  overflow: auto;
  border-radius: 8px;
  padding: 12px;
}
[data-qwik-grab-panel] h2 {
  margin: 0 0 10px;
  font-size: 13px;
  font-weight: 650;
}
[data-qwik-grab-row] {
  display: grid;
  grid-template-columns: 78px 1fr 46px;
  gap: 8px;
  align-items: center;
  margin: 8px 0;
}
[data-qwik-grab-row] input {
  width: 100%;
}
[data-qwik-grab-code] {
  margin-top: 10px;
  padding: 8px;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  background: #f8fafc;
  color: #334155;
  white-space: pre-wrap;
  word-break: break-word;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
}
`;

const styleProperties = [
  "display",
  "position",
  "width",
  "height",
  "padding",
  "margin",
  "border-radius",
  "background-color",
  "color",
  "font-size",
  "font-weight",
  "line-height",
  "box-shadow",
  "transform",
];

const isBrowser = () => typeof window !== "undefined" && typeof document !== "undefined";

const isFromOverlay = (target: EventTarget | null): boolean =>
  target instanceof Element && Boolean(target.closest(`[${OVERLAY_ATTR}]`));

const escapeSelector = (value: string): string => {
  if (typeof CSS !== "undefined" && CSS.escape) return CSS.escape(value);
  return value.replace(/["\\#.:,[\]>+~*^$|=]/g, "\\$&");
};

export const createElementSelector = (element: Element): string | null => {
  if (element.id) return `#${escapeSelector(element.id)}`;
  const dataTest = element.getAttribute("data-testid") ?? element.getAttribute("data-test");
  if (dataTest) return `[data-testid="${escapeSelector(dataTest)}"]`;

  const parts: string[] = [];
  let current: Element | null = element;
  while (current && current !== document.body && parts.length < 4) {
    const tag = current.tagName.toLowerCase();
    const className = Array.from(current.classList).find((name) => !name.startsWith("qwik-"));
    let part = className ? `${tag}.${escapeSelector(className)}` : tag;
    const parent = current.parentElement;
    if (parent) {
      const siblings = Array.from(parent.children).filter((child) => child.tagName === current?.tagName);
      if (siblings.length > 1) {
        part += `:nth-of-type(${siblings.indexOf(current) + 1})`;
      }
    }
    parts.unshift(part);
    current = current.parentElement;
  }
  return parts.length > 0 ? parts.join(" > ") : null;
};

const getBounds = (element: Element): OverlayBounds => {
  const rect = element.getBoundingClientRect();
  const computed = window.getComputedStyle(element);
  return {
    x: rect.left,
    y: rect.top,
    width: rect.width,
    height: rect.height,
    borderRadius: computed.borderRadius,
  };
};

export const getElementContext = (element: Element): QwikGrabElementContext => {
  const computed = window.getComputedStyle(element);
  const styles = Object.fromEntries(styleProperties.map((property) => [property, computed.getPropertyValue(property)]));
  const qwikId = element.getAttribute("q:id") ?? element.getAttribute("q:key") ?? element.getAttribute("data-qwik-id");
  const componentName = element.getAttribute("data-component") ?? element.getAttribute("aria-label") ?? null;

  return {
    element,
    selector: createElementSelector(element),
    html: element.outerHTML,
    text: element.textContent?.trim() ?? "",
    tagName: element.tagName.toLowerCase(),
    qwikId,
    componentName,
    bounds: getBounds(element),
    styles,
  };
};

const formatContext = (context: QwikGrabElementContext): string => {
  const lines = [
    `Element: <${context.tagName}>`,
    context.componentName ? `Component: ${context.componentName}` : null,
    context.qwikId ? `Qwik id: ${context.qwikId}` : null,
    context.selector ? `Selector: ${context.selector}` : null,
    context.text ? `Text: ${context.text}` : null,
    "",
    "HTML:",
    context.html,
    "",
    "Computed styles:",
    ...Object.entries(context.styles).map(([key, value]) => `${key}: ${value};`),
  ];
  return lines.filter((line): line is string => line !== null).join("\n");
};

const copyText = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.append(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    textarea.remove();
    return ok;
  }
};

export const numberToCss = (control: SliderControl, value: number): string => {
  if (control.transform) return control.transform(value);
  return `${value}${control.unit ?? ""}`;
};

export const buildCssText = (selector: string | null, controls: SliderControl[], values: Record<string, number>): string => {
  const target = selector ?? "<selected-element>";
  const declarations = controls
    .filter((control) => values[control.id] !== control.defaultValue)
    .map((control) => `  ${control.property}: ${numberToCss(control, values[control.id] ?? control.defaultValue)};`);
  if (declarations.length === 0) return `${target} {\n  /* no slider changes */\n}`;
  return `${target} {\n${declarations.join("\n")}\n}`;
};

const applyTweaks = (element: HTMLElement, controls: SliderControl[], values: Record<string, number>): string => {
  const cssText = buildCssText(createElementSelector(element), controls, values);
  for (const control of controls) {
    const value = values[control.id] ?? control.defaultValue;
    const cssValue = numberToCss(control, value);
    if (value === control.defaultValue) {
      element.style.removeProperty(control.property);
    } else {
      element.style.setProperty(control.property, cssValue);
    }
  }
  return cssText;
};

const defaultOptions: Required<Pick<QwikGrabOptions, "enabled" | "copyOnSelect" | "showToolbar" | "showTweaks">> = {
  enabled: true,
  copyOnSelect: true,
  showToolbar: true,
  showTweaks: true,
};

export const init = (rawOptions: QwikGrabOptions = {}): QwikGrabAPI => {
  if (!isBrowser() || window.__QWIK_GRAB_DISABLED__) {
    return createNoopApi(rawOptions);
  }

  let options: QwikGrabOptions = { ...defaultOptions, ...rawOptions };
  let active = false;
  let enabled = options.enabled !== false;
  let targetElement: Element | null = null;
  let selectedElement: Element | null = null;
  let targetContext: QwikGrabElementContext | null = null;
  let tweakState: TweakState | null = null;
  let controls = options.controls ?? defaultControls;
  const cleanupFns: Array<() => void> = [];

  const style = document.createElement("style");
  style.setAttribute(OVERLAY_ATTR, "");
  style.textContent = css;
  document.head.append(style);

  const root = document.createElement("div");
  root.setAttribute(OVERLAY_ATTR, "");
  root.setAttribute("data-qwik-grab-root", "");
  root.hidden = !enabled;
  document.body.append(root);

  const box = document.createElement("div");
  box.setAttribute("data-qwik-grab-box", "");
  box.hidden = true;
  root.append(box);

  const label = document.createElement("div");
  label.setAttribute("data-qwik-grab-label", "");
  label.hidden = true;
  root.append(label);

  const toolbar = document.createElement("div");
  toolbar.setAttribute("data-qwik-grab-toolbar", "");
  toolbar.hidden = options.showToolbar === false;
  toolbar.innerHTML = `
    <button type="button" data-action="toggle" aria-pressed="false" title="Toggle Qwik Grab">Grab</button>
    <button type="button" data-action="copy" title="Copy selected element">Copy</button>
    <button type="button" data-action="clear" title="Clear selection">Clear</button>
  `;
  root.append(toolbar);

  const panel = document.createElement("div");
  panel.setAttribute("data-qwik-grab-panel", "");
  panel.hidden = true;
  root.append(panel);

  const renderTarget = () => {
    if (!active || !targetElement || !targetElement.isConnected) {
      box.hidden = true;
      label.hidden = true;
      return;
    }
    const bounds = getBounds(targetElement);
    box.hidden = false;
    box.style.transform = `translate(${bounds.x}px, ${bounds.y}px)`;
    box.style.width = `${bounds.width}px`;
    box.style.height = `${bounds.height}px`;
    box.style.borderRadius = bounds.borderRadius || "4px";

    const title = targetContext
      ? `${targetContext.componentName ?? targetContext.tagName}${targetContext.selector ? `  ${targetContext.selector}` : ""}`
      : targetElement.tagName.toLowerCase();
    label.hidden = false;
    label.textContent = title;
    label.style.left = `${Math.max(8, Math.min(bounds.x, window.innerWidth - 24))}px`;
    label.style.top = `${Math.max(8, bounds.y - 32)}px`;
  };

  const renderToolbar = () => {
    const toggle = toolbar.querySelector<HTMLButtonElement>('[data-action="toggle"]');
    if (toggle) {
      toggle.setAttribute("aria-pressed", active ? "true" : "false");
      toggle.textContent = active ? "Active" : "Grab";
    }
    toolbar.hidden = options.showToolbar === false;
  };

  const emitTweak = () => {
    if (!selectedElement || !(selectedElement instanceof HTMLElement)) return;
    const values = tweakState?.values ?? Object.fromEntries(controls.map((control) => [control.id, control.defaultValue]));
    const cssText = applyTweaks(selectedElement, controls, values);
    tweakState = {
      selector: createElementSelector(selectedElement),
      element: selectedElement,
      values,
      cssText,
    };
    options.onTweak?.(tweakState);
  };

  const renderPanel = () => {
    if (!options.showTweaks || !selectedElement || !(selectedElement instanceof HTMLElement)) {
      panel.hidden = true;
      return;
    }
    panel.hidden = false;
    const values = tweakState?.values ?? Object.fromEntries(controls.map((control) => [control.id, control.defaultValue]));
    const cssText = buildCssText(createElementSelector(selectedElement), controls, values);
    panel.innerHTML = `
      <h2>Tweak ${selectedElement.tagName.toLowerCase()}</h2>
      ${controls
        .map(
          (control) => `
            <label data-qwik-grab-row>
              <span>${control.label}</span>
              <input data-control="${control.id}" type="range" min="${control.min}" max="${control.max}" step="${control.step ?? 1}" value="${values[control.id] ?? control.defaultValue}" />
              <output>${values[control.id] ?? control.defaultValue}${control.unit ?? ""}</output>
            </label>
          `,
        )
        .join("")}
      <button type="button" data-action="copy-css">Copy CSS</button>
      <button type="button" data-action="reset">Reset</button>
      <pre data-qwik-grab-code>${cssText}</pre>
    `;
  };

  const setActive = (next: boolean) => {
    active = enabled && next;
    document.documentElement.toggleAttribute("data-qwik-grab-active", active);
    renderToolbar();
    renderTarget();
  };

  const setSelected = async (element: Element) => {
    selectedElement = element;
    targetElement = element;
    targetContext = getElementContext(element);
    tweakState = null;
    renderTarget();
    renderPanel();
    await options.onSelect?.(targetContext);
    if (options.copyOnSelect !== false) {
      await api.copyElement(element);
    }
  };

  const onMouseMove = (event: MouseEvent) => {
    if (!active || isFromOverlay(event.target)) return;
    const element = document.elementFromPoint(event.clientX, event.clientY);
    if (!element || element === document.documentElement || element === document.body || isFromOverlay(element)) return;
    targetElement = element;
    targetContext = getElementContext(element);
    renderTarget();
  };

  const onClick = (event: MouseEvent) => {
    if (!active || isFromOverlay(event.target) || !targetElement) return;
    event.preventDefault();
    event.stopPropagation();
    void setSelected(targetElement);
  };

  const matchesActivationKey = (event: KeyboardEvent): boolean => {
    const activationKey = options.activationKey ?? "Alt";
    return typeof activationKey === "function" ? activationKey(event) : event.key === activationKey || event.code === activationKey;
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (isFromOverlay(event.target)) return;
    if (matchesActivationKey(event)) {
      event.preventDefault();
      api.toggle();
    } else if (event.key === "Escape" && active) {
      api.deactivate();
    } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "c" && selectedElement) {
      void api.copyElement(selectedElement);
    }
  };

  const onToolbarClick = (event: MouseEvent) => {
    const button = (event.target as Element | null)?.closest<HTMLButtonElement>("button[data-action]");
    if (!button) return;
    const action = button.dataset.action;
    if (action === "toggle") api.toggle();
    if (action === "copy" && selectedElement) void api.copyElement(selectedElement);
    if (action === "clear") {
      selectedElement = null;
      tweakState = null;
      panel.hidden = true;
    }
  };

  const onPanelInput = (event: Event) => {
    const input = event.target as HTMLInputElement | null;
    if (!input?.dataset.control) return;
    const previous = tweakState?.values ?? Object.fromEntries(controls.map((control) => [control.id, control.defaultValue]));
    tweakState = {
      selector: selectedElement ? createElementSelector(selectedElement) : null,
      element: selectedElement,
      values: {
        ...previous,
        [input.dataset.control]: Number(input.value),
      },
      cssText: "",
    };
    emitTweak();
    renderPanel();
  };

  const onPanelClick = (event: MouseEvent) => {
    const button = (event.target as Element | null)?.closest<HTMLButtonElement>("button[data-action]");
    if (!button) return;
    if (button.dataset.action === "copy-css" && tweakState) {
      void copyText(tweakState.cssText);
    }
    if (button.dataset.action === "reset") {
      tweakState = {
        selector: selectedElement ? createElementSelector(selectedElement) : null,
        element: selectedElement,
        values: Object.fromEntries(controls.map((control) => [control.id, control.defaultValue])),
        cssText: "",
      };
      emitTweak();
      renderPanel();
    }
  };

  document.addEventListener("mousemove", onMouseMove, true);
  document.addEventListener("click", onClick, true);
  document.addEventListener("keydown", onKeyDown, true);
  toolbar.addEventListener("click", onToolbarClick);
  panel.addEventListener("input", onPanelInput);
  panel.addEventListener("click", onPanelClick);
  window.addEventListener("scroll", renderTarget, true);
  window.addEventListener("resize", renderTarget);

  cleanupFns.push(
    () => document.removeEventListener("mousemove", onMouseMove, true),
    () => document.removeEventListener("click", onClick, true),
    () => document.removeEventListener("keydown", onKeyDown, true),
    () => toolbar.removeEventListener("click", onToolbarClick),
    () => panel.removeEventListener("input", onPanelInput),
    () => panel.removeEventListener("click", onPanelClick),
    () => window.removeEventListener("scroll", renderTarget, true),
    () => window.removeEventListener("resize", renderTarget),
    () => root.remove(),
    () => style.remove(),
  );

  const api: QwikGrabAPI = {
    activate: () => setActive(true),
    deactivate: () => setActive(false),
    toggle: () => setActive(!active),
    isActive: () => active,
    isEnabled: () => enabled,
    setEnabled: (nextEnabled) => {
      enabled = nextEnabled;
      root.hidden = !enabled;
      if (!enabled) setActive(false);
    },
    getState: (): QwikGrabState => ({
      isActive: active,
      isEnabled: enabled,
      targetElement,
      selectedElement,
      targetContext,
      tweakState,
    }),
    getElementContext,
    copyElement: async (element) => {
      const context = getElementContext(element);
      const content = options.getContent ? await options.getContent(context) : formatContext(context);
      const ok = await copyText(content);
      options.onCopy?.(context, content, ok);
      return ok;
    },
    setOptions: (newOptions) => {
      options = { ...options, ...newOptions };
      controls = options.controls ?? defaultControls;
      renderToolbar();
      renderPanel();
    },
    dispose: () => {
      for (const cleanup of cleanupFns.splice(0)) cleanup();
      if (window.__QWIK_GRAB__ === api) delete window.__QWIK_GRAB__;
    },
  };

  renderToolbar();
  window.__QWIK_GRAB__ = api;
  window.dispatchEvent(new CustomEvent("qwik-grab:init", { detail: api }));
  return api;
};

const createNoopApi = (options: QwikGrabOptions): QwikGrabAPI => ({
  activate: () => undefined,
  deactivate: () => undefined,
  toggle: () => undefined,
  isActive: () => false,
  isEnabled: () => options.enabled !== false,
  setEnabled: () => undefined,
  getState: () => ({
    isActive: false,
    isEnabled: options.enabled !== false,
    targetElement: null,
    selectedElement: null,
    targetContext: null,
    tweakState: null,
  }),
  getElementContext: (element) => {
    if (!isBrowser()) {
      throw new Error("Qwik Grab element context is only available in the browser.");
    }
    return getElementContext(element);
  },
  copyElement: async () => false,
  setOptions: () => undefined,
  dispose: () => undefined,
});

export const getGlobalApi = (): QwikGrabAPI | null => {
  if (!isBrowser()) return null;
  return window.__QWIK_GRAB__ ?? null;
};
