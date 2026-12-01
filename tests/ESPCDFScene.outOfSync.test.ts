/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPCDFScene } from "../src/entities/ESPCDFScene";
import { ESPCDFSceneInterface } from "../src/types";

const makeScene = (overrides: Partial<ESPCDFSceneInterface> = {}) =>
  new ESPCDFScene({
    id: "scene1",
    name: "Evening",
    nodes: ["node1", "node2"],
    actions: {},
    operations: {} as any,
    _raw: {},
    ...overrides,
  });

describe("ESPCDFScene out-of-sync metadata", () => {
  it("defaults outOfSyncMeta to an empty object", () => {
    expect(makeScene().outOfSyncMeta).toEqual({});
  });

  it("keeps outOfSyncMeta passed in the scene data", () => {
    const scene = makeScene({ outOfSyncMeta: { node2: { nodes: ["node1"] } } });
    expect(scene.getOutOfSyncMeta("node2")).toEqual({ nodes: ["node1"] });
    expect(scene.getOutOfSyncMeta("node1")).toBeUndefined();
  });

  it("adds, removes and clears entries per node", () => {
    const scene = makeScene();
    scene.addOutOfSyncMeta("node1", true);
    scene.addOutOfSyncMeta("node2", { reason: "out-of-range" });
    expect(scene.getOutOfSyncMeta("node1")).toBe(true);
    expect(Object.keys(scene.outOfSyncMeta!)).toEqual(["node1", "node2"]);

    scene.removeOutOfSyncMeta("node1");
    expect(scene.getOutOfSyncMeta("node1")).toBeUndefined();
    expect(scene.getOutOfSyncMeta("node2")).toEqual({ reason: "out-of-range" });

    scene.clearOutOfSyncMeta();
    expect(scene.outOfSyncMeta).toEqual({});
  });

  it("recreates the map if it was unset", () => {
    const scene = makeScene();
    scene.outOfSyncMeta = undefined;
    expect(scene.getOutOfSyncMeta("node1")).toBeUndefined();
    scene.removeOutOfSyncMeta("node1");
    scene.addOutOfSyncMeta("node1", 1);
    expect(scene.outOfSyncMeta).toEqual({ node1: 1 });
  });
});
