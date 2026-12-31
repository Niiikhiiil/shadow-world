import { useState, useEffect } from "react";
import {
  Undo2,
  Redo2,
  Trash2,
  RotateCcw,
  ChevronDown,
  SlidersHorizontal,
  Radio,
  Check,
} from "lucide-react";
import { tools, drawTools, objects, colors, type Tool } from "../state/drawing";
import { undo, redo, canUndo, canRedo, edit, sample } from "../state/world";
export type Settings = {
  tool: Tool;
  color: string;
  height: number;
  snap: boolean;
};
export function Toolbox({
  settings,
  change,
}: {
  settings: Settings;
  change: (next: Partial<Settings>) => void;
}) {
  const [panel, show] = useState<"tools" | "settings" | null>(null);
  const { tool, color, height, snap } = settings;
  const Icon = tools[tool];
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") show(null);
      if (e.ctrlKey || e.metaKey) {
        if (e.key.toLowerCase() === "z") {
          e.preventDefault();
          e.shiftKey ? redo() : undo();
        }
        if (e.key.toLowerCase() === "y") {
          e.preventDefault();
          redo();
        }
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <>
      {panel && (
        <button
          aria-label="Close menu"
          className="dismiss"
          onClick={() => show(null)}
        />
      )}
      <div className="editorBar">
        <button
          className="choose"
          aria-label="Tools"
          aria-expanded={panel === "tools"}
          onClick={() => show(panel === "tools" ? null : "tools")}
        >
          <Icon size={17} />
          {tool}
          <ChevronDown size={14} />
        </button>
        <button
          title="Style and grid"
          aria-expanded={panel === "settings"}
          onClick={() => show(panel === "settings" ? null : "settings")}
        >
          <span style={{ background: color }} />
          <SlidersHorizontal size={16} />
        </button>
        <button
          title="Ping"
          className={tool === "Ping" ? "active" : ""}
          onClick={() => {
            change({ tool: "Ping" });
            show(null);
          }}
        >
          <Radio size={18} />
        </button>
        <button title="Undo" disabled={!canUndo()} onClick={undo}>
          <Undo2 size={18} />
        </button>
        <button title="Redo" disabled={!canRedo()} onClick={redo}>
          <Redo2 size={18} />
        </button>
      </div>
      {panel && (
        <div className="toolMenu">
          {panel === "tools" ? (
            <>
              {Object.entries({
                "Draw walls": drawTools,
                "Place objects": objects,
                "Edit & navigate": {
                  Move: tools.Move,
                  Erase: tools.Erase,
                  Pan: tools.Pan,
                },
              }).map(([name, group]) => (
                <div key={name}>
                  <h3>{name}</h3>
                  <div className="toolGrid">
                    {Object.entries(group).map(([label, Glyph]) => (
                      <button
                        key={label}
                        className={tool === label ? "active" : ""}
                        onClick={() => {
                          change({ tool: label as Tool });
                          show(null);
                        }}
                      >
                        <Glyph size={18} />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <div className="sceneActions">
                <button
                  onClick={() => {
                    edit(sample);
                    show(null);
                  }}
                >
                  <RotateCcw size={14} />
                  Sample
                </button>
                <button
                  onClick={() => {
                    edit({
                      walls: [],
                      gravityWells: [],
                      lights: [],
                      decor: [],
                    });
                    show(null);
                  }}
                >
                  <Trash2 size={14} />
                  Clear scene
                </button>
              </div>
            </>
          ) : (
            <>
              <h3>Wall & object color</h3>
              <div className="swatches">
                {Object.entries(colors).map(([name, value]) => (
                  <button
                    title={name}
                    key={name}
                    style={{ background: value }}
                    onClick={() => change({ color: value })}
                  >
                    {color === value && <Check size={17} />}
                  </button>
                ))}
              </div>
              <h3>Wall height</h3>
              <div className="toolGrid">
                {[1, 3, 5, 8].map((n) => (
                  <button
                    key={n}
                    className={height === n ? "active" : ""}
                    onClick={() => change({ height: n })}
                  >
                    {n} m
                  </button>
                ))}
              </div>
              <button
                className="snap"
                aria-pressed={snap}
                onClick={() => change({ snap: !snap })}
              >
                Snap to grid <strong>{snap ? "On" : "Off"}</strong>
              </button>
              <button className="done" onClick={() => show(null)}>
                Done
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}
