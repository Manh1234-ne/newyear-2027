import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { FireworksEngine } from '../engine/fireworksEngine';
import type { FireworkShape, FireworkSoundCallbacks } from '../types';

export interface FireworksCanvasHandle {
  launchVolley: (count?: number, forcedShape?: FireworkShape) => void;
  triggerOpeningSalvo: () => void;
  triggerMidnightBarrage: () => void;
  celebrateWish: () => void;
  launchFountainFan: (centerNormX?: number, jets?: number) => void;
  spawnConfettiBurst: (count?: number) => void;
  setPreferredShape: (shape: FireworkShape) => void;
  setFestivalActive: (active: boolean) => void;
  setFinaleActive: (active: boolean) => void;
}

interface FireworksCanvasProps {
  preferredShape: FireworkShape;
  festivalActive: boolean;
  finaleActive: boolean;
  callbacks: FireworkSoundCallbacks;
}

export const FireworksCanvas = forwardRef<FireworksCanvasHandle, FireworksCanvasProps>(
  function FireworksCanvas({ preferredShape, festivalActive, finaleActive, callbacks }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const engineRef = useRef<FireworksEngine | null>(null);
    const callbacksRef = useRef<FireworkSoundCallbacks>(callbacks);
    callbacksRef.current = callbacks;

    useImperativeHandle(ref, () => ({
      launchVolley: (count, shape) => engineRef.current?.launchVolley(count, shape),
      triggerOpeningSalvo: () => engineRef.current?.triggerOpeningSalvo(),
      triggerMidnightBarrage: () => engineRef.current?.triggerMidnightBarrage(),
      celebrateWish: () => engineRef.current?.celebrateWish(),
      launchFountainFan: (x, jets) => engineRef.current?.launchFountainFan(x, jets),
      spawnConfettiBurst: (count) => engineRef.current?.spawnConfettiBurst(count),
      setPreferredShape: (shape) => engineRef.current?.setPreferredShape(shape),
      setFestivalActive: (active) => engineRef.current?.setFestivalActive(active),
      setFinaleActive: (active) => engineRef.current?.setFinaleActive(active),
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const engine = new FireworksEngine(canvas, {
        onLaunch: (intensity) => callbacksRef.current.onLaunch?.(intensity),
        onExplode: (intensity, isFinale) => callbacksRef.current.onExplode?.(intensity, isFinale),
        onShake: (amount) => callbacksRef.current.onShake?.(amount),
      });
      engineRef.current = engine;
      engine.setPreferredShape(preferredShape);
      engine.start();

      const handleResize = () => engine.resize();
      const resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(canvas);
      window.addEventListener('resize', handleResize);

      // Click/tap anywhere on window sky area (ignoring interactive UI elements)
      const handlePointerDown = (e: PointerEvent) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        const target = e.target as HTMLElement | null;
        if (
          target?.closest(
            'button, a, input, textarea, select, label, [role="dialog"], [data-ui-interactive]'
          )
        ) {
          return;
        }
        engine.launchAt(e.clientX, e.clientY);
      };
      window.addEventListener('pointerdown', handlePointerDown);

      return () => {
        resizeObserver.disconnect();
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('pointerdown', handlePointerDown);
        engine.destroy();
        engineRef.current = null;
      };
    }, []);

    useEffect(() => {
      engineRef.current?.setPreferredShape(preferredShape);
    }, [preferredShape]);

    useEffect(() => {
      engineRef.current?.setFestivalActive(festivalActive);
    }, [festivalActive]);

    useEffect(() => {
      engineRef.current?.setFinaleActive(finaleActive);
    }, [finaleActive]);

    return (
      <canvas
        ref={canvasRef}
        className="fixed inset-0 z-0 h-full w-full cursor-crosshair touch-manipulation"
        aria-label="Bầu trời pháo hoa 2027 tương tác – nhấn vào bất kỳ đâu để bắn pháo hoa"
      />
    );
  }
);
