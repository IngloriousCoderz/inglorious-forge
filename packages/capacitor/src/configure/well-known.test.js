import { describe, expect, it } from "vitest"

import {
  appSiteAssociation,
  assetLinks,
  intentFilterData,
} from "./well-known.js"

describe("appSiteAssociation", () => {
  it("lists exclusions first, then the paths that open the app", () => {
    const association = appSiteAssociation({
      appId: "com.example.app",
      teamId: "ABCDE12345",
      appLinks: {
        paths: ["/jobs*"],
        exclude: ["#*access_token*", "/onboarding*"],
      },
    })

    expect(association.applinks.details).toEqual([
      {
        appIDs: ["ABCDE12345.com.example.app"],
        components: [
          { "#": "*access_token*", exclude: true },
          { "/": "/onboarding*", exclude: true },
          { "/": "/jobs*" },
        ],
      },
    ])
  })

  it("lets the app use the domain's passkeys, with or without links", () => {
    const settings = { appId: "com.example.app", teamId: "ABCDE12345" }

    expect(
      appSiteAssociation({ ...settings, appLinks: null, hasPasskeys: true }),
    ).toEqual({ webcredentials: { apps: ["ABCDE12345.com.example.app"] } })
    expect(
      Object.keys(
        appSiteAssociation({
          ...settings,
          appLinks: { paths: ["/*"], exclude: [] },
          hasPasskeys: true,
        }),
      ),
    ).toEqual(["applinks", "webcredentials"])
  })
})

describe("assetLinks", () => {
  it("names the package and the signing keys", () => {
    expect(assetLinks({ appId: "com.example.app", sha256: ["AA:BB"] })).toEqual(
      [
        {
          relation: ["delegate_permission/common.handle_all_urls"],
          target: {
            namespace: "android_app",
            package_name: "com.example.app",
            sha256_cert_fingerprints: ["AA:BB"],
          },
        },
      ],
    )
  })

  it("lets the app use the domain's passkeys, with or without links", () => {
    const relations = (options) =>
      assetLinks({ appId: "com.example.app", sha256: ["AA:BB"], ...options })[0]
        .relation

    expect(relations({ hasAppLinks: false, hasPasskeys: true })).toEqual([
      "delegate_permission/common.get_login_creds",
    ])
    expect(relations({ hasPasskeys: true })).toEqual([
      "delegate_permission/common.handle_all_urls",
      "delegate_permission/common.get_login_creds",
    ])
  })
})

describe("intentFilterData", () => {
  it("turns patterns into exact paths, prefixes and patterns", () => {
    expect(
      intentFilterData({
        domain: "app.example.com",
        paths: ["/", "/*", "/jobs*", "/jobs/*/edit"],
      }),
    ).toEqual([
      { "android:scheme": "https", "android:host": "app.example.com" },
      { "android:path": "/" },
      { "android:pathPrefix": "/" },
      { "android:pathPrefix": "/jobs" },
      { "android:pathPattern": "/jobs/.*/edit" },
    ])
  })
})
