import { ConsentStatus, FirebaseAnalytics } from "@capacitor-firebase/analytics"

import { IS_WEB, isConfigured, startFirebase } from "../app.js"

/**
 * An analytics adapter over Google Analytics for Firebase, for
 * `createAnalytics` from `@inglorious/web/analytics`: the PWA reports to the
 * project's web stream, the Android and iOS apps to theirs.
 *
 * It is called only once the user said yes, so in a browser nothing loads
 * before then. The native apps must start with collection off, or they
 * measure from launch: `firebase_analytics_collection_enabled` false in
 * AndroidManifest.xml, `FIREBASE_ANALYTICS_COLLECTION_ENABLED` NO in
 * Info.plist. Advertising consents stay denied.
 *
 * A browser counts history changes as page views by itself, so `pageView`
 * logs screens in the native apps only, named after the route.
 *
 * In a browser without the web app's config and its `measurementId`, it is
 * unsupported: the app asks nobody for a consent it couldn't use.
 *
 * @param {Object} config
 * @param {import("firebase/app").FirebaseOptions} config.firebase - The web
 *   app's config, with its `measurementId`.
 */
export function firebaseAnalytics({ firebase }) {
  let hasStarted = false

  function analytics() {
    startFirebase(firebase)
    return FirebaseAnalytics
  }

  return {
    isSupported() {
      return isConfigured(firebase, ["measurementId"])
    },

    async setConsent(isGranted) {
      if (!isGranted && !hasStarted) return
      hasStarted = true
      // One call for every consent: a browser forgets those left out.
      await analytics().setConsent({
        analyticsStorage: isGranted
          ? ConsentStatus.Granted
          : ConsentStatus.Denied,
        adStorage: ConsentStatus.Denied,
        adUserData: ConsentStatus.Denied,
        adPersonalization: ConsentStatus.Denied,
      })
      await analytics().setEnabled({ enabled: isGranted })
    },

    async pageView({ route }) {
      if (IS_WEB || !route) return
      await analytics().setCurrentScreen({ screenName: route })
    },

    async event(name, params) {
      await analytics().logEvent({ name, params })
    },
  }
}
