"use client";

import { createContext, useContext } from "react";

/**
 * Tempo em ms desde a entrada da tela, controlado pela exportação de vídeo.
 * `null` no player: as animações usam o relógio real.
 */
export const MotionClock = createContext<number | null>(null);

export const useMotionClock = () => useContext(MotionClock);
