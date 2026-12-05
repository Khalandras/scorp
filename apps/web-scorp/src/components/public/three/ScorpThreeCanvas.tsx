"use client";

import { Canvas, type CanvasProps } from "@react-three/fiber";
import type { ReactNode } from "react";
import { markScorpWebglFailed } from "@/lib/scorp-webgl-state";
import { useCapDpr, useCanvasFrameloop } from "@/lib/use-canvas-visibility";

type ScorpThreeCanvasProps = {
  children: ReactNode;
  className?: string;
  onGlError?: () => void;
} & Pick<CanvasProps, "camera" | "style">;

export function ScorpThreeCanvas({ children, className, onGlError, camera, style }: ScorpThreeCanvasProps) {
  const frameloop = useCanvasFrameloop();
  const dpr = useCapDpr();

  return (
    <Canvas
      className={className}
      style={style}
      dpr={dpr}
      frameloop={frameloop}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      onCreated={(state) => {
        if (!state.gl.domElement) {
          markScorpWebglFailed();
          onGlError?.();
        }
      }}
      camera={camera ?? { position: [0, 0, 4.2], fov: 42, near: 0.1, far: 20 }}
    >
      {children}
    </Canvas>
  );
}