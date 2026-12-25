const CONSULTATION_TAB = 'Đăng ký tư vấn';
const CONSULTATION_HEADERS = [
  'Thời gian gửi',
  'Họ và tên',
  'Lớp',
  'Trường đang học',
  'Tỉnh/thành phố',
  'Xã/phường/đặc khu',
  'Môn đăng ký',
  'Mã đăng ký',
  'Số điện thoại',
];
const CONSULTATION_ID_COLUMN = 8;
const CONSULTATION_PHONE_COLUMN = 9;

// Run once in the Apps Script editor opened from the destination spreadsheet.
function configureConsultationSheet() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) throw new Error('Mở Apps Script từ Google Sheet nhận đăng ký.');

  const sheet = spreadsheet.getSheetByName(CONSULTATION_TAB) || spreadsheet.insertSheet(CONSULTATION_TAB);
  const columnCount = sheet.getMaxColumns();
  if (columnCount < CONSULTATION_PHONE_COLUMN) {
    sheet.insertColumnsAfter(columnCount, CONSULTATION_PHONE_COLUMN - columnCount);
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, CONSULTATION_HEADERS.length).setValues([CONSULTATION_HEADERS]);
  } else if (sheet.getLastColumn() === CONSULTATION_ID_COLUMN) {
    const [headers] = sheet.getRange(1, 1, 1, CONSULTATION_ID_COLUMN).getDisplayValues();
    if (headers.every((header, index) => header === CONSULTATION_HEADERS[index])) {
      sheet.getRange(1, CONSULTATION_PHONE_COLUMN).setValue(CONSULTATION_HEADERS[CONSULTATION_PHONE_COLUMN - 1]);
    }
  }
  if (!hasConsultationHeaders_(sheet)) {
    throw new Error('Hàng tiêu đề của trang Đăng ký tư vấn không khớp.');
  }

  sheet.getRange('A:A').setNumberFormat('@');
  sheet.getRange('H:H').setNumberFormat('@');
  sheet.getRange('I:I').setNumberFormat('@');
  sheet.setFrozenRows(1);
  sheet.hideColumns(CONSULTATION_ID_COLUMN);

  PropertiesService.getScriptProperties().setProperties({
    CONSULTATION_SPREADSHEET_ID: spreadsheet.getId(),
    CONSULTATION_SHEET_ID: String(sheet.getSheetId()),
  });
}

function doPost(event) {
  try {
    const body = event?.postData?.contents;
    if (typeof body !== 'string' || body.length > 5000) return consultationReceipt_(false);

    const request = JSON.parse(body);
    const requestId = readConsultationText_(request.requestId, 32);
    const fullName = readConsultationText_(request.fullName, 120);
    const phone = request.phone === undefined ? '' : readConsultationText_(request.phone, 16);
    const grade = readConsultationText_(request.grade, 20);
    const school = readConsultationText_(request.school, 180);
    const province = readConsultationText_(request.province, 120);
    const ward = readConsultationText_(request.ward, 120);
    const subject = readConsultationText_(request.subject, 160);
    if (!/^[a-f0-9]{32}$/.test(requestId) || !/^(Tiền tiểu học|Lớp ([1-9]|1[0-2]))$/.test(grade)) {
      return consultationReceipt_(false);
    }
    if (phone && !/^\+?\d{9,15}$/.test(phone)) return consultationReceipt_(false);

    const receivedAt = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm:ss');
    const details = [fullName, grade, school, province, ward, subject].map(literalConsultationCell_);
    // Force phone numbers to stay text, including international prefixes and leading zeros.
    const phoneText = phone ? "'" + phone : '';
    const properties = PropertiesService.getScriptProperties();
    const spreadsheetId = properties.getProperty('CONSULTATION_SPREADSHEET_ID');
    const sheetId = properties.getProperty('CONSULTATION_SHEET_ID');
    if (!spreadsheetId || sheetId === null) return consultationReceipt_(false);

    const lock = LockService.getScriptLock();
    lock.waitLock(8000);
    try {
      const sheet = SpreadsheetApp.openById(spreadsheetId).getSheetById(Number(sheetId));
      if (!sheet || !hasConsultationHeaders_(sheet)) return consultationReceipt_(false);

      const dataRows = sheet.getLastRow() - 1;
      const alreadySaved = dataRows > 0 && sheet
        .getRange(2, CONSULTATION_ID_COLUMN, dataRows, 1)
        .createTextFinder(requestId)
        .matchEntireCell(true)
        .findNext();
      if (!alreadySaved) {
        sheet.appendRow([receivedAt, ...details, requestId, phoneText]);
      } else if (phone) {
        // A previous deployment may have omitted the phone or parsed a leading + as a formula.
        const phoneCell = sheet.getRange(alreadySaved.getRow(), CONSULTATION_PHONE_COLUMN);
        const savedPhone = phoneCell.getDisplayValue();
        if (savedPhone !== phone) {
          const savedFormula = phoneCell.getFormula().replace(/^=/, '');
          if (savedPhone && savedFormula !== phone) return consultationReceipt_(false);
          phoneCell.setValue(phoneText);
        }
      }
      SpreadsheetApp.flush();
      return consultationReceipt_(true, Boolean(phone));
    } finally {
      lock.releaseLock();
    }
  } catch {
    return consultationReceipt_(false);
  }
}

function hasConsultationHeaders_(sheet) {
  const [headers] = sheet.getRange(1, 1, 1, CONSULTATION_HEADERS.length).getDisplayValues();
  return CONSULTATION_HEADERS.every((header, index) => headers[index] === header);
}

function readConsultationText_(value, limit) {
  if (typeof value !== 'string') throw new Error('Invalid registration field');
  const text = value.trim();
  if (!text || text.length > limit) throw new Error('Invalid registration field');
  return text;
}

function literalConsultationCell_(text) {
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function consultationReceipt_(ok, phoneSaved = false) {
  return ContentService.createTextOutput(JSON.stringify({ ok, phoneSaved })).setMimeType(ContentService.MimeType.JSON);
}
