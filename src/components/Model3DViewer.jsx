import { useState, useEffect } from "react";

/**
 * Interactive 3D Model Viewer powered by Google <model-viewer>
 * Supports native GLB binary format, custom camera controls, lazy loading, and fallback posters.
 */
export default function Model3DViewer({
  modelUrl,
  posterUrl,
  alt = "3D Architectural Model",
  className = "w-full h-[500px]",
}) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    // Dynamically load @google/model-viewer custom element
    import("@google/model-viewer")
      .then(() => setIsLoaded(true))
      .catch((err) => {
        console.error("Failed to load @google/model-viewer element:", err);
        setLoadError("Could not load 3D engine.");
      });
  }, []);

  if (loadError) {
    return (
      <div className={`flex flex-col items-center justify-center bg-stone-900 border border-stone-800 rounded-xl p-8 text-center ${className}`}>
        <p className="text-stone-400 text-sm mb-2">{loadError}</p>
        {posterUrl && (
          <img src={posterUrl} alt={alt} className="max-h-64 object-contain rounded-lg opacity-80" />
        )}
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className={`flex flex-col items-center justify-center bg-stone-950 border border-stone-900 rounded-xl ${className}`}>
        <div className="w-8 h-8 border-2 border-stone-600 border-t-amber-500 rounded-full animate-spin mb-3" />
        <span className="text-xs uppercase tracking-widest text-stone-500 font-mono">Initializing 3D Viewer...</span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden rounded-xl border border-stone-800/80 bg-stone-950 shadow-2xl ${className}`}>
      <model-viewer
        src={modelUrl}
        poster={posterUrl || undefined}
        alt={alt}
        camera-controls
        auto-rotate
        shadow-intensity="1.5"
        shadow-softness="0.8"
        exposure="1.0"
        interaction-prompt="auto"
        touch-action="pan-y"
        loading="lazy"
        reveal="auto"
        style={{ width: "100%", height: "100%", backgroundColor: "#0a0a0a" }}
      >
        <div slot="poster" className="absolute inset-0 flex items-center justify-center bg-stone-950">
          {posterUrl ? (
            <img src={posterUrl} alt={alt} className="w-full h-full object-cover" />
          ) : (
            <div className="flex flex-col items-center">
              <div className="w-10 h-10 border-2 border-stone-700 border-t-amber-400 rounded-full animate-spin mb-4" />
              <span className="text-xs uppercase tracking-widest text-stone-400 font-mono">Loading 3D Spatial Model...</span>
            </div>
          )}
        </div>
      </model-viewer>

      {/* Floating Spatial Badge */}
      <div className="absolute top-4 left-4 z-10 pointer-events-none flex items-center gap-2 bg-stone-900/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-stone-700/50 text-[11px] font-mono text-stone-300">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        <span>NATIVE 3D GLB • INTERACTIVE</span>
      </div>
    </div>
  );
}
