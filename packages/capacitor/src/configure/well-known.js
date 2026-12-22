const WILDCARD = "*"
const FRAGMENT = "#"
const START = 0
const HANDLE_ALL_URLS = "delegate_permission/common.handle_all_urls"
const GET_LOGIN_CREDS = "delegate_permission/common.get_login_creds"

/**
 * The `apple-app-site-association` file iOS reads from the app's domain: the
 * links that open the app, excluded patterns first, since iOS stops at the
 * first match, and whether the app may use the domain's passkeys.
 *
 * @param {{ appId: string, teamId: string, appLinks: { paths: string[], exclude: string[] } | null, hasPasskeys?: boolean }} settings
 */
export function appSiteAssociation({
  appId,
  teamId,
  appLinks,
  hasPasskeys = false,
}) {
  const app = `${teamId}.${appId}`
  return {
    ...(appLinks && {
      applinks: {
        details: [
          {
            appIDs: [app],
            components: [
              ...appLinks.exclude.map((pattern) => ({
                ...component(pattern),
                exclude: true,
              })),
              ...appLinks.paths.map(component),
            ],
          },
        ],
      },
    }),
    ...(hasPasskeys && { webcredentials: { apps: [app] } }),
  }
}

/**
 * The `assetlinks.json` file Android reads from the app's domain: the
 * fingerprints of the keys that sign the app, which may open the domain's
 * links, use its passkeys, or both.
 *
 * @param {{ appId: string, sha256: string[], hasAppLinks?: boolean, hasPasskeys?: boolean }} settings
 */
export function assetLinks({
  appId,
  sha256,
  hasAppLinks = true,
  hasPasskeys = false,
}) {
  return [
    {
      relation: [
        ...(hasAppLinks ? [HANDLE_ALL_URLS] : []),
        ...(hasPasskeys ? [GET_LOGIN_CREDS] : []),
      ],
      target: {
        namespace: "android_app",
        package_name: appId,
        sha256_cert_fingerprints: sha256,
      },
    },
  ]
}

/**
 * The `<data>` elements of an App Links intent filter. Android can't exclude
 * a path, so only `paths` make it: `/jobs*` matches every path that starts
 * with `/jobs`, `/` only the root.
 *
 * @param {{ domain: string, paths: string[] }} appLinks
 */
export function intentFilterData({ domain, paths }) {
  return [
    { "android:scheme": "https", "android:host": domain },
    ...paths.filter((pattern) => pattern.startsWith("/")).map(pathData),
  ]
}

function component(pattern) {
  if (pattern.startsWith(FRAGMENT))
    return { "#": pattern.slice(FRAGMENT.length) }
  return { "/": pattern }
}

function pathData(pattern) {
  if (!pattern.includes(WILDCARD)) return { "android:path": pattern }

  const prefix = pattern.slice(START, -WILDCARD.length)
  if (pattern.endsWith(WILDCARD) && !prefix.includes(WILDCARD)) {
    return { "android:pathPrefix": prefix }
  }
  return { "android:pathPattern": pattern.replaceAll(WILDCARD, ".*") }
}
