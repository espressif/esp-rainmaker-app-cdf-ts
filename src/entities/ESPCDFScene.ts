/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ESPCDFAPIResponse,
  ESPCDFSceneOperationType,
  ESPCDFSceneInterface,
  ESPCDFSceneOperation,
  ESPCDFSceneEditInput,
} from "../types";
import {
  ESPCDFOperationEventEmitter,
  ESPCDFOperationListener,
} from "../utils/OperationEventEmitter";

export class ESPCDFScene implements ESPCDFSceneInterface {
  id: string;
  name: string;
  info?: string;
  nodes: string[];
  actions: {
    [key: string]: {
      [key: string]: any;
    };
  };
  devicesCount: number;
  operations: ESPCDFSceneOperation;
  adaptorIdentifier?: string; // Adaptor identifier from the node used to create the scene
  outOfSyncMeta?: Record<string, any>;
  _raw: any;
  readonly events: ESPCDFOperationEventEmitter<
    ESPCDFScene,
    ESPCDFSceneOperationType
  >;

  constructor(sceneData: ESPCDFSceneInterface) {
    // Validate required scene properties
    if (!sceneData.id || !sceneData.name) {
      throw new Error("Scene must have both id and name");
    }

    this.id = sceneData.id;
    this.name = sceneData.name;
    this.info = sceneData.info;
    this.nodes = sceneData.nodes || [];
    this.actions = sceneData.actions || {};
    this.devicesCount = sceneData.devicesCount || 0;
    this.adaptorIdentifier = sceneData.adaptorIdentifier;
    this.outOfSyncMeta = sceneData.outOfSyncMeta || {};
    this._raw = sceneData._raw || sceneData;
    this.events = new ESPCDFOperationEventEmitter<
      ESPCDFScene,
      ESPCDFSceneOperationType
    >();
    this.operations = sceneData.operations;
  }

  /**
   * Subscribe to all operation events
   * @param listener - The callback function to register
   * @returns Unsubscribe function
   */
  subscribe(
    listener: ESPCDFOperationListener<ESPCDFScene, ESPCDFSceneOperationType>
  ): () => void {
    return this.events.subscribe(listener);
  }

  /**
   * Remove all listeners and clean up
   */
  dispose(): void {
    this.events.dispose();
  }

  /**
   * Internal method to emit callbacks after operations
   */
  private emit(
    operation: ESPCDFSceneOperationType,
    success: boolean,
    data?: any,
    error?: any
  ): void {
    this.events.emit(this, operation, success, data, error);
  }

  /**
   * Wraps an operation with consistent event emission logic
   */
  private async runAndEmit<T>(
    operation: ESPCDFSceneOperationType,
    execute: () => Promise<T>,
    getData?: (result: T) => unknown
  ): Promise<T> {
    let succeeded = false;
    let result!: T;
    let error: unknown;

    try {
      result = await execute();
      succeeded = true;
      return result;
    } catch (e) {
      error = e;
      throw e;
    } finally {
      this.emit(
        operation,
        succeeded,
        succeeded ? getData?.(result) : undefined,
        error
      );
    }
  }

  async add(): Promise<ESPCDFAPIResponse> {
    return this.runAndEmit("add", () => this.operations.add(), (result) => result);
  }

  async edit(data: ESPCDFSceneEditInput): Promise<ESPCDFAPIResponse> {
    return this.runAndEmit("edit", () => this.operations.edit(data), (result) => result);
  }

  async remove(): Promise<ESPCDFAPIResponse> {
    return this.runAndEmit("remove", () => this.operations.remove(), (result) => result);
  }

  async activate(): Promise<ESPCDFAPIResponse> {
    return this.runAndEmit("activate", () => this.operations.activate(), (result) => result);
  }

  /**
   * Adds out-of-sync metadata for a specific node
   *
   * This method stores metadata indicating that a node's scene configuration
   * is not synchronized with the server state.
   * @param nodeId - The identifier of the node
   * @param value - The metadata value to store
   * @example
   * scene.addOutOfSyncMeta('node1', { lastSync: timestamp });
   */
  addOutOfSyncMeta(nodeId: string, value: any): void {
    if (!this.outOfSyncMeta) {
      this.outOfSyncMeta = {};
    }
    this.outOfSyncMeta[nodeId] = value;
  }

  /**
   * Retrieves out-of-sync metadata for a specific node
   * @param nodeId - The identifier of the node
   * @returns The stored metadata for the node
   * @example
   * const syncStatus = scene.getOutOfSyncMeta('node1');
   */
  getOutOfSyncMeta(nodeId: string): any {
    return this.outOfSyncMeta?.[nodeId];
  }

  /**
   * Removes out-of-sync metadata for a specific node
   *
   * This method clears the stored metadata indicating that a node's scene
   * configuration has been synchronized.
   * @param nodeId - The identifier of the node
   * @example
   * scene.removeOutOfSyncMeta('node1');
   */
  removeOutOfSyncMeta(nodeId: string): void {
    if (this.outOfSyncMeta) {
      delete this.outOfSyncMeta[nodeId];
    }
  }

  /**
   * Clears all out-of-sync metadata
   *
   * This method removes all stored metadata about node synchronization status,
   * effectively marking all nodes as synchronized.
   * @example
   * scene.clearOutOfSyncMeta();
   */
  clearOutOfSyncMeta(): void {
    this.outOfSyncMeta = {};
  }
}
