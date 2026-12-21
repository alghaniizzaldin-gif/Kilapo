# Kilapo setup

## Local mode

Open `index.html` through a local web server rather than `file://` for dependable browser behavior.

Example:

```powershell
python -m http.server 8080
```

Then open `http://localhost:8080/`.

Local data uses browser `localStorage`. It is not shared between devices or accounts and is suitable only for demos.

## WhatsApp

Set `whatsappNumber` in `kilapo-config.js` to the Kilapo business number in international format, for example `6281234567890`. No message is sent automatically. The website opens a WhatsApp compose URL and the user must confirm sending.

## Firebase

Firebase is scaffolded but not activated. To enable it:

1. Create a Firebase project.
2. Add a Web app and copy only the public web app configuration values.
3. Set `firebase.enabled` and its project values in `kilapo-config.js`.
4. Enable Firebase Email/Password or Google Authentication.
5. Create an `admins/{uid}` document for each authorized administrator. The document may contain no privileged secrets.
6. Deploy `firestore.rules` with the Firebase CLI.
7. Load the Firebase SDK before `firebase-integration.js`, or replace the scaffold with Firebase modular imports.
8. Implement and test Auth state, real-time Firestore listeners, and user-specific vehicle/booking writes.

The current frontend does not contain admin credentials or service-account credentials. The demo `admin` login is browser-only and is not secure for production. Its demo password is not stored in source or should not be deployed; production must use Firebase Authentication and Custom Claims or the `admins` collection enforced by Firestore rules.

## Admin demo

Visit `admin.html`. The browser-only demo accepts username `admin` and password `kilapo`.

This demo can manage local bookings and status values only. It is not authorization for Firestore or a production backend.
