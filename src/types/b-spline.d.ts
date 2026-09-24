declare module "b-spline" {
  export default function interpolate(
    t: number,
    degree: number,
    points: number[][],
    knots?: number[],
    weights?: number[],
    result?: number[]
  ): number[];
}
