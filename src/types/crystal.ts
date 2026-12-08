export type Vec3 = [number, number, number];
export type Lattice = [Vec3, Vec3, Vec3];
export type Element = "Fe" | "Cu" | "Mg" | "C" | "Si" | "O";
export interface Site {
  element: Element;
  fractional: Vec3;
}
export interface Atom extends Site {
  id: string;
  position: Vec3;
  siteIndex: number;
}
export interface Reference {
  title: string;
  url: string;
  detail: string;
}
export interface Material {
  id: string;
  name: string;
  formula: string;
  category: "Metal" | "Carbono" | "Cerâmica";
  structure: string;
  short: string;
  system: string;
  bravais: string;
  spaceGroup: string;
  parameters: {
    a: number;
    b: number;
    c: number;
    alpha: number;
    beta: number;
    gamma: number;
  };
  lattice: Lattice;
  basis: Site[];
  cellDescription: string;
  conditions: string;
  color: string;
  description: string;
  bonding: string;
  coordination: string;
  packing: "bcc" | "fcc" | "hcp" | null;
  bondCutoff: number | null;
  references: Reference[];
}
