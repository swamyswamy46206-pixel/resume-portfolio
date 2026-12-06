/**
 * Google Apps Script backend for the portfolio contact form.
 * Deploy as a web app executing as the sheet owner, accessible to anyone.
 * Public callers can submit messages. Listing requires a Google ID token
 * whose verified email matches the server-side ADMIN_EMAIL property.
 */
function doPost(e) {
  try {
    const payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (payload.action !== "submit") return json_({ ok: false, error: "Unsupported action." });
    const response = payload.response || {};
    const name = clean_(response.name, 100);
    const email = clean_(response.email, 254);
    const message = clean_(response.message, 3000);
    if (!name || !email || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json_({ ok: false, error: "Please provide a name, valid email, and message." });
    }
    const sheet = getSheet_();
    sheet.appendRow([new Date(), name, email, message]);
    return json_({ ok: true });
  } catch (error) {
    console.error(error);
    return json_({ ok: false, error: "The message could not be saved." });
  }
}

function doGet(e) {
  if (!e || !e.parameter || e.parameter.action !== "list") return json_({ ok: true, service: "Portfolio inbox" });
  try {
    const email = verifyGoogleCredential_(e.parameter.credential);
    const allowed = PropertiesService.getScriptProperties().getProperty("ADMIN_EMAIL");
    if (!allowed || email.toLowerCase() !== allowed.toLowerCase()) throw new Error("Not authorized.");
    const rows = getSheet_().getDataRange().getValues();
    const responses = rows.slice(1).reverse().map(row => ({
      timestamp: row[0] instanceof Date ? row[0].toISOString() : String(row[0]),
      name: String(row[1] || ""), email: String(row[2] || ""), message: String(row[3] || "")
    }));
    return json_({ ok: true, responses: responses.slice(0, 250) });
  } catch (error) {
    console.warn(error);
    return json_({ ok: false, error: "Inbox access denied or unavailable." });
  }
}

function verifyGoogleCredential_(credential) {
  if (!credential || credential.length > 10000) throw new Error("Missing credential.");
  const result = UrlFetchApp.fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(credential), { muteHttpExceptions: true });
  if (result.getResponseCode() !== 200) throw new Error("Invalid Google credential.");
  const claims = JSON.parse(result.getContentText());
  const clientId = PropertiesService.getScriptProperties().getProperty("GOOGLE_CLIENT_ID");
  const expiresAt = Number(claims.exp || 0);
  if (!claims.email_verified || !clientId || claims.aud !== clientId || expiresAt * 1000 < Date.now()) throw new Error("Invalid Google credential.");
  return String(claims.email || "");
}

function getSheet_() {
  const id = PropertiesService.getScriptProperties().getProperty("SHEET_ID");
  if (!id) throw new Error("Set SHEET_ID in script properties.");
  const spreadsheet = SpreadsheetApp.openById(id);
  let sheet = spreadsheet.getSheetByName("Messages");
  if (!sheet) sheet = spreadsheet.insertSheet("Messages");
  if (sheet.getLastRow() === 0) sheet.appendRow(["Timestamp", "Name", "Email", "Message"]);
  return sheet;
}

function clean_(value, maxLength) {
  return String(value || "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, maxLength);
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
