// One Apps Script for the Mini App: POST stores parent feedback, GET returns the OA's articles.
const FEEDBACK_SHEET_ID = '1R7YnvTHaqIGEXiet3DZ4Q33DS5NZ14Cg2ku4DJEaTfQ';
const FEEDBACK_TAB = 'Phản ánh';
const FEEDBACK_HEADERS = ['Ngày giờ', 'Cơ sở', 'Lớp', 'Nội dung phản ánh'];
// The deployment's /exec URL; Zalo sends the OA authorization back here.
const WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbz88JI8-QGYJgxAfhbkGmSuDucE33vcjcpDeJxIlBA3rIES5els9Ek0thpuwDYkgfl8/exec';
const OA_PERMISSION_URL = 'https://oauth.zaloapp.com/v4/oa/permission';
const OA_TOKEN_URL = 'https://oauth.zaloapp.com/v4/oa/access_token';
const OA_ARTICLES_URL = 'https://openapi.zalo.me/v2.0/article/';

// Run once in the Apps Script editor and grant access.
function configureFeedback() {
  const sheet = feedbackSheet_();
  sheet.getParent().setSpreadsheetTimeZone('Asia/Ho_Chi_Minh');
  sheet.setFrozenRows(1);
  sheet.getRange('D:D').setWrap(true);
  // Keeps the OA token alive and the article list fresh.
  ScriptApp.getProjectTriggers()
    .filter(trigger => trigger.getHandlerFunction() === 'refreshOaArticles')
    .forEach(trigger => ScriptApp.deleteTrigger(trigger));
  ScriptApp.newTrigger('refreshOaArticles').timeBased().everyMinutes(30).create();
}

// Run in the editor after setting ZALO_APP_ID and ZALO_APP_SECRET, then open the logged link.
function connectOa() {
  const props = PropertiesService.getScriptProperties();
  const appId = props.getProperty('ZALO_APP_ID');
  if (!appId || !props.getProperty('ZALO_APP_SECRET')) throw new Error('Thêm ZALO_APP_ID và ZALO_APP_SECRET vào Thuộc tính tập lệnh.');
  const verifier = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  const state = Utilities.getUuid().replace(/-/g, '');
  props.setProperties({ ZALO_OA_CODE_VERIFIER: verifier, ZALO_OA_AUTH_STATE: state });
  const challenge = Utilities.base64EncodeWebSafe(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, verifier, Utilities.Charset.US_ASCII)
  ).replace(/=+$/, '');
  const query = [
    ['app_id', appId],
    ['redirect_uri', WEB_APP_URL],
    ['code_challenge', challenge],
    ['code_challenge_method', 'S256'],
    ['state', state],
  ].map(([key, value]) => key + '=' + encodeURIComponent(value)).join('&');
  Logger.log('Mở link này bằng tài khoản quản trị OA và bấm Đồng ý:\n' + OA_PERMISSION_URL + '?' + query);
}

function doGet(event) {
  const params = (event && event.parameter) || {};
  if (params.code) return finishOaConnection_(params);
  const props = PropertiesService.getScriptProperties();
  return json_({
    ok: true,
    news: JSON.parse(props.getProperty('OA_NEWS') || '[]'),
    videos: JSON.parse(props.getProperty('OA_VIDEOS') || '[]'),
  });
}

function finishOaConnection_(params) {
  const props = PropertiesService.getScriptProperties();
  let message = 'Đã kết nối OA. Bài viết sẽ hiện trong Mini App sau ít phút.';
  try {
    if (!params.state || params.state !== props.getProperty('ZALO_OA_AUTH_STATE')) throw new Error('state');
    saveOaTokens_(oaTokenRequest_({
      code: params.code,
      grant_type: 'authorization_code',
      code_verifier: props.getProperty('ZALO_OA_CODE_VERIFIER'),
    }));
    props.deleteProperty('ZALO_OA_AUTH_STATE');
    props.deleteProperty('ZALO_OA_CODE_VERIFIER');
    refreshOaArticles();
  } catch (error) {
    message = 'Chưa kết nối được OA. Chạy lại connectOa rồi mở link mới.';
  }
  return HtmlService.createHtmlOutput('<p style="font:18px sans-serif;padding:24px">' + message + '</p>');
}

function oaTokenRequest_(payload) {
  const props = PropertiesService.getScriptProperties();
  const response = UrlFetchApp.fetch(OA_TOKEN_URL, {
    method: 'post',
    headers: { secret_key: props.getProperty('ZALO_APP_SECRET') },
    payload: Object.assign({ app_id: props.getProperty('ZALO_APP_ID') }, payload),
    muteHttpExceptions: true,
  });
  const result = JSON.parse(response.getContentText() || '{}');
  if (!result.access_token || !result.refresh_token) throw new Error('Zalo không trả mã truy cập (' + (result.error || response.getResponseCode()) + ').');
  return result;
}

