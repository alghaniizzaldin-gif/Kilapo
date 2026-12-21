# Kilapo setup

## Local-only mode

Open `index.html` through a local web server rather than `file://` for dependable browser behavior.

Example:

```powershell
python -m http.server 8080
```

Then open `http://localhost:8080/`.

This project does not use Firebase or a server database. Booking history, tracking status, garage vehicles, and reminders use the browser's `localStorage` only. Data is limited to this browser and device; clearing site data removes it. Admin status changes only update this local demo data.

## WhatsApp

Set `whatsappNumber` in `kilapo-config.js` to the Kilapo business number in international format, for example `6281234567890`. No message is sent automatically. The website opens a WhatsApp compose URL and the user must confirm sending.

## Admin demo

Visit `admin.html`. The browser-only demo accepts username `admin` and password `kilapo`.

This is a local demonstration, not a secure login system. Admin changes affect only bookings in the current browser.
