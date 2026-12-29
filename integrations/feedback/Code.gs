// Apps Script of the Mini App: POST stores one parent feedback in the "Phản ánh" tab.
const FEEDBACK_SHEET_ID = '1R7YnvTHaqIGEXiet3DZ4Q33DS5NZ14Cg2ku4DJEaTfQ';
const FEEDBACK_TAB = 'Phản ánh';
const FEEDBACK_HEADERS = ['Ngày giờ', 'Học sinh', 'Cơ sở', 'Lớp', 'Nội dung phản ánh'];
// The layout before the "Học sinh" column; configureFeedback upgrades it.
const OLD_HEADERS = ['Ngày giờ', 'Cơ sở', 'Lớp', 'Nội dung phản ánh'];

// Run once in the Apps Script editor after pasting this code, and grant access.
function configureFeedback() {
  const sheet = SpreadsheetApp.openById(FEEDBACK_SHEET_ID).getSheetByName(FEEDBACK_TAB);
  if (!sheet) throw new Error('Không tìm thấy trang Phản ánh.');
  const [headers] = sheet.getRange(1, 1, 1, OLD_HEADERS.length).getDisplayValues();
  if (OLD_HEADERS.every((title, i) => title === headers[i])) {
    // Past rows move right with their cells; their "Học sinh" stays empty.
    sheet.insertColumnAfter(1);
    sheet.getRange(1, 2).setValue('Học sinh');
  }
  feedbackSheet_();
  sheet.getParent().setSpreadsheetTimeZone('Asia/Ho_Chi_Minh');
  sheet.setFrozenRows(1);
  sheet.getRange('E:E').setWrap(true);
  // The OA article job of an earlier version of this script is no longer used.
  ScriptApp.getProjectTriggers()
    .filter(trigger => trigger.getHandlerFunction() === 'refreshOaArticles')
    .forEach(trigger => ScriptApp.deleteTrigger(trigger));
}

function doGet() {
  return json_({ ok: true });
}

function doPost(event) {
  try {
    const body = event?.postData?.contents;
    if (typeof body !== 'string' || body.length > 10000) return json_({ ok: false });
    const request = JSON.parse(body);
    const requestId = request.requestId;
    if (typeof requestId !== 'string' || !/^[a-f0-9]{32}$/.test(requestId)) return json_({ ok: false });
    const fields = [
      // Mini App versions before the "Học sinh" column do not send it.
      request.student === undefined ? '' : readFeedbackText_(request.student, 200),
      readFeedbackText_(request.branch, 200),
      readFeedbackText_(request.className, 200),
      readFeedbackText_(request.content, 2000),
    ];

    const lock = LockService.getScriptLock();
    lock.waitLock(8000);
    try {
      const sheet = feedbackSheet_();
      const last = sheet.getLastRow();
      // The retry key lives in the note of the timestamp cell, keeping the columns as they are.
      if (last > 1 && sheet.getRange(2, 1, last - 1, 1).getNotes().some(row => row[0] === requestId)) {
        return json_({ ok: true });
      }
      if (last === sheet.getMaxRows()) sheet.insertRowsAfter(last, 100);
      const row = sheet.getRange(last + 1, 1, 1, FEEDBACK_HEADERS.length);
      const stamp = row.getCell(1, 1);
      stamp.setNumberFormat('dd/MM/yyyy HH:mm:ss');
      // A leading apostrophe keeps parent text from being read as a formula.
      row.setValues([[new Date(), ...fields.map(value => (value ? "'" + value : ''))]]);
      stamp.setNote(requestId);
      SpreadsheetApp.flush();
      return json_({ ok: true });
    } finally {
      lock.releaseLock();
    }
  } catch {
    return json_({ ok: false });
  }
}

function feedbackSheet_() {
  const sheet = SpreadsheetApp.openById(FEEDBACK_SHEET_ID).getSheetByName(FEEDBACK_TAB);
  if (!sheet) throw new Error('Không tìm thấy trang Phản ánh.');
  const [headers] = sheet.getRange(1, 1, 1, FEEDBACK_HEADERS.length).getDisplayValues();
  if (!FEEDBACK_HEADERS.every((title, i) => title === headers[i])) {
    throw new Error('Kiểm tra tiêu đề cột A đến E: ' + FEEDBACK_HEADERS.join(', ') + '.');
  }
  return sheet;
}

function readFeedbackText_(value, limit) {
  if (typeof value !== 'string') throw new Error('Invalid feedback field');
  const text = value.trim();
  if (!text || text.length > limit) throw new Error('Invalid feedback field');
  return text;
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
