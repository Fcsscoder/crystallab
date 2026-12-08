import { create } from "zustand";
import type { Vec3 } from "../types/crystal";
import {
  defaultDirection,
  defaultMeasurement,
  defaultPlane,
} from "../types/exploration";
import type {
  ExplorationScale,
  PlaneSettings,
  DirectionSettings,
  MeasurementSettings,
} from "../types/exploration";
export type Model = "ball-stick" | "spheres" | "points" | "cutaway";
interface LabState {
  materialId: string;
  repeats: Vec3;
  model: Model;
  cell: boolean;
  bonds: boolean;
  axes: boolean;
  projection: "perspective" | "orthographic";
  selected: string | null;
  cameraVersion: number;
  preset: "iso" | "front" | "top";
  scale: ExplorationScale;
  plane: PlaneSettings;
  direction: DirectionSettings;
  measurement: MeasurementSettings;
  pickAtom: (id: string | null) => void;
  setMaterial: (id: string) => void;
  set: (
    patch: Partial<
      Omit<LabState, "set" | "setMaterial" | "resetCamera" | "pickAtom">
    >,
  ) => void;
  resetCamera: (preset?: LabState["preset"]) => void;
}
export const useLab = create<LabState>((set) => ({
  materialId: "copper",
  repeats: [1, 1, 1],
  model: "ball-stick",
  cell: true,
  bonds: true,
  axes: true,
  projection: "perspective",
  selected: null,
  cameraVersion: 0,
  preset: "iso",
  scale: "cell",
  plane: defaultPlane,
  direction: defaultDirection,
  measurement: defaultMeasurement,
  setMaterial: (materialId) =>
    set({ materialId, selected: null, measurement: { ...defaultMeasurement } }),
  pickAtom: (id) =>
    set((s) => {
      if (id === null || s.measurement.mode === "inspect")
        return { selected: id };
      const ids = [...s.measurement.ids];
      ids[s.measurement.slot] = id;
      return {
        selected: id,
        measurement: {
          ...s.measurement,
          ids,
          slot: Math.min(
            s.measurement.slot + 1,
            s.measurement.mode === "distance" ? 1 : 2,
          ),
        },
      };
    }),
  set: (patch) => set(patch),
  resetCamera: (preset = "iso") =>
    set((s) => ({ cameraVersion: s.cameraVersion + 1, preset })),
}));
