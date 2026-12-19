import { expect, test } from "bun:test"
import upstream from "@jscad/modeling"
import jscad, { withReferences } from "../lib"
import { snapshotSvg } from "./fixtures/snapshot"

test("ordinary upstream geometry and variadic operations remain compatible", async () => {
  expect(withReferences(upstream)).toBe(jscad)
  const build = (k: typeof upstream) =>
    k.transforms.translate(
      [2, 4, 6],
      k.extrusions.extrudeLinear(
        { height: 8 },
        k.booleans.subtract(
          k.primitives.rectangle({ size: [20, 14] }),
          k.primitives.circle({ radius: 3, segments: 32 }),
        ),
      ),
    )
  const result = build(jscad)
  expect(result).toEqual(build(upstream))
  upstream.geometries.geom3.validate(result)
  expect(jscad.transforms.translate([1, 2, 3], [result, result])).toEqual(
    upstream.transforms.translate([1, 2, 3], [result, result]),
  )
  // Per-object variadic operations must isolate references per input geometry
  // instead of cross-contaminating or rejecting matching names on separate shapes.
  const rectA = jscad.references.name(
    "profile",
    jscad.primitives.rectangle({ size: [4, 2] }),
  )
  const circleB = jscad.references.name(
    "profile",
    jscad.primitives.circle({ radius: 2 }),
  )
  const [coloredA, coloredB] = jscad.colors.colorize(
    [1, 0, 0, 1],
    rectA,
    circleB,
  )
  expect(jscad.references.list(coloredA!)).toEqual(["profile"])
  expect(jscad.references.list(coloredB!)).toEqual(["profile"])
  expect(jscad.references.get(coloredA!, "profile").geometry).not.toEqual(
    jscad.references.get(coloredB!, "profile").geometry,
  )
  const [generalizedA, generalizedB] = (
    jscad.modifiers.generalize as unknown as (
      options: { snap?: boolean },
      ...objects: (typeof rectA)[]
    ) => [typeof rectA, typeof circleB]
  )({ snap: true }, rectA, circleB)
  expect(jscad.references.list(generalizedA)).toEqual(["profile"])
  expect(jscad.references.list(generalizedB)).toEqual(["profile"])
  const [offsetA, offsetB] = jscad.expansions.offset(
    { delta: 0.5 },
    rectA,
    circleB,
  ) as unknown as [typeof rectA, typeof circleB]
  expect(jscad.references.list(offsetA)).toEqual(["profile"])
  expect(jscad.references.list(offsetB)).toEqual(["profile"])
  const namedX = jscad.references.name(
    "onlyA",
    jscad.primitives.rectangle({ size: [4, 2] }),
  )
  const namedY = jscad.references.name(
    "onlyB",
    jscad.primitives.circle({ radius: 2 }),
  )
  const [coloredX, coloredY] = jscad.colors.colorize(
    [0, 1, 0, 1],
    namedX,
    namedY,
  )
  expect(jscad.references.list(coloredX!)).toEqual(["onlyA"])
  expect(jscad.references.list(coloredY!)).toEqual(["onlyB"])
  const [scissionX, scissionY] = jscad.booleans.scission(
    jscad.extrusions.extrudeLinear({ height: 2 }, namedX),
    jscad.extrusions.extrudeLinear({ height: 2 }, namedY),
  ) as unknown as [
    upstream.geometries.geom3.Geom3[],
    upstream.geometries.geom3.Geom3[],
  ]
  expect(jscad.references.list(scissionX[0]!)).toEqual(["onlyA"])
  expect(jscad.references.list(scissionY[0]!)).toEqual(["onlyB"])
  expect(await snapshotSvg(result)).toMatchSvgSnapshot(import.meta.path)
}, 30_000)
