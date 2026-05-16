# Qwik Grab

Qwik-first visual element grabber inspired by React Grab. It lets you activate an overlay, select live DOM elements, copy useful context, and tune common UI properties with slider controls.

```tsx
import { QwikGrab } from "qwik-grab";

export default component$(() => (
  <QwikGrab
    options={{
      activationKey: "Alt",
      onTweak: (state) => console.log(state.cssText),
    }}
  >
    <App />
  </QwikGrab>
));
```

## Features

- `init()` browser API for framework-agnostic use.
- `QwikGrab` component that starts the overlay after Qwik resumes in the browser.
- Element context copying: selector, HTML, text, Qwik id hints, and selected computed styles.
- Built-in tweak panel with sliders for opacity, scale, radius, padding, margin, rotate, blur, hue, and x/y translation.
- Custom slider controls through `options.controls`.

## Install

```bash
npm install qwik-grab
```

```bash
bun add qwik-grab
```

## Local Demo

```bash
pnpm install
pnpm dev
```

Press `Alt` or click the floating `Grab` button, hover an element, then click it to open the tweak sliders.

## Release Checks

```bash
pnpm typecheck
pnpm test
pnpm build
pnpm pack:check
```

`pnpm test` includes property tests for selector round-tripping and slider CSS generation.
