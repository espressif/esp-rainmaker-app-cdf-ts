/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPCDFGroup } from "../src/entities/ESPCDFGroup";
import { ESPCDFNode } from "../src/entities/ESPCDFNode";
import { buildSnapshot, hydrateSnapshotIntoStore } from "../src/services/snapshot";
import type { ESPCDFSnapshot } from "../src/services/snapshot";
import { ESPCDF } from "../src/store/index";

const makeNode = (id: string, cloudTransport?: string): ESPCDFNode =>
  new ESPCDFNode({
    identifier: id,
    id,
    cloudTransport,
    operations: {} as any,
    _raw: null,
  });

const makeGroup = (nodeIds: string[]): ESPCDFGroup =>
  new ESPCDFGroup({
    identifier: "g1",
    id: "g1",
    name: "Home",
    nodeIds,
    nodeDetails: [],
    subGroups: [],
    operations: {} as any,
    _raw: null,
  } as any);

const makeStore = (): ESPCDF => new ESPCDF({ sdkAdaptorRegistry: {} as any } as any);

const roundTrip = (nodes: ESPCDFNode[]): ESPCDF => {
  const source = makeStore();
  source.nodeStore.setNodesList(nodes);
  source.groupStore.setGroupsList([makeGroup(nodes.map((n) => n.id))]);
  const snapshot = buildSnapshot(source, { adaptorId: "a", userId: "u" }) as ESPCDFSnapshot;
  const restored = makeStore();
  hydrateSnapshotIntoStore(restored, JSON.parse(JSON.stringify(snapshot)));
  return restored;
};

describe("ESPCDFNode cloudTransport", () => {
  it("constructor keeps cloudTransport", () => {
    expect(makeNode("n1", "sidewalk").cloudTransport).toEqual("sidewalk");
  });

  it("constructor leaves cloudTransport undefined when absent", () => {
    expect(makeNode("n1").cloudTransport).toBeUndefined();
  });

  it("adoptFrom copies cloudTransport from the incoming node", () => {
    const existing = makeNode("n1");
    existing.adoptFrom(makeNode("n1", "sidewalk"));
    expect(existing.cloudTransport).toEqual("sidewalk");
  });

  it("adoptFrom clears cloudTransport when the incoming node has none", () => {
    const existing = makeNode("n1", "sidewalk");
    existing.adoptFrom(makeNode("n1"));
    expect(existing.cloudTransport).toBeUndefined();
  });

  it("snapshot round trip keeps cloudTransport", () => {
    const restored = roundTrip([makeNode("n1", "sidewalk")]);
    expect(restored.nodeStore.getNodeById("n1")?.cloudTransport).toEqual("sidewalk");
  });

  it("snapshot round trip without cloudTransport leaves it undefined", () => {
    const restored = roundTrip([makeNode("n1")]);
    expect(restored.nodeStore.getNodeById("n1")?.cloudTransport).toBeUndefined();
  });

  const hydrateOld = (mutate: (node: Record<string, unknown>) => void): ESPCDF => {
    const source = makeStore();
    source.nodeStore.setNodesList([makeNode("n1", "sidewalk")]);
    source.groupStore.setGroupsList([makeGroup(["n1"])]);
    const snapshot = JSON.parse(
      JSON.stringify(buildSnapshot(source, { adaptorId: "a", userId: "u" }))
    );
    snapshot.nodes.forEach(mutate);
    const restored = makeStore();
    hydrateSnapshotIntoStore(restored, snapshot);
    return restored;
  };

  it("old snapshot without the field restores with cloudTransport undefined", () => {
    const restored = hydrateOld((n) => delete n.cloudTransport);
    expect(restored.nodeStore.getNodeById("n1")?.cloudTransport).toBeUndefined();
  });

  it("old snapshot with only capabilities restores without error and ignores it", () => {
    const restored = hydrateOld((n) => {
      delete n.cloudTransport;
      n.capabilities = ["sidewalk"];
    });
    const node = restored.nodeStore.getNodeById("n1") as any;
    expect(node.cloudTransport).toBeUndefined();
    expect(node.capabilities).toBeUndefined();
  });
});
