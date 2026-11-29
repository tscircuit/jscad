import { test } from "bun:test"
import upstream from "@jscad/modeling"
import { geom3ToIndexedMesh } from "../lib"
import { meshToGeom3 } from "./fixtures/assert-indexed-mesh"

test("geom3ToIndexedMesh splits oblique T-junctions shifted past endpoint axis bounds", () => {
  const solid = upstream.geometries.geom3.fromPoints([
    [
      [0.004, 0, 0],
      [0, 0.004, 0.004],
      [0, 400, 0],
    ],
    [
      [0, 0.004, 0.004],
      [400, 399, 399],
      [0, 400, 0],
    ],
    [
      [400, 399, 399],
      [0.004, 0, 0],
      [100, 100, -400],
    ],
    [
      [0, 400, 0],
      [400, 399, 399],
      [100, 100, -400],
    ],
    [
      [0.004, 0, 0],
      [0, 400, 0],
      [100, 100, -400],
    ],
  ])

  meshToGeom3(geom3ToIndexedMesh(solid))
})
