/**
 * Google Apps Script for the portfolio contact form.
 *
 * Setup (once):
 *  1. Open the Google Sheet > Extensions > Apps Script, and replace the old code with this file.
 *  2. Project Settings (gear icon) > Script Properties > Add property:
 *       FORM_SECRET = the same long random value you put in Vercel as SHEET_SECRET
 *  3. Deploy > Manage deployments > edit (pencil) > Version: New version > Deploy.
 *     (Keeps the same /exec URL.)
 *
 * Any request without the right secret is rejected, so the old URL that was public
 * in the site code becomes useless to spammers.
 */

const SHEET_NAME = ''; // leave empty to use the first sheet, or put the tab name, e.g. 'Sheet1'
const DEFAULT_HEADERS = ['timestamp', 'name', 'email', 'message'];
const MAX_LENGTHS = { name: 100, email: 254, message: 5000 };

function doPost(e) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    return jsonOut({ result: 'error', error: 'busy' });
  }

  try {
    const params = (e && e.parameter) || {};
    const secret = PropertiesService.getScriptProperties().getProperty('FORM_SECRET');

    if (!secret || !params.secret || params.secret !== secret) {
      return jsonOut({ result: 'error', error: 'unauthorized' });
    }

    const name = String(params.name || '').trim();
    const email = String(params.email || '').trim();
    const message = String(params.message || '').trim();

    if (!name || !email || !message ||
        name.length > MAX_LENGTHS.name ||
        email.length > MAX_LENGTHS.email ||
        message.length > MAX_LENGTHS.message) {
      return jsonOut({ result: 'error', error: 'invalid' });
    }

    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet() ||
      SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID'));
    const sheet = SHEET_NAME ? spreadsheet.getSheetByName(SHEET_NAME) : spreadsheet.getSheets()[0];

    let lastColumn = sheet.getLastColumn();
    if (lastColumn === 0) {
      sheet.appendRow(DEFAULT_HEADERS);
      lastColumn = DEFAULT_HEADERS.length;
    }
    const headers = sheet.getRange(1, 1, 1, lastColumn).getValues()[0];
    const values = { name: name, email: email, message: message };

    // Fill columns by their header names, so your current column order keeps working
    const row = headers.map(function (header) {
      const key = String(header).trim().toLowerCase();
      if (key === 'timestamp' || key === 'date' || key === 'time') return new Date();
      return Object.prototype.hasOwnProperty.call(values, key) ? safeCell(values[key]) : '';
    });

    sheet.appendRow(row);
    return jsonOut({ result: 'success' });
  } catch (error) {
    return jsonOut({ result: 'error', error: 'server' });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return jsonOut({ result: 'error', error: 'method_not_allowed' });
}

// Prevent formula injection: text starting with = + - @ is stored as plain text
function safeCell(value) {
  const text = String(value);
  return /^[=+\-@\t\r]/.test(text) ? "'" + text : text;
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
