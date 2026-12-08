import type { Vec3 } from "./crystal";
export type ExplorationScale = "cell" | "lattice" | "micro" | "macro";
export interface PlaneSettings {
  enabled: boolean;
  indices: Vec3;
  offset: number;
  opacity: number;
  intersections: boolean;
  compare: boolean;
  second: Vec3;
}
export interface DirectionSettings {
  enabled: boolean;
  indices: Vec3;
}
export interface MeasurementSettings {
  mode: "inspect" | "distance" | "angle";
  periodic: boolean;
  ids: (string | null)[];
  slot: number;
}
export const defaultPlane: PlaneSettings = {
  enabled: false,
  indices: [1, 1, 1],
  offset: 1,
  opacity: 0.35,
  intersections: true,
  compare: false,
  second: [1, 1, 0],
};
export const defaultDirection: DirectionSettings = {
  enabled: false,
  indices: [1, 0, 0],
};
export const defaultMeasurement: MeasurementSettings = {
  mode: "inspect",
  periodic: false,
  ids: [null, null, null],
  slot: 0,
};
