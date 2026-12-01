/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ESPCDFNode } from "../entities/ESPCDFNode";
import type { ESPCDFSnapshotNode } from "../services/snapshot";
import type { ESPCDFStorageAdapterInterface } from "./storage";

/**
 * Disk snapshot of the home tree, supplied through `initCDF({ snapshot })`.
 * Saved whenever the tree changes, restored on cold start so the first screen
 * paints before the network answers. Off when omitted.
 */
export interface ESPCDFSnapshotConfig {
  /** Where the snapshot JSON is kept (the app's AsyncStorage adapter). */
  storage: ESPCDFStorageAdapterInterface;
  /** Snapshots older than this are ignored on restore. */
  maxAgeMs: number;
  /**
   * Quiet time after a store change before the snapshot is written, so a burst of
   * changes (a sync, a run of param updates) costs one write. Default 1.5 s.
   */
  persistDelayMs?: number;
  /** Storage key prefix. Default `espcdf.snapshot`. */
  keyPrefix?: string;
  /** How a snapshot is restored; see {@link ESPCDFSnapshotOptions}. */
  options?: ESPCDFSnapshotOptions;
}

/** How a snapshot is restored, passed as `snapshot.options`. */
export interface ESPCDFSnapshotOptions {
  /** How long a restored entity waits for the first live sync before an operation fails. Default 15 s. */
  liveTimeoutMs?: number;
  /**
   * Builds a live node for a node saved in the snapshot, so it can be
   * controlled before the first live sync (for example over BLE with no
   * internet). Called once per saved node on restore. Return `undefined` to
   * keep the default: a node whose operations wait for the first live sync.
   * A node returned here is replaced by the next live sync like any other.
   */
  restoreNode?: (node: ESPCDFSnapshotNode) => ESPCDFNode | undefined;
}