function saveOaTokens_(result) {
  const seconds = Number(result.expires_in) || 3600;
  PropertiesService.getScriptProperties().setProperties({
    ZALO_OA_ACCESS_TOKEN: result.access_token,
    // Each refresh token works once; always keep the newest.
    ZALO_OA_REFRESH_TOKEN: result.refresh_token,
    ZALO_OA_ACCESS_EXPIRES: String(Date.now() + seconds * 1000),
  });
}

function oaAccessToken_() {
  const props = PropertiesService.getScriptProperties();
  const token = props.getProperty('ZALO_OA_ACCESS_TOKEN');
  if (token && Number(props.getProperty('ZALO_OA_ACCESS_EXPIRES')) > Date.now() + 3600 * 1000) return token;
  const refresh = props.getProperty('ZALO_OA_REFRESH_TOKEN');
  if (!refresh) throw new Error('Chưa kết nối OA: chạy connectOa.');
  const result = oaTokenRequest_({ refresh_token: refresh, grant_type: 'refresh_token' });
  saveOaTokens_(result);
  return result.access_token;
}

function oaGet_(path, query, token) {
  const url = OA_ARTICLES_URL + path + '?' + Object.keys(query).map(key => key + '=' + encodeURIComponent(query[key])).join('&');
  const result = JSON.parse(UrlFetchApp.fetch(url, { headers: { access_token: token }, muteHttpExceptions: true }).getContentText() || '{}');
  if (result.error !== 0) throw new Error('Zalo báo lỗi ' + result.error + ': ' + (result.message || ''));
  return result.data || {};
}

// Runs every 30 minutes. On any failure the last good list stays, so the Mini App never goes blank.
function refreshOaArticles() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  const props = PropertiesService.getScriptProperties();
  try {
    const token = oaAccessToken_();
    const shown = type => (oaGet_('getslice', { offset: 0, limit: 10, type: type }, token).medias || [])
      .filter(item => item && item.status === 'show' && item.id && item.title && item.link_view);
    const previous = {};
    JSON.parse(props.getProperty('OA_NEWS') || '[]').forEach(item => { previous[item.id] = item; });
    const news = shown('normal').map(item => {
      const old = previous[item.id];
      let description = old && old.updated === item.update_date ? old.description : '';
      if (!old || old.updated !== item.update_date) {
        try { description = String(oaGet_('getdetail', { id: item.id }, token).description || ''); } catch (error) {}
      }
      return {
        id: String(item.id),
        title: String(item.title).slice(0, 150),
        thumb: String(item.thumb || ''),
        link: String(item.link_view),
        date: Number(item.create_date) || 0,
        updated: item.update_date,
        description: description.slice(0, 140),
      };
    });
    const videos = shown('video').map(item => ({
      id: String(item.id),
      title: String(item.title).slice(0, 150),
      thumb: String(item.thumb || ''),
      link: String(item.link_view),
      views: Number(item.total_view) || 0,
    }));
    props.setProperties({ OA_NEWS: JSON.stringify(news), OA_VIDEOS: JSON.stringify(videos), OA_LAST_OK: new Date().toISOString() });
    props.deleteProperty('OA_LAST_ERROR');
  } catch (error) {
    props.setProperty('OA_LAST_ERROR', new Date().toISOString() + ' ' + String(error && error.message || error).slice(0, 300));
  } finally {
    lock.releaseLock();
  }
}

function doPost(event) {
  try {
    const body = event?.postData?.contents;
    if (typeof body !== 'string' || body.length > 10000) return json_({ ok: false });
    const request = JSON.parse(body);
    const requestId = request.requestId;
    if (typeof requestId !== 'string' || !/^[a-f0-9]{32}$/.test(requestId)) return json_({ ok: false });
    const fields = [readFeedbackText_(request.branch, 200), readFeedbackText_(request.className, 200), readFeedbackText_(request.content, 2000)];

    const lock = LockService.getScriptLock();
    lock.waitLock(8000);
    try {
      const sheet = feedbackSheet_();
      const last = sheet.getLastRow();
      // The retry key lives in the note of the timestamp cell, keeping exactly four columns.
      if (last > 1 && sheet.getRange(2, 1, last - 1, 1).getNotes().some(row => row[0] === requestId)) {
        return json_({ ok: true });
      }
      if (last === sheet.getMaxRows()) sheet.insertRowsAfter(last, 100);
      const row = sheet.getRange(last + 1, 1, 1, 4);
      const stamp = row.getCell(1, 1);
      stamp.setNumberFormat('dd/MM/yyyy HH:mm:ss');
      // A leading apostrophe keeps parent text from being read as a formula.
      row.setValues([[new Date(), ...fields.map(value => "'" + value)]]);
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
  const [headers] = sheet.getRange(1, 1, 1, 4).getDisplayValues();
  if (!FEEDBACK_HEADERS.every((title, i) => title === headers[i])) throw new Error('Kiểm tra tiêu đề cột A đến D.');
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
