"use client";

import { useEffect, useRef, useState } from "react";

interface WaveformPoint {
  date: string;
  value: number;
}

interface WaveformProps {
  data: WaveformPoint[];
  predictionLength?: number; // Number of points at the end that represent the prediction
  height?: number;
  uncertaintyWidth?: number; // Magnitude of the shaded likely range band
  confidenceLabel?: string; // Friendly text description of prediction confidence
}

export default function Waveform({
  data,
  predictionLength = 7,
  height = 160,
  uncertaintyWidth = 15,
  confidenceLabel = "Strong signal reliability",
}: WaveformProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(300);

  useEffect(() => {
    if (!containerRef.current) return;
    const handleResize = () => {
      if (containerRef.current) {
        setWidth(containerRef.current.clientWidth);
      }
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  if (data.length === 0) return null;

  // Split into history and prediction arrays
  const historyPoints = data.slice(0, data.length - predictionLength);
  const predictionPoints = data.slice(data.length - predictionLength - 1); // overlap by 1 for continuous line

  // Min/Max bounds to map coords to SVG height
  const values = data.map((d) => d.value);
  const maxVal = Math.max(...values, 10) + uncertaintyWidth;
  const minVal = Math.max(0, Math.min(...values) - uncertaintyWidth);
  const valRange = maxVal - minVal || 1;

  const getSvgX = (index: number) => {
    return (index / (data.length - 1)) * width;
  };

  const getSvgY = (val: number) => {
    const relativeVal = (val - minVal) / valRange;
    return height - relativeVal * height * 0.8 - height * 0.1; // pad top & bottom 10%
  };

  // Generate SVG path definitions
  const generatePath = (points: WaveformPoint[], startIndex: number) => {
    return points
      .map((p, i) => {
        const x = getSvgX(startIndex + i);
        const y = getSvgY(p.value);
        return `${i === 0 ? "M" : "L"} ${x} ${y}`;
      })
      .join(" ");
  };

  const historyPath = generatePath(historyPoints, 0);
  const predictionPath = generatePath(predictionPoints, data.length - predictionLength - 1);

  // Generate bounding area/band for prediction uncertainty range
  const generateUncertaintyBand = () => {
    const topCoords: string[] = [];
    const bottomCoords: string[] = [];
    const startIndex = data.length - predictionLength - 1;

    predictionPoints.forEach((p, i) => {
      const idx = startIndex + i;
      const x = getSvgX(idx);
      
      // Calculate widening band over time (uncertainty increases further out)
      const expansionFactor = 0.5 + (i / (predictionPoints.length - 1)) * 1.5;
      const topY = getSvgY(p.value + uncertaintyWidth * expansionFactor);
      const bottomY = getSvgY(p.value - uncertaintyWidth * expansionFactor);

      topCoords.push(`${x},${topY}`);
      bottomCoords.unshift(`${x},${bottomY}`); // reverse to loop back around the polygon
    });

    return `M ${topCoords.join(" L ")} L ${bottomCoords.join(" L ")} Z`;
  };

  const uncertaintyBandPath = generateUncertaintyBand();

  return (
    <div ref={containerRef} className="w-full space-y-3">
      {/* Scope Grid Wrapper */}
      <div 
        style={{ height }}
        className="w-full border border-indigo-500/10 rounded-xl relative bg-[#07070c] overflow-hidden"
      >
        {/* Horizontal grid lines */}
        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-20 py-2">
          <div className="border-b border-indigo-500/10 w-full" />
          <div className="border-b border-indigo-500/20 w-full" />
          <div className="border-b border-indigo-500/10 w-full" />
        </div>

        {/* Oscilloscope SVG */}
        <svg width="100%" height="100%" className="absolute inset-0 z-10 overflow-visible">
          <defs>
            <linearGradient id="uncertaintyGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.02" />
              <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.12" />
            </linearGradient>
            <linearGradient id="historyGlow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* 1. Shaded Uncertainty Band */}
          {uncertaintyBandPath && (
            <path
              d={uncertaintyBandPath}
              fill="url(#uncertaintyGrad)"
              className="transition-all duration-300"
            />
          )}

          {/* 2. History Solid Line with Neon Glow */}
          {historyPath && (
            <>
              {/* Glow filter underlay */}
              <path
                d={historyPath}
                fill="none"
                stroke="#6366f1"
                strokeWidth="4"
                className="opacity-20 blur-[3px]"
              />
              {/* Core line */}
              <path
                d={historyPath}
                fill="none"
                stroke="#6366f1"
                strokeWidth="2"
                className="animate-waveform-draw"
                style={{
                  strokeDasharray: "1000",
                  strokeDashoffset: "0",
                }}
              />
            </>
          )}

          {/* 3. Prediction Dashed Line */}
          {predictionPath && (
            <>
              {/* Glow filter underlay */}
              <path
                d={predictionPath}
                fill="none"
                stroke="#8b5cf6"
                strokeWidth="3"
                strokeDasharray="4,4"
                className="opacity-15 blur-[2px]"
              />
              {/* Core line */}
              <path
                d={predictionPath}
                fill="none"
                stroke="#8b5cf6"
                strokeWidth="1.5"
                strokeDasharray="5,4"
                className="opacity-80"
              />
            </>
          )}
        </svg>

        {/* Console Chrome corner indicators */}
        <div className="absolute top-2 left-2 text-[8px] font-mono text-indigo-400/40">
          OSCILLOSCOPE_SCAN_09
        </div>
        <div className="absolute bottom-2 right-2 text-[8px] font-mono text-indigo-400/40 uppercase">
          {confidenceLabel}
        </div>
      </div>
    </div>
  );
}
