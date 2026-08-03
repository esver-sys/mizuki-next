"use client";

import React, { useCallback, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { siteConfig } from "@/config";

export interface HueWheelProps {
  value: number;
  onChange: (hue: number) => void;
  presets?: number[];
  className?: string;
}

const DEFAULT_PRESETS = [0, 30, 60, 120, 180, 220, 270, 320];

export function HueWheel({
  value,
  onChange,
  presets = DEFAULT_PRESETS,
  className = "",
}: HueWheelProps) {
  const wheelRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const calculateHue = useCallback(
    (clientX: number, clientY: number) => {
      if (!wheelRef.current) return;
      const rect = wheelRef.current.getBoundingClientRect();
      const dx = clientX - (rect.left + rect.width / 2);
      const dy = clientY - (rect.top + rect.height / 2);

      // 如果点击/点按位置在中心预览区（半径小于 45px），则不触发角度更改
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 45) return;

      let deg = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
      if (deg < 0) deg += 360;
      const newHue = Math.round(deg) % 360;
      onChange(newHue);
    },
    [onChange]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    calculateHue(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging && !e.buttons) return;
    calculateHue(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 1;
    let nextHue = value;

    switch (e.key) {
      case "ArrowRight":
      case "ArrowUp":
        nextHue = (value + step) % 360;
        break;
      case "ArrowLeft":
      case "ArrowDown":
        nextHue = (value - step + 360) % 360;
        break;
      case "PageUp":
        nextHue = (value + 30) % 360;
        break;
      case "PageDown":
        nextHue = (value - 30 + 360) % 360;
        break;
      case "Home":
        nextHue = 0;
        break;
      case "End":
        nextHue = 359;
        break;
      default:
        return;
    }
    e.preventDefault();
    onChange(nextHue);
  };

  const currentColorStyle = `oklch(0.7 0.14 ${value})`;

  // 计算游标在圆环轨道上的精确 (x, y) 坐标 (轨道的中心半径为 76px)
  const trackRadius = 76;
  const angleRad = ((value - 90) * Math.PI) / 180;
  const thumbX = Math.cos(angleRad) * trackRadius;
  const thumbY = Math.sin(angleRad) * trackRadius;

  return (
    <div className={`flex flex-col items-center gap-3 ${className}`}>
      {/* 环形调色盘主体 */}
      <div
        ref={wheelRef}
        role="slider"
        tabIndex={0}
        aria-label="Theme Hue Selector"
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={value}
        aria-valuetext={`${value}°`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        className="relative h-44 w-44 cursor-pointer touch-none rounded-full outline-none select-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
      >
        {/* 360 度 OKLCH 色相环 (Conic Gradient) */}
        <div
          className="absolute inset-0 rounded-full shadow-inner"
          style={{
            background: `conic-gradient(from 0deg, oklch(0.7 0.14 0), oklch(0.7 0.14 60), oklch(0.7 0.14 120), oklch(0.7 0.14 180), oklch(0.7 0.14 240), oklch(0.7 0.14 300), oklch(0.7 0.14 360))`,
          }}
        />

        {/* 中心圆环 preview 与重置区 */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-auto absolute inset-6 flex cursor-default flex-col items-center justify-center rounded-full bg-[var(--float-panel-bg)] shadow-md"
        >
          <div
            className="h-6 w-6 rounded-full border border-black/10 shadow-sm transition-colors duration-150"
            style={{ backgroundColor: currentColorStyle }}
          />
          <span className="mt-1 font-mono text-xs font-bold text-[var(--deep-text)]">{value}°</span>
          {value !== siteConfig.themeColor.hue && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange(siteConfig.themeColor.hue);
              }}
              title="Reset to default hue"
              className="btn-plain text-50 hover:text-100 mt-0.5 flex items-center justify-center rounded-full p-1 text-xs"
            >
              <RotateCcw size={12} />
            </button>
          )}
        </div>

        {/* 环形游标/指示点 (Thumb Handle) - 精确三角函数极坐标定位 */}
        <div
          className="pointer-events-none absolute top-1/2 left-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2"
          style={{
            left: `calc(50% + ${thumbX}px)`,
            top: `calc(50% + ${thumbY}px)`,
          }}
        >
          <div
            className={`h-5 w-5 rounded-full border-2 border-white shadow-md ring-1 ring-black/20 ${
              isDragging ? "scale-125" : "hover:scale-110"
            } transition-transform duration-150`}
            style={{ backgroundColor: currentColorStyle }}
          />
        </div>
      </div>

      {/* 常用预设颜色点行 */}
      {presets.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
          {presets.map((presetHue) => {
            const isActive = Math.abs(value - presetHue) < 3;
            return (
              <button
                key={presetHue}
                type="button"
                aria-label={`Select hue ${presetHue}°`}
                onClick={() => onChange(presetHue)}
                className={`h-5 w-5 rounded-full transition-all duration-150 ${
                  isActive
                    ? "scale-110 ring-2 ring-[var(--primary)] ring-offset-2"
                    : "opacity-80 hover:scale-110 hover:opacity-100"
                }`}
                style={{ backgroundColor: `oklch(0.7 0.14 ${presetHue})` }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
