export type Settings = {
  transparent: boolean;
  scale: 1 | 2 | 3;
  roughness: number;
  stroke: number;
};
export type RenderInput = Settings & { source: string };
export type Result = { svg: string; png: string; ms: number };
export type Failure = { error: string; line?: number };
export type Example = { name: string; source: string };
export const maxBytes = 32768;
