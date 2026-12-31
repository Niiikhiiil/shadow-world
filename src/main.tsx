import { createRoot } from "react-dom/client";
import { lazy, Suspense, useState } from "react";
import {
  Layers,
  Columns2,
  Box,
  ArrowUpRight,
  ArrowRight,
  Maximize,
  Grid2X2,
  Radio,
  ChevronLeft,
} from "lucide-react";
import "@fontsource/space-grotesk/latin-700.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "./styles/style.css";
import { Architect } from "./components/Architect";
const Explorer = lazy(async () => ({
  default: (await import("./components/Explorer")).Explorer,
}));
import { Model } from "./components/Model";
const modes = ["Split", "Architect", "Explorer"];
function App() {
  const [mode, set] = useState(modes.indexOf(location.hash.slice(1)));
  function open(i: number) {
    history.replaceState(
      null,
      "",
      location.pathname + (i < 0 ? "" : "#" + modes[i]),
    );
    set(i);
  }
  return (
    <main>
      <header className="flex items-center justify-between">
        <button
          className="brand flex items-center gap-3"
          onClick={() => open(-1)}
        >
          {mode < 0 ? (
            <Layers color="var(--cyan)" size={29} />
          ) : (
            <ChevronLeft />
          )}
          <span>SHADOW-WORLD</span>
        </button>
        {mode >= 0 && (
          <nav className="flex">
            {modes.map((s, i) => (
              <button
                key={s}
                onClick={() => open(i)}
                className={mode === i ? "active" : ""}
              >
                {s}
              </button>
            ))}
          </nav>
        )}
        <div className="flex items-center gap-6">
          <div className="status">
            <i />
            LOCAL SYNC
          </div>
          <button
            title="Toggle fullscreen"
            onClick={() =>
              document.fullscreenElement
                ? document.exitFullscreen()
                : document.documentElement.requestFullscreen?.()
            }
          >
            <Maximize size={18} />
          </button>
        </div>
      </header>
      {mode < 0 ? (
        <>
          <article>
            <Model />
            <div className="copy">
              <div className="eyebrow flex items-center gap-3">
                <b /> 3D SANDBOX GAME
              </div>
              <h1>
                SHADOW
                <br />
                <em>WORLD</em>
              </h1>
              <p>
                Draw a maze in 2D. Walk through it in 3D.
                <br />
                Play solo or team up across two browser tabs.
              </p>
              <div className="actions">
                {[Columns2, Grid2X2, Box].map((Icon, i) => (
                  <button key={i} onClick={() => open(i)}>
                    <Icon size={20} />
                    {
                      [
                        "Open Split-Screen Demo",
                        "Enter as Architect (2D)",
                        "Enter as Explorer (3D)",
                      ][i]
                    }
                    {i ? <ArrowUpRight size={18} /> : <ArrowRight size={20} />}
                  </button>
                ))}
              </div>
            </div>
          </article>
          <footer className="flex items-center justify-between">
            <span className="flex items-center gap-3">
              <Radio size={17} /> CROSS-TAB SYNC ENABLED
            </span>
            <a className="text-cyan-300 hover:underline" href="/guide/">
              HOW TO PLAY &#8599;
            </a>
          </footer>
        </>
      ) : (
        <div className="workspace">
          {mode !== 2 && <Architect />}
          {mode !== 1 && (
            <Suspense
              fallback={
                <section className="grid place-items-center">
                  Loading 3D world...
                </section>
              }
            >
              <Explorer />
            </Suspense>
          )}
        </div>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
