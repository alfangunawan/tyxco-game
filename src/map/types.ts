export type P2 = [x: number, z: number]
export interface Building { id: number; name?: string; kind: string; levels: number; height: number; ring: P2[] }
export interface Road { id: number; kind: string; name?: string; width: number; line: P2[] }
export interface Water { id: number; name?: string; ring: P2[] }
export interface MapData { buildings: Building[]; roads: Road[]; water: Water[] }
