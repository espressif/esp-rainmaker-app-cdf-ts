/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { Auth, type AuthStoreAdapter } from "../src/utils/auth";
import type { ESPSDKAdaptor } from "../src/types/adaptor";
import type { ESPCDFUser } from "../src/entities/ESPCDFUser";

describe("Auth.loginWithOauth", () => {
  const user = { id: "user1" } as unknown as ESPCDFUser;
  let loginWithOauth: jest.Mock;
  let store: AuthStoreAdapter;
  let auth: Auth;

  beforeEach(() => {
    loginWithOauth = jest
      .fn()
      .mockResolvedValue({ status: "success", data: user });
    store = {
      setAuthorizationEntityForAdaptor: jest.fn((_id, entity) => entity),
    };
    const adaptor = {
      _identifier: "adaptor1",
      loginWithOauth,
    } as unknown as ESPSDKAdaptor;
    auth = new Auth(store, () => adaptor);
  });

  it("passes prompt to the adaptor with the provider", async () => {
    await auth.loginWithOauth({ identityProvider: "google", prompt: "login" });
    expect(loginWithOauth).toHaveBeenCalledWith({
      request: { identityProvider: "google", prompt: "login" },
    });
  });

  it("leaves prompt out when the caller does not set it", async () => {
    await auth.loginWithOauth({ identityProvider: "google" });
    expect(loginWithOauth.mock.calls[0][0].request).not.toHaveProperty(
      "prompt"
    );
  });

  it("stores the signed-in user", async () => {
    const resp = await auth.loginWithOauth({ identityProvider: "google" });
    expect(store.setAuthorizationEntityForAdaptor).toHaveBeenCalledWith(
      "adaptor1",
      user
    );
    expect(resp.data).toBe(user);
  });
});
