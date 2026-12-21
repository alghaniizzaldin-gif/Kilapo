/*
 * Firebase integration scaffold.
 * Fill kilapo-config.js with a Firebase web app config, enable Firebase Auth/Firestore,
 * and load the Firebase SDKs before this script. This file intentionally performs no
 * network requests and does not expose any privileged credentials.
 */
(function () {
  const config = window.KILAPO_CONFIG && window.KILAPO_CONFIG.firebase;
  if (!config || !config.enabled || !window.firebase) return;

  window.kilapoFirebase = {
    ready: true,
    auth: firebase.auth(),
    db: firebase.firestore()
  };
})();
