import { render } from "@builder.io/qwik";
import { component$, useSignal } from "@builder.io/qwik";
import { QwikGrab } from "qwik-grab";
import "./styles.css";

const App = component$(() => {
  const enabled = useSignal(true);

  return (
    <QwikGrab
      options={{
        enabled: enabled.value,
        activationKey: "Alt",
        onTweak: (state) => {
          console.log("[qwik-grab] tweak", state.cssText);
        },
      }}
    >
      <main class="shell">
        <nav class="topbar">
          <strong>Qwik Grab</strong>
          <label>
            <input
              type="checkbox"
              checked={enabled.value}
              onChange$={(_, target) => {
                enabled.value = target.checked;
              }}
            />
            Enabled
          </label>
        </nav>

        <section class="canvas">
          <article class="profile-card" data-component="ProfileCard">
            <div class="avatar">Q</div>
            <div>
              <h1>Inspect and tune Qwik UI</h1>
              <p>
                Press Alt or use the Grab button, hover an element, then click it. The panel opens
                sliders for common visual tweaks and can copy a CSS patch.
              </p>
              <div class="actions">
                <button>Primary action</button>
                <button class="secondary">Secondary</button>
              </div>
            </div>
          </article>

          <div class="grid">
            <button class="metric" data-component="MetricButton">
              <span>Revenue</span>
              <strong>$48.2k</strong>
            </button>
            <button class="metric accent" data-component="MetricButton">
              <span>Activation</span>
              <strong>62%</strong>
            </button>
            <button class="metric warm" data-component="MetricButton">
              <span>Latency</span>
              <strong>82ms</strong>
            </button>
          </div>
        </section>
      </main>
    </QwikGrab>
  );
});

render(document.getElementById("root") as HTMLElement, <App />);
