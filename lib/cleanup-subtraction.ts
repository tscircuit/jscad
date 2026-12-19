/// <reference path="./upstream-modifiers.d.ts" />
import insertTjunctions from "@jscad/modeling/src/operations/modifiers/insertTjunctions.js"
import type modeling from "@jscad/modeling"

/** Normalize floating-point boolean joins before native triangulation. */
export function cleanupSubtraction(
  kernel: typeof modeling,
  geometry: modeling.geometries.geom3.Geom3,
) {
  const { geom3 } = kernel.geometries
  if (!geometry.polygons.length) return geometry
  const source = structuredClone(geometry)
  const polygons = geom3.toPolygons(source)
  const extent = Math.max(...kernel.measurements.measureDimensions(source))
  if (!Number.isFinite(extent) || extent <= 0)
    throw new Error("Subtraction requires finite nonempty geometry")
  const epsilon = Math.max(extent * 1e-10, 1e-12)
  source.polygons = polygons.flatMap((polygon) => {
    const snapped: [number, number, number][] = []
    for (const point of polygon.vertices) {
      if (!point.every(Number.isFinite))
        throw new Error("Subtraction requires finite coordinates")
      const rounded = point.map(
        (value) => Math.round(value / epsilon) * epsilon,
      ) as [number, number, number]
      const previous = snapped.at(-1)
      if (
        previous &&
        previous[0] === rounded[0] &&
        previous[1] === rounded[1] &&
        previous[2] === rounded[2]
      ) {
        continue
      }
      snapped.push(rounded)
    }
    if (snapped.length > 1) {
      const first = snapped[0]!
      const last = snapped.at(-1)!
      if (
        first[0] === last[0] &&
        first[1] === last[1] &&
        first[2] === last[2]
      ) {
        snapped.pop()
      }
    }
    if (snapped.length < 3) return []
    return [{ ...polygon, vertices: snapped }]
  })
  if (!source.polygons.length) {
    const empty = geom3.create()
    return {
      ...geometry,
      polygons: empty.polygons,
      transforms: empty.transforms,
    }
  }
  // Reuse the pinned kernel's boundary insertion, but do not snap generated
  // centroids: upstream generalize can move those points off the source plane.
  const triangles = insertTjunctions(source.polygons).flatMap((polygon) => {
    if (polygon.vertices.length === 3) return [polygon]
    const center: [number, number, number] = [0, 0, 0]
    for (const point of polygon.vertices)
      for (let axis = 0; axis < 3; axis++)
        center[axis]! += point[axis]! / polygon.vertices.length
    return polygon.vertices.map((point, index) => {
      const triangle = kernel.geometries.poly3.create([
        center,
        point,
        polygon.vertices[(index + 1) % polygon.vertices.length]!,
      ])
      if (polygon.color) triangle.color = polygon.color
      return triangle
    })
  })
  const cleaned = geom3.create(triangles)
  // Keep symbol metadata and material/color properties from the native result.
  return {
    ...geometry,
    polygons: cleaned.polygons,
    transforms: cleaned.transforms,
  }
}
