import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  RotateCw,
  Plus,
  Minus,
  Scan,
  Layers,
  Volume2,
  Sparkles,
  ChevronDown,
  Play,
  Pause,
} from "lucide-react";
import { getShape, SHAPES } from "@/data/shapes";
import { useApp } from "@/context/AppContext";
import {
  recordProgress,
  speakHD,
  speakBrowser,
  stopBrowserSpeech,
} from "@/lib/api";
import ShapeNet from "@/components/ShapeNet";
import { toast } from "sonner";

const AFRAME_SRC = "https://aframe.io/releases/1.5.0/aframe.min.js";
const ARJS_SRC =
  "https://cdn.jsdelivr.net/gh/AR-js-org/AR.js@3.4.5/aframe/build/aframe-ar.js";

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(s);
  });
}

function buildShapeHTML(shape, { wireframe, crossSection }) {
  const opacity = crossSection ? 0.35 : 1;
  const mat = `color: ${shape.color}; opacity: ${opacity}; transparent: true; side: double; metalness: 0.1; roughness: 0.6; wireframe: ${wireframe}`;
  let html = `<a-entity geometry="${shape.geometry}" material="${mat}"></a-entity>`;
  if (crossSection) {
    html += `<a-plane rotation="0 90 0" width="1.6" height="1.6" material="color: #111827; opacity: 0.9; side: double" position="0 0 0"></a-plane>`;
  }
  return html;
}

