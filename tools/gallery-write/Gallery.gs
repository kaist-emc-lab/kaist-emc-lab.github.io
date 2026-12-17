/*
  KAIST EMC Lab: gallery write backend (Google Apps Script web app)

  The website is static, so this script is the only place where a new gallery
  post is checked and stored. It receives requests from the "글쓰기" dialog on
  /gallery/, verifies the visitor's Google sign-in, saves photos to the lab's
  Google Drive and adds a row to the "Gallery" tab of the lab spreadsheet.
  The website then reads that tab like it reads the publication tabs.

  Setup: see tools/gallery-write/README.md.

  Who may write:
    - the Google account that deployed this web app (always), and
    - any address listed in the script property ALLOWED_EMAILS
      (comma separated; Project Settings > Script Properties).
  Nobody else can write: every request carries a Google ID token, which is
  verified with Google here on the server, not in the browser.
*/

// OAuth client ID of the website's "Sign in with Google" button. Must be the
// same value as GALLERY.CLIENT_ID in assets/js/sheet-config.js.
var GALLERY_CLIENT_ID = "PASTE_CLIENT_ID_HERE.apps.googleusercontent.com";

var GALLERY_TAB = "Gallery";
var GALLERY_FOLDER = "EMC Lab website gallery";
// The spreadsheet is public (the website reads it), so the writer's e-mail
// address is deliberately not stored in it.
var GALLERY_HEAD = ["ID", "Date", "Title", "Body", "Images", "Created"];
var GALLERY_LIMITS = { title: 200, body: 5000, images: 30, imageBytes: 6 * 1024 * 1024 };

function doGet() {
  return galleryJson_({ ok: true, service: "emc-gallery" });
}

function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents);
    var user = galleryVerify_(req.idToken);
    if (req.action === "whoami") return galleryJson_({ ok: true, email: user.email });
    if (req.action === "upload") return galleryJson_({ ok: true, fileId: galleryUpload_(req) });
    if (req.action === "create") return galleryJson_({ ok: true, post: galleryCreate_(req) });
    throw galleryError_("bad_request", "알 수 없는 요청입니다.");
  } catch (err) {
    return galleryJson_({ ok: false, code: err.code || "error", error: err.code ? err.message : "서버 오류: " + err.message });
  }
}

function galleryJson_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function galleryError_(code, message) {
  var err = new Error(message);
  err.code = code;
  return err;
}

function galleryAllowed_() {
  var list = [Session.getEffectiveUser().getEmail()];
  var extra = PropertiesService.getScriptProperties().getProperty("ALLOWED_EMAILS") || "";
  extra.split(",").forEach(function (a) { if (a.trim()) list.push(a.trim()); });
  return list.map(function (a) { return a.toLowerCase(); });
}

// Checks the Google ID token with Google and returns { email, name }.
function galleryVerify_(idToken) {
  if (!idToken || typeof idToken !== "string") throw galleryError_("auth", "로그인이 필요합니다.");
  var res = UrlFetchApp.fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(idToken), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw galleryError_("auth", "로그인이 만료되었습니다. 다시 로그인해 주세요.");
  var t = JSON.parse(res.getContentText());
  var issOk = t.iss === "accounts.google.com" || t.iss === "https://accounts.google.com";
  if (!issOk || t.aud !== GALLERY_CLIENT_ID || String(t.email_verified) !== "true" || +t.exp * 1000 < Date.now()) {
    throw galleryError_("auth", "로그인 정보를 확인할 수 없습니다. 다시 로그인해 주세요.");
  }
  var email = String(t.email || "").toLowerCase();
  if (galleryAllowed_().indexOf(email) < 0) throw galleryError_("forbidden", "이 계정(" + email + ")은 글쓰기 권한이 없습니다.");
  return { email: email, name: t.name || email };
}

function galleryFolder_() {
  var it = DriveApp.getRootFolder().getFoldersByName(GALLERY_FOLDER);
  return it.hasNext() ? it.next() : DriveApp.getRootFolder().createFolder(GALLERY_FOLDER);
}

// Stores one photo (base64 JPEG) and returns its Drive file id.
function galleryUpload_(req) {
  var bytes;
  try { bytes = Utilities.base64Decode(String(req.data || "")); } catch (e) { throw galleryError_("bad_request", "사진 데이터가 올바르지 않습니다."); }
  if (!bytes.length || bytes.length > GALLERY_LIMITS.imageBytes) throw galleryError_("bad_request", "사진이 너무 큽니다.");
  // JPEG files start with FF D8 FF. The website always sends JPEG.
  if ((bytes[0] & 255) !== 0xff || (bytes[1] & 255) !== 0xd8 || (bytes[2] & 255) !== 0xff) throw galleryError_("bad_request", "JPEG 사진만 올릴 수 있습니다.");
  var name = "gallery-" + Utilities.formatDate(new Date(), "Asia/Seoul", "yyyyMMdd-HHmmss") + "-" + Math.floor(Math.random() * 1e6) + ".jpg";
  var file = galleryFolder_().createFile(Utilities.newBlob(bytes, "image/jpeg", name));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getId();
}

function galleryCreate_(req) {
  var title = String(req.title || "").trim();
  var body = String(req.body || "").replace(/\r\n?/g, "\n").trim();
  var date = String(req.date || "").trim();
  var images = Array.isArray(req.images) ? req.images.map(String) : [];
  if (!title || title.length > GALLERY_LIMITS.title) throw galleryError_("bad_request", "제목을 입력해 주세요 (" + GALLERY_LIMITS.title + "자 이내).");
  if (body.length > GALLERY_LIMITS.body) throw galleryError_("bad_request", "내용이 너무 깁니다 (" + GALLERY_LIMITS.body + "자 이내).");
  var m = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  var d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  if (!d || d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[3] || +m[1] < 2000 || +m[1] > new Date().getFullYear() + 1) throw galleryError_("bad_request", "날짜가 올바르지 않습니다.");
  if (!images.length || images.length > GALLERY_LIMITS.images) throw galleryError_("bad_request", "사진을 1장 이상 " + GALLERY_LIMITS.images + "장 이하로 올려 주세요.");

  // Only photos uploaded through this script (i.e. in its folder) may be attached.
  var folderId = galleryFolder_().getId();
  images.forEach(function (id) {
    var ok = false;
    try {
      var parents = DriveApp.getFileById(id).getParents();
      while (parents.hasNext()) if (parents.next().getId() === folderId) ok = true;
    } catch (e) {}
    if (!ok) throw galleryError_("bad_request", "사진을 찾을 수 없습니다. 다시 올려 주세요.");
  });

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.getActive();
    var sh = ss.getSheetByName(GALLERY_TAB);
    if (!sh) {
      sh = ss.insertSheet(GALLERY_TAB);
      sh.getRange(1, 1, 1, GALLERY_HEAD.length).setValues([GALLERY_HEAD]).setFontWeight("bold");
      sh.setFrozenRows(1);
    }
    var now = new Date();
    var id = "g" + Utilities.formatDate(now, "Asia/Seoul", "yyyyMMddHHmmss") + Math.floor(Math.random() * 900 + 100);
    var row = [id, date, title, body, images.join(","), Utilities.formatDate(now, "Asia/Seoul", "yyyy-MM-dd HH:mm")];
    sh.insertRowAfter(1);
    // Plain-text format first, so nothing typed by a writer is run as a formula.
    sh.getRange(2, 1, 1, row.length).setNumberFormat("@").setFontWeight("normal").setValues([row]);
    return { id: id, date: date, title: title, body: body, images: images };
  } finally {
    lock.releaseLock();
  }
}
