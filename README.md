# Venkata Swamy — Resume & Portfolio

A responsive, one-page portfolio built with semantic HTML, CSS, and plain JavaScript. It includes About, Skills, Experience, Projects, Contact, a saved theme preference, a mobile navigation menu, a local JSON inbox demo, and an optional Google Sheets contact backend.

## Preview locally

Open `index.html` in a browser. With no backend configured, contact messages are stored in this browser's `localStorage` under `alexPortfolioResponses` as JSON. The demo admin view shows only those local messages. This mode is for learning and is not a shared or secure inbox.

Replace the sample name, work history, links, email, and project descriptions in `index.html` before publishing.

## Connect Google Sheets

The public portfolio stays static on GitHub Pages. `apps-script/Code.gs` is the small server-side service: anyone can submit a validated contact message, while message retrieval requires a verified Google sign-in token and an email allowlisted in Apps Script. The spreadsheet stays private. Never put an admin password, service account key, or Sheets API secret in `index.html` or `app.js`.

1. Create a Google Sheet and copy its ID from the URL.
2. In Google Apps Script, create a project, paste `apps-script/Code.gs`, and set these **Script properties** under Project Settings: `SHEET_ID`, `ADMIN_EMAIL`, and `GOOGLE_CLIENT_ID`. Keep the sheet private and share it only with its owner/admins.
3. In Google Cloud Console, configure an OAuth client for **Web application**, add your published GitHub Pages origin to Authorized JavaScript origins, and use its client ID. Do not create or publish a client secret for this browser sign-in flow.
4. Deploy the Apps Script as a Web app, executing as the sheet owner and accessible to anyone. This allows the public form to submit; inbox reads remain protected by the server-side token and email checks. Review your Google account's current Apps Script deployment choices and test access with an unapproved account before sharing the site.
5. Put the Apps Script web-app URL, Google client ID, and approved admin email in `SITE_CONFIG` at the top of `app.js`. These are identifiers/settings, not passwords. Publish the updated files.
6. Send a test contact message, confirm it appears in the private sheet, sign in as the approved account, then confirm another Google account is denied.

The server validates Google ID tokens with Google's tokeninfo endpoint and checks their audience, expiry, verified email, and allowlisted address. This is a lightweight learning-project setup; for a high-volume or sensitive inbox, use a dedicated backend with stronger abuse controls and monitoring. Add spam protection or rate limiting before relying on an open public contact endpoint.

## Publish with GitHub Pages

1. Create a **public** GitHub repository (for example, `resume-portfolio`) and upload the project files to its root.
2. In the repository's **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save.
3. Wait for the Pages build to finish and open the URL shown in Pages settings. Verify the contact service and admin flow at that URL; a public website link alone does not mean the Sheets backend has been configured.

GitHub Pages is static hosting. It cannot keep a password or protect private admin data inside browser JavaScript. This project does not use a client-side admin password. In local demo mode, responses are only in the current browser and the login UI is a demonstration; configure the protected Apps Script service for shared submissions and inbox access.

## Files

- `index.html` — page content and semantic section containers
- `styles.css` — responsive layout, theme tokens, and visual styling
- `app.js` — navigation, theme, form, local demo, and Google sign-in client
- `apps-script/Code.gs` — Google Sheets service with server-side inbox authorization