export default function ARViewer() {
  const { shapeId } = useParams();
  const navigate = useNavigate();
  const { mode, modeConfig } = useApp();

  const [shape, setShape] = useState(getShape(shapeId) || SHAPES[0]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(null);
  const [markerFound, setMarkerFound] = useState(false);

  const [wireframe, setWireframe] = useState(false);
  const [crossSection, setCrossSection] = useState(false);
  const [rotY, setRotY] = useState(0);
  const [scale, setScale] = useState(1);
  const [autoRotate, setAutoRotate] = useState(true);
  const [panelOpen, setPanelOpen] = useState(true);
  const [playing, setPlaying] = useState(false);

  const sceneMounted = useRef(false);

  // Load AR scripts + inject scene once
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await loadScript(AFRAME_SRC);
        await loadScript(ARJS_SRC);
        if (cancelled) return;
        if (!sceneMounted.current) {
          const holder = document.getElementById("ar-scene-holder");
          if (holder) {
            holder.innerHTML = `
              <a-scene embedded vr-mode-ui="enabled: false"
                arjs="sourceType: webcam; debugUIEnabled: false; detectionMode: mono; maxDetectionRate: 30;"
                renderer="antialias: true; alpha: true; precision: mediump;"
                style="width:100%;height:100%;position:absolute;top:0;left:0;">
                <a-entity light="type: ambient; intensity: 0.9"></a-entity>
                <a-entity light="type: directional; intensity: 0.6" position="1 2 1"></a-entity>
                <a-marker preset="hiro" id="ar-marker">
                  <a-entity id="shape-container" position="0 0.5 0"></a-entity>
                </a-marker>
                <a-entity camera></a-entity>
              </a-scene>`;
            sceneMounted.current = true;
          }
        }
        setReady(true);
      } catch (e) {
        setError("Could not load the AR engine. Check your connection and reload.");
      }
    })();
    return () => {
      cancelled = true;
      stopBrowserSpeech();
      // remove scene so camera is released
      const holder = document.getElementById("ar-scene-holder");
      if (holder) holder.innerHTML = "";
      sceneMounted.current = false;
    };
  }, []);

  // Attach marker events once ready
  useEffect(() => {
    if (!ready) return;
    const marker = document.getElementById("ar-marker");
    if (!marker) return;
    const onFound = () => setMarkerFound(true);
    const onLost = () => setMarkerFound(false);
    marker.addEventListener("markerFound", onFound);
    marker.addEventListener("markerLost", onLost);
    return () => {
      marker.removeEventListener("markerFound", onFound);
      marker.removeEventListener("markerLost", onLost);
    };
  }, [ready]);

  // Rebuild shape entity on shape / mode changes
  useEffect(() => {
    if (!ready) return;
    const c = document.getElementById("shape-container");
    if (c) c.innerHTML = buildShapeHTML(shape, { wireframe, crossSection });
    recordProgress(shape.id, mode);
  }, [ready, shape, wireframe, crossSection, mode]);

  // Apply rotation + scale
  useEffect(() => {
    if (!ready) return;
    const c = document.getElementById("shape-container");
    if (c) {
      c.setAttribute("rotation", `0 ${rotY} 0`);
      c.setAttribute("scale", `${scale} ${scale} ${scale}`);
    }
  }, [ready, rotY, scale]);

  // Auto-rotate loop
  useEffect(() => {
    if (!autoRotate) return;
    const t = setInterval(() => setRotY((r) => (r + 1.2) % 360), 40);
    return () => clearInterval(t);
  }, [autoRotate]);

  const listen = async () => {
    const text = `${shape.name}. ${shape.explanation[mode]}`;
    setPlaying(true);
    try {
      const audio = await speakHD(text, mode === "elementary" ? "coral" : "nova");
      audio.onended = () => setPlaying(false);
    } catch {
      speakBrowser(text);
      setPlaying(false);
    }
  };

  const stopListen = () => {
    stopBrowserSpeech();
    setPlaying(false);
  };

  if (error) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center bg-slate-900 text-white p-6 text-center">
        <p className="text-lg font-bold mb-4">{error}</p>
        <button
          onClick={() => navigate("/")}
          className="px-5 py-2.5 rounded-full bg-white text-slate-900 font-bold"
          data-testid="ar-error-back-btn"
        >
          Back to home
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 overflow-hidden bg-black" data-testid="ar-viewer">
      {/* AR scene mounts here */}
      <div id="ar-scene-holder" className="absolute inset-0 z-0" />

      {/* Loading overlay */}
      {!ready && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-900 text-white">
          <div className="h-12 w-12 rounded-full border-4 border-white/30 border-t-white animate-spin" />
          <p className="mt-4 font-semibold">Starting AR camera…</p>
          <p className="mt-1 text-sm text-white/60">Please allow camera access</p>
        </div>
      )}

      {/* Top bar */}
      <div className="absolute top-0 left-0 right-0 z-40 p-4 flex items-center justify-between">
        <button
          data-testid="ar-back-btn"
          onClick={() => navigate("/")}
          className="hud-glass h-11 w-11 rounded-full flex items-center justify-center"
        >
          <ArrowLeft size={20} />
        </button>

        {/* Shape selector */}
        <div className="hud-glass rounded-full px-2 py-1.5 flex items-center gap-1 max-w-[70%] overflow-x-auto no-scrollbar">
          {SHAPES.map((s) => (
            <button
              key={s.id}
              data-testid={`ar-select-${s.id}`}
              onClick={() => setShape(s)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                shape.id === s.id ? "text-white" : "text-slate-700"
              }`}
              style={shape.id === s.id ? { background: s.color } : {}}
            >
              {s.name.split(" ")[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Marker hint */}
      {ready && !markerFound && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 text-center pointer-events-none">
          <div className="hud-glass rounded-2xl px-5 py-4 max-w-xs">
            <Scan className="mx-auto mb-2" size={28} style={{ color: modeConfig.primary }} />
            <p className="font-bold text-shadow-hud">Point at the Hiro marker</p>
            <p className="text-xs text-slate-600 mt-1">
              The 3D shape will appear on top of the printed marker.
            </p>
          </div>
        </div>
      )}

      {/* Shape net (top-left) */}
      <div className="absolute left-4 top-20 z-30 hud-glass rounded-2xl p-2" data-testid="ar-shape-net">
        <p className="text-[10px] font-bold uppercase tracking-widest text-center text-slate-600 mb-1">
          Net
        </p>
        <ShapeNet shape={shape} size={92} />
      </div>

      {/* Info panel (right) */}
      <div className="absolute right-4 top-20 z-30 w-[168px]" data-testid="ar-info-panel">
        <div className="hud-glass rounded-2xl overflow-hidden">
          <button
            onClick={() => setPanelOpen((o) => !o)}
            className="w-full px-3 py-2.5 flex items-center justify-between"
            data-testid="ar-panel-toggle"
          >
            <span className="font-extrabold text-sm" style={{ color: shape.color }}>
              {shape.name}
            </span>
            <ChevronDown
              size={16}
              className={`transition-transform ${panelOpen ? "rotate-180" : ""}`}
            />
          </button>
          {panelOpen && (
            <div className="px-3 pb-3 space-y-2">
              <Stat label="Vertices" value={shape.vertices} color={shape.color} testid="stat-vertices" />
              <Stat label="Edges" value={shape.edges} color={shape.color} testid="stat-edges" />
              <Stat label="Faces" value={shape.faces} color={shape.color} testid="stat-faces" />
              <p className="text-[11px] leading-snug text-slate-700 pt-1">
                {shape.explanation[mode].slice(0, 120)}…
              </p>
              <button
                data-testid="ar-listen-btn"
                onClick={playing ? stopListen : listen}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-full text-white font-bold text-xs"
                style={{ background: shape.color }}
              >
                {playing ? <Pause size={14} /> : <Volume2 size={14} />}
                {playing ? "Stop" : "Narrate"}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom control dock */}
      <div className="absolute bottom-0 left-0 right-0 z-40 p-4">
        <div className="hud-glass rounded-3xl p-3 flex items-center justify-center gap-2 sm:gap-3 flex-wrap max-w-lg mx-auto">
          <DockBtn
            testid="ar-rotate-btn"
            active={autoRotate}
            onClick={() => setAutoRotate((a) => !a)}
            label={autoRotate ? "Rotating" : "Rotate"}
            color={modeConfig.primary}
          >
            {autoRotate ? <Pause size={20} /> : <Play size={20} />}
          </DockBtn>
          <DockBtn
            testid="ar-rotate-step-btn"
            onClick={() => setRotY((r) => (r + 30) % 360)}
            label="Turn"
            color={modeConfig.primary}
          >
            <RotateCw size={20} />
          </DockBtn>
          <DockBtn
            testid="ar-scale-up-btn"
            onClick={() => setScale((s) => Math.min(2.5, +(s + 0.2).toFixed(2)))}
            label="Bigger"
            color={modeConfig.primary}
          >
            <Plus size={20} />
          </DockBtn>
          <DockBtn
            testid="ar-scale-down-btn"
            onClick={() => setScale((s) => Math.max(0.4, +(s - 0.2).toFixed(2)))}
            label="Smaller"
            color={modeConfig.primary}
          >
            <Minus size={20} />
          </DockBtn>
          <DockBtn
            testid="ar-xray-btn"
            active={wireframe}
            onClick={() => setWireframe((w) => !w)}
            label="X-ray"
            color={modeConfig.primary}
          >
            <Scan size={20} />
          </DockBtn>
          <DockBtn
            testid="ar-crosssection-btn"
            active={crossSection}
            onClick={() => setCrossSection((c) => !c)}
            label="Slice"
            color={modeConfig.primary}
          >
            <Layers size={20} />
          </DockBtn>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, color, testid }) {
  return (
    <div className="flex items-center justify-between" data-testid={testid}>
      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
        {label}
      </span>
      <span className="text-lg font-black" style={{ color }}>
        {value}
      </span>
    </div>
  );
}

function DockBtn({ children, label, onClick, active, color, testid }) {
  return (
    <button
      data-testid={testid}
      onClick={onClick}
      className="flex flex-col items-center gap-1 transition-all duration-300 hover:scale-105"
    >
      <span
        className="h-12 w-12 rounded-full flex items-center justify-center border-2 transition-colors"
        style={
          active
            ? { background: color, color: "#fff", borderColor: color }
            : { background: "rgba(255,255,255,0.9)", color: "#111827", borderColor: "transparent" }
        }
      >
        {children}
      </span>
      <span className="text-[10px] font-bold text-slate-800 text-shadow-hud">{label}</span>
    </button>
  );
}
