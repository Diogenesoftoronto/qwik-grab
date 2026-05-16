import { component$, Slot, useVisibleTask$ } from "@builder.io/qwik";
import { getGlobalApi, init } from "./core";
import type { QwikGrabOptions } from "./types";

export interface QwikGrabProps {
  options?: QwikGrabOptions;
}

export const QwikGrab = component$<QwikGrabProps>(({ options }) => {
  useVisibleTask$(({ cleanup }) => {
    const api = getGlobalApi() ?? init(options);
    if (options) api.setOptions(options);
    cleanup(() => api.dispose());
  });

  return <Slot />;
});

export interface QwikGrabTweaksProps {
  controls?: QwikGrabOptions["controls"];
}

export const QwikGrabTweaks = component$<QwikGrabTweaksProps>(({ controls }) => {
  useVisibleTask$(({ cleanup }) => {
    const api = getGlobalApi() ?? init({ controls, showTweaks: true });
    api.setOptions({ controls, showTweaks: true });
    cleanup(() => undefined);
  });

  return null;
});
