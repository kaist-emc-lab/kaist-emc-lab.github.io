/**
 * KAIST EMC Lab homepage: write page for News and Gallery posts.
 * Writes to the "EMC Lab Publications" spreadsheet. Deployed as a web app
 * (Execute as: Me, Who has access: Only myself), so only the owner account can open it.
 * Posts are stored as rows in the "News" / "Gallery" tabs; photos go to a public Drive folder.
 */
const SHEET_ID = '1d472GkLk1vL2sSGU6xKRTBHad03V7Ywn1Z2V1Ly2EWE';
const FOLDER_NAME = 'EMC Homepage Photos';
const TABS = { news: 'News', gallery: 'Gallery' };
const HEAD = ['ID', 'Date', 'Title', 'Body', 'Images', 'Created'];

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Form')
    .setTitle('EMC Lab 글쓰기')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function sheet_(board) {
  if (!TABS[board]) throw new Error('Unknown board: ' + board);
  const ss = SpreadsheetApp.openById(SHEET_ID);
  let sh = ss.getSheetByName(TABS[board]);
  if (!sh) sh = ss.insertSheet(TABS[board]);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  sh.getRange(1, 1, sh.getMaxRows(), HEAD.length).setNumberFormat('@');
  return sh;
}

function folder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('FOLDER_ID');
  if (id) {
    try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {}
  }
  const folder = DriveApp.createFolder(FOLDER_NAME);
  folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  props.setProperty('FOLDER_ID', folder.getId());
  return folder;
}

/** Run once from the editor: creates the tabs and the photo folder, and triggers authorization. */
function setup() {
  sheet_('news'); sheet_('gallery');
  return folder_().getUrl();
}

function uploadImage(postId, name, dataUrl) {
  const m = String(dataUrl).match(/^data:(image\/[a-z+]+);base64,(.+)$/);
  if (!m) throw new Error('이미지 형식이 올바르지 않습니다.');
  const safe = String(name).replace(/[^\w.\-가-힣]+/g, '_').slice(0, 80);
  const blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], postId + '_' + safe);
  const file = folder_().createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getId();
}

function createPost(p) {
  const title = String(p.title || '').trim();
  const date = String(p.date || '').trim();
  if (!title) throw new Error('제목을 입력해 주세요.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('날짜 형식이 올바르지 않습니다.');
  const sh = sheet_(p.board);
  const id = String(p.id || Utilities.getUuid().slice(0, 8));
  const images = (p.images || []).map(String).join(', ');
  const created = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm');
  sh.insertRowAfter(1);
  sh.getRange(2, 1, 1, HEAD.length).setNumberFormat('@').setFontWeight('normal')
    .setValues([[id, date, title, String(p.body || '').trim(), images, created]]);
  return id;
}

function listPosts(board) {
  const sh = sheet_(board);
  const n = Math.min(sh.getLastRow() - 1, 30);
  if (n < 1) return [];
  return sh.getRange(2, 1, n, HEAD.length).getDisplayValues()
    .map(function (r) { return { id: r[0], date: r[1], title: r[2], images: r[4] ? r[4].split(',').length : 0 }; });
}

/** Trash photo files, but only ones that live in the homepage photo folder. */
function trashPhotos_(ids) {
  const folderId = folder_().getId();
  ids.forEach(function (fid) {
    try {
      const f = DriveApp.getFileById(fid);
      const parents = f.getParents();
      while (parents.hasNext()) { if (parents.next().getId() === folderId) { f.setTrashed(true); break; } }
    } catch (e) {}
  });
}

function ids_(cell) {
  return String(cell || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
}

function findRow_(sh, id) {
  const last = sh.getLastRow();
  if (last < 2) return null;
  const rows = sh.getRange(2, 1, last - 1, HEAD.length).getDisplayValues();
  for (var i = 0; i < rows.length; i++) if (rows[i][0] === String(id)) return { row: i + 2, values: rows[i] };
  return null;
}

/** One post, for the edit form. */
function getPost(board, id) {
  const hit = findRow_(sheet_(board), id);
  if (!hit) throw new Error('글을 찾을 수 없습니다.');
  const r = hit.values;
  return { board: board, id: r[0], date: r[1], title: r[2], body: r[3], images: ids_(r[4]) };
}

/** Save an edited post in place. Photos dropped from the post are moved to the Drive trash. */
function updatePost(p) {
  const title = String(p.title || '').trim();
  const date = String(p.date || '').trim();
  if (!title) throw new Error('제목을 입력해 주세요.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('날짜 형식이 올바르지 않습니다.');
  const sh = sheet_(p.board);
  const hit = findRow_(sh, p.id);
  if (!hit) throw new Error('글을 찾을 수 없습니다.');
  const before = ids_(hit.values[4]);
  const after = (p.images || []).map(String).map(function (x) { return x.trim(); }).filter(Boolean);
  sh.getRange(hit.row, 2, 1, 4).setNumberFormat('@').setValues([[date, title, String(p.body || '').trim(), after.join(', ')]]);
  trashPhotos_(before.filter(function (x) { return after.indexOf(x) < 0 && !/^https?:/.test(x); }));
  return String(p.id);
}

function deletePost(board, id) {
  const sh = sheet_(board);
  const hit = findRow_(sh, id);
  if (!hit) return false;
  trashPhotos_(ids_(hit.values[4]).filter(function (x) { return !/^https?:/.test(x); }));
  sh.deleteRow(hit.row);
  return true;
}
