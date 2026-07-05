import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Box,
  Globe,
  Cylinder,
  Cone,
  Pyramid,
  Triangle,
  ScanLine,
  Volume2,
  VolumeX,
  Sparkles,
  CheckCircle2,
  X,
  Printer,
  BookOpen,
} from "lucide-react";
import { SHAPES } from "@/data/shapes";
import { useApp, MODES } from "@/context/AppContext";
import {
  fetchProgress,
  recordProgress,
  speakHD,
  speakBrowser,
  stopBrowserSpeech,
} from "@/lib/api";
import { toast } from "sonner";

const ICONS = {
  cube: Box,
  sphere: Globe,
  cylinder: Cylinder,
  cone: Cone,
  pyramid: Pyramid,
  prism: Triangle,
};

export default function Home() {
  const { mode, setMode, modeConfig } = useApp();
  const navigate = useNavigate();
  const [explored, setExplored] = useState([]);
  const [active, setActive] = useState(null); // shape for learn dialog

  const loadProgress = () =>
    fetchProgress()
      .then((d) => setExplored(d.explored_shapes || []))
      .catch(() => {});

  useEffect(() => {
    loadProgress();
  }, []);

  const isElem = mode === "elementary";

  return (
    <div className={`min-h-screen ${modeConfig.font} pb-16`}>
      {/* Header */}
      <header className="sticky top-0 z-40 hud-glass border-b border-black/5">
        <div className="max-w-6xl mx-auto px-5 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5" data-testid="app-logo">
            <div
              className="h-9 w-9 rounded-xl flex items-center justify-center text-white font-black"
              style={{ background: modeConfig.primary }}
            >
              G
            </div>
            <span className="font-outfit font-extrabold text-lg tracking-tight">
              GeoAR
            </span>
          </div>
          <ModeSwitcher mode={mode} setMode={setMode} />
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5">
        {/* Hero */}
        <section className="pt-10 pb-8 animate-float-in">
          <div className="flex items-center gap-2 mb-3">
            <span
              className="text-xs font-bold uppercase tracking-[0.2em] px-3 py-1 rounded-full"
              style={{ background: modeConfig.accent + "22", color: modeConfig.primary }}
            >
              {modeConfig.label} · {modeConfig.sub}
            </span>
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tighter max-w-3xl leading-[1.05]">
            Explore 3D geometry in{" "}
            <span style={{ color: modeConfig.primary }}>Augmented Reality</span>
          </h1>
          <p className="mt-4 text-base sm:text-lg text-muted-foreground max-w-2xl">
            {isElem
              ? "Point your phone at the marker and watch real 3D shapes pop out! Rotate them, peek inside, and learn as you play."
              : "Project geometric solids onto a printed marker, inspect vertices, edges and faces, toggle X-ray and cross-section views, and study each shape's net."}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              data-testid="hero-start-ar-btn"
              onClick={() => navigate(`/ar/${SHAPES[0].id}`)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-white font-bold text-base transition-all duration-300 hover:-translate-y-0.5 shadow-lg"
              style={{ background: modeConfig.primary }}
            >
              <ScanLine size={20} /> Launch AR Experience
            </button>
            <a
              data-testid="marker-download-link"
              href="https://raw.githubusercontent.com/AR-js-org/AR.js/master/data/images/hiro.png"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full font-semibold border-2 transition-all duration-300 hover:-translate-y-0.5"
              style={{ borderColor: modeConfig.primary + "40", color: modeConfig.primary }}
            >
              <Printer size={18} /> Print the Hiro marker
            </a>
          </div>
        </section>

        {/* Progress */}
        <section className="mb-8">
          <div
            className="rounded-3xl p-5 sm:p-6 flex items-center justify-between gap-4"
            style={{ background: modeConfig.primary + "0d", border: `1px solid ${modeConfig.primary}1f` }}
            data-testid="progress-card"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">
                Your progress
              </p>
              <p className="text-2xl font-extrabold mt-1">
                {explored.length} / {SHAPES.length} shapes explored
              </p>
            </div>
            <div className="flex -space-x-2">
              {SHAPES.map((s) => {
                const done = explored.includes(s.id);
                return (
                  <div
                    key={s.id}
                    className="h-10 w-10 rounded-full border-2 border-white flex items-center justify-center"
                    style={{ background: done ? s.color : "#E5E7EB" }}
                    title={s.name}
                  >
                    {done && <CheckCircle2 size={18} className="text-white" />}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Shape gallery */}
        <section>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-5">
            Shape library
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {SHAPES.map((shape, i) => {
              const Icon = ICONS[shape.id];
              const done = explored.includes(shape.id);
              return (
                <motion.div
                  key={shape.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                  data-testid={`shape-card-${shape.id}`}
                  className={`group bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
                    isElem
                      ? "rounded-3xl border-2 shadow-sm"
                      : "rounded-xl border shadow-sm"
                  }`}
                  style={{ borderColor: isElem ? shape.color + "33" : "#e5e7eb" }}
                >
                  <div className="flex items-start justify-between">
                    <div
                      className="h-14 w-14 rounded-2xl flex items-center justify-center"
                      style={{ background: shape.color + "1a", color: shape.color }}
                    >
                      <Icon size={30} strokeWidth={isElem ? 2 : 1.75} />
                    </div>
                    {done && (
                      <span
                        className="inline-flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full"
                        style={{ background: shape.color + "1a", color: shape.color }}
                      >
                        <CheckCircle2 size={13} /> Done
                      </span>
                    )}
                  </div>
                  <h3 className="mt-4 text-xl font-bold">{shape.name}</h3>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <Fact label="Vertices" value={shape.vertices} color={shape.color} />
                    <Fact label="Edges" value={shape.edges} color={shape.color} />
                    <Fact label="Faces" value={shape.faces} color={shape.color} />
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button
                      data-testid={`learn-btn-${shape.id}`}
                      onClick={() => setActive(shape)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full font-semibold text-sm border transition-colors hover:bg-muted"
                    >
                      <BookOpen size={16} /> Learn
                    </button>
                    <button
                      data-testid={`view-ar-btn-${shape.id}`}
                      onClick={() => navigate(`/ar/${shape.id}`)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full font-bold text-sm text-white transition-all hover:-translate-y-0.5"
                      style={{ background: shape.color }}
                    >
                      <ScanLine size={16} /> AR
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Marker help */}
        <section className="mt-10">
          <div className="rounded-2xl border bg-white p-5 sm:p-6">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <Sparkles size={18} style={{ color: modeConfig.primary }} /> How to use AR
            </h3>
            <ol className="mt-3 space-y-1.5 text-sm text-muted-foreground list-decimal list-inside">
              <li>Print (or open on another screen) the Hiro marker linked above.</li>
              <li>Tap “Launch AR Experience” and allow camera access.</li>
              <li>Point your phone at the marker — the 3D shape appears on top of it.</li>
              <li>Use the on-screen controls to rotate, scale, X-ray and slice the shape.</li>
            </ol>
          </div>
        </section>
      </main>

      <AnimatePresence>
        {active && (
          <LearnDialog
            shape={active}
            mode={mode}
            onClose={() => {
              stopBrowserSpeech();
              setActive(null);
            }}
            onExplored={async () => {
              await recordProgress(active.id, mode);
              loadProgress();
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function Fact({ label, value, color }) {
  return (
    <div className="rounded-xl py-2" style={{ background: color + "0d" }}>
      <div className="text-lg font-extrabold" style={{ color }}>
        {value}
      </div>
      <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
    </div>
  );
}

function ModeSwitcher({ mode, setMode }) {
  return (
    <div className="flex bg-muted rounded-full p-1" data-testid="mode-switcher">
      {Object.values(MODES).map((m) => (
        <button
          key={m.key}
          data-testid={`mode-btn-${m.key}`}
          onClick={() => setMode(m.key)}
          className={`px-3 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold transition-all duration-300 ${
            mode === m.key ? "text-white shadow" : "text-muted-foreground"
          }`}
          style={mode === m.key ? { background: m.primary } : {}}
        >
          {m.label}
        </button>
      ))}
    </div>
  );
}

function LearnDialog({ shape, mode, onClose, onExplored }) {
  const [playing, setPlaying] = useState(false);
  const text = shape.explanation[mode];
  const color = shape.color;

  useEffect(() => {
    onExplored();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const listenBrowser = () => {
    stopBrowserSpeech();
    speakBrowser(`${shape.name}. ${text}`);
  };

  const listenHD = async () => {
    setPlaying(true);
    try {
      const audio = await speakHD(`${shape.name}. ${text}`, mode === "elementary" ? "coral" : "nova");
      audio.onended = () => setPlaying(false);
    } catch (e) {
      toast.error("HD voice unavailable, using device voice.");
      listenBrowser();
      setPlaying(false);
    }
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      data-testid="learn-dialog"
    >
      <motion.div
        onClick={(e) => e.stopPropagation()}
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-6 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div
              className="h-12 w-12 rounded-2xl flex items-center justify-center text-white font-black text-xl"
              style={{ background: color }}
            >
              {shape.faces}
            </div>
            <div>
              <h3 className="text-2xl font-bold">{shape.name}</h3>
              <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
                {mode === "elementary" ? "Elementary" : "Middle School"} mode
              </p>
            </div>
          </div>
          <button data-testid="close-learn-btn" onClick={onClose} className="p-2 rounded-full hover:bg-muted">
            <X size={20} />
          </button>
        </div>

        <p className="mt-4 text-base leading-relaxed">{text}</p>

        <div className="mt-4 rounded-2xl p-3 text-sm" style={{ background: color + "12" }}>
          <span className="font-bold" style={{ color }}>Fun fact: </span>
          {shape.funFact}
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            data-testid="listen-browser-btn"
            onClick={listenBrowser}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full font-semibold border"
          >
            <Volume2 size={18} /> Listen
          </button>
          <button
            data-testid="listen-hd-btn"
            onClick={listenHD}
            disabled={playing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full font-bold text-white disabled:opacity-60"
            style={{ background: color }}
          >
            {playing ? <VolumeX size={18} /> : <Sparkles size={18} />}
            {playing ? "Speaking…" : "HD Voice"}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
