/*
  KAIST EMC Lab: publication sheet checker (Google Apps Script)

  Install (once):
    1. Open the Google Sheet > Extensions > Apps Script.
    2. Delete what is in Code.gs, paste this whole file, and save.
    3. Reload the sheet. An "EMC 점검" menu appears.
  Use:
    EMC 점검 > 점검 실행           Turns problem cells red, adds a note with the
                                     reason, and lists everything in a
                                     "점검 결과" tab. Empty cells get a pink
                                     background instead (no text to color).
    EMC 점검 > 빨간 표시 지우기    Removes only the marks this script added.
  Only the five publication tabs below are checked. Cells the script did not
  mark keep their own colors and notes.

  Generated from tools/sheet-check/ in the website repository; the rules live
  in checks.js (pasted at the bottom of this file).
*/
var TABS = {
  international_journal: "International Journal",
  domestic_journal: "Domestic Journal",
  international_conference: "International Conference",
  domestic_conference: "Domestic Conference",
  patent: "Patent",
};
var RED = "#d00000";
var PINK = "#ffd6d6"; // background for empty cells, where red text would be invisible
var NOTE_TAG = "[점검] ";
var RESULT_TAB = "점검 결과";
var PROP_KEY = "emcMarks";

function onOpen() {
  SpreadsheetApp.getUi().createMenu("EMC 점검")
    .addItem("점검 실행", "runCheck")
    .addItem("빨간 표시 지우기", "clearMarks")
    .addToUi();
}

function runCheck() {
  var ss = SpreadsheetApp.getActive();
  clearMarks_(ss);
  var marks = {}, report = [["탭", "행", "칸", "문제", "제목", "현재 값"]], total = 0, missing = [];

  Object.keys(TABS).forEach(function (key) {
    var sh = ss.getSheetByName(TABS[key]);
    if (!sh) { missing.push(TABS[key]); return; }
    var lastRow = sh.getLastRow(), lastCol = sh.getLastColumn();
    if (lastRow < 2 || lastCol < 1) return;
    var range = sh.getRange(1, 1, lastRow, lastCol);
    var values = range.getDisplayValues();
    var fields = values[0].map(function (h) { return EMC_CHECK.fieldOf(h); });
    var records = values.slice(1).map(function (row) {
      var o = {};
      fields.forEach(function (f, c) { if (f && o[f] === undefined) o[f] = row[c]; });
      return o;
    });
    var issues = EMC_CHECK.check(key, records);
    if (!issues.length) return;

    var body = sh.getRange(2, 1, lastRow - 1, lastCol);
    var colors = body.getFontColors(), notes = body.getNotes(), bgs = body.getBackgrounds();
    var byCell = {};
    issues.forEach(function (x) {
      var c = fields.indexOf(x.field);
      if (c < 0) c = fields.indexOf("title");
      if (c < 0) c = 0;
      var id = x.index + "," + c;
      (byCell[id] = byCell[id] || { r: x.index, c: c, reasons: [], old: colors[x.index][c] }).reasons.push(x.reason);
      report.push([TABS[key], x.index + 2, values[0][c], x.reason, records[x.index].title || "", values[x.index + 1][c]]);
      total++;
    });
    var saved = [];
    Object.keys(byCell).forEach(function (id) {
      var m = byCell[id];
      colors[m.r][m.c] = RED;
      var note = NOTE_TAG + m.reasons.join(" / ");
      notes[m.r][m.c] = notes[m.r][m.c] ? notes[m.r][m.c] + "\n" + note : note;
      var empty = String(values[m.r + 1][m.c]).trim() === "";
      saved.push([m.r + 2, m.c + 1, m.old, empty ? bgs[m.r][m.c] : null]);
      if (empty) bgs[m.r][m.c] = PINK;
    });
    body.setFontColors(colors);
    body.setNotes(notes);
    body.setBackgrounds(bgs);
    marks[TABS[key]] = saved;
  });

  PropertiesService.getDocumentProperties().setProperty(PROP_KEY, JSON.stringify(marks));
  var out = ss.getSheetByName(RESULT_TAB) || ss.insertSheet(RESULT_TAB);
  out.clear();
  out.getRange(1, 1, report.length, report[0].length).setValues(report);
  out.getRange(1, 1, 1, report[0].length).setFontWeight("bold");
  out.setFrozenRows(1);
  var msg = total ? total + "건을 빨간색으로 표시했습니다 (빈 칸은 분홍 배경). '" + RESULT_TAB + "' 탭에 목록이 있습니다." : "문제를 찾지 못했습니다.";
  if (missing.length) msg += "\n찾지 못한 탭: " + missing.join(", ");
  SpreadsheetApp.getUi().alert(msg);
}

function clearMarks() {
  clearMarks_(SpreadsheetApp.getActive());
  SpreadsheetApp.getActive().toast("점검 표시를 지웠습니다.");
}

function clearMarks_(ss) {
  var props = PropertiesService.getDocumentProperties();
  var marks = JSON.parse(props.getProperty(PROP_KEY) || "{}");
  Object.keys(marks).forEach(function (name) {
    var sh = ss.getSheetByName(name);
    if (!sh) return;
    marks[name].forEach(function (m) {
      var cell = sh.getRange(m[0], m[1]);
      if (cell.getFontColor().toLowerCase() === RED) cell.setFontColor(m[2] || "#000000");
      if (m[3] && cell.getBackground().toLowerCase() === PINK) cell.setBackground(m[3]);
      var note = cell.getNote();
      if (note.indexOf(NOTE_TAG) >= 0) {
        cell.setNote(note.split("\n").filter(function (l) { return l.indexOf(NOTE_TAG) !== 0; }).join("\n"));
      }
    });
  });
  props.deleteProperty(PROP_KEY);
}

/* ---- checks.js (rules) ---- */
/*
  Publication sheet checks, shared by:
    - tools/sheet-check/run-local.js  (checks data/publications.json with Node)
    - tools/sheet-check/Code.gs       (Apps Script: checks the live Google Sheet
                                       and turns problem cells red)
  Keep the rules here only. Code.gs carries a pasted copy of this file below its
  own code; re-paste after changing the rules.

  check(tabKey, records) -> [{ index, field, reason }]
    tabKey: international_journal | domestic_journal | international_conference
            | domestic_conference | patent
    records: objects with normalized fields (see HEAD), in sheet row order.
*/
var EMC_CHECK = (function () {
  // Sheet header -> field (same mapping as assets/js/publications.js).
  var HEAD = {
    no: "no", "번호": "no", year: "year", "연도": "year", authors: "authors", author: "authors", "저자": "authors",
    title: "title", "제목": "title", "논문명": "title", journal: "venue", conference: "venue", venue: "venue", "학술지": "venue", "학회": "venue",
    volume: "volume", vol: "volume", issue: "issue", "no.": "issue", pages: "pages", page: "pages", date: "date", "날짜": "date",
    location: "location", "장소": "location", note: "note", "비고": "note", link: "link", doi: "link", url: "link",
    inventors: "inventors", "발명자": "inventors", country: "country", "국가": "country", "application no": "application_no", "출원번호": "application_no",
    "registration no": "registration_no", "등록번호": "registration_no", "발명 명칭": "title", assignee: "assignee", "발명 기관": "assignee",
    filed: "filed", "출원일자": "filed", registered: "registered", "등록일자": "registered", status: "status", "특허 상태": "status",
    "patent firm": "firm", "특허 사무소": "firm",
  };

  var THIS_YEAR = new Date().getFullYear();
  var FIRST_YEAR = 2000;
  // Volume/pages are checked from this year on: the 2010-2019 rows were
  // imported without them, so flagging those would only add noise.
  var VOL_PAGES_FROM = 2020;

  function s(v) { return v === null || v === undefined ? "" : String(v); }
  function blank(v) { var t = s(v).trim(); return t === "" || t === "-"; }
  function norm(t) { return s(t).toLowerCase().replace(/[^0-9a-z가-힣]/g, ""); }

  // Returns {y,m,d} or null for an unparseable date; accepts 2026.02.13,
  // 2026-02-13, 2026.02, 2026 (with optional trailing dot).
  function parseDate(v) {
    var m = s(v).trim().match(/^((?:19|20)\d\d)(?:[.\-/]\s?(\d{1,2})(?:[.\-/]\s?(\d{1,2}))?)?\.?$/);
    if (!m) return null;
    var y = +m[1], mo = m[2] ? +m[2] : 0, d = m[3] ? +m[3] : 0;
    if (mo && (mo < 1 || mo > 12)) return null;
    if (d && (d < 1 || d > new Date(y, mo, 0).getDate())) return null;
    return { y: y, m: mo, d: d, key: y * 10000 + mo * 100 + d };
  }

  function textIssues(v) {
    var t = s(v);
    if (!t) return null;
    if (t !== t.trim()) return "앞뒤 공백";
    if (/ {2,}/.test(t)) return "공백 두 칸";
    if (/[\r\n\t]/.test(t)) return "줄바꿈/탭 포함";
    if (/\uFFFD|&amp;|&lt;|&gt;|&#\d+;|<\/?[a-z][^>]*>/i.test(t)) return "깨진 문자/HTML 코드";
    if (/\?{2,}/.test(t)) return "물음표 반복(글자 깨짐?)";
    return null;
  }

  function checkLink(link) {
    var t = s(link).trim();
    if (!t) return null;
    if (!/^https?:\/\/\S+$/.test(t)) return "링크 형식 오류(http로 시작해야 함)";
    var doi = t.match(/doi\.org\/(10\.\d{4,9}\/\S+)$/i);
    if (/doi\.org/i.test(t) && !doi) return "DOI 형식 오류";
    if (doi) {
      var ieee = doi[1].match(/^10\.1109\/[a-z0-9-]+\.(\d{4})\.(\d+)$/i);
      // IEEE DOI suffixes: 6 digits up to ~2005, 7 digits after, 8 digits since ~2020.
      if (ieee && (ieee[2].length < 6 || (ieee[2].length === 6 && +ieee[1] >= 2006))) return "DOI가 잘림 (링크가 열리지 않음)";
      if (/[.,;)]$/.test(doi[1])) return "DOI 끝에 문장부호";
    }
    return null;
  }

  function check(tab, rows) {
    var out = [];
    function flag(i, field, reason) { out.push({ index: i, field: field, reason: reason }); }
    var isPatent = tab === "patent";
    var isJournal = /journal$/.test(tab);
    var isConf = /conference$/.test(tab);
    var seenTitle = {}, seenLink = {}, seenNo = {}, seenReg = {};

    rows.forEach(function (r, i) {
      // Skip rows that are entirely empty.
      var any = Object.keys(r).some(function (k) { return !blank(r[k]); });
      if (!any) return;

      Object.keys(r).forEach(function (k) {
        var why = textIssues(r[k]);
        if (why) flag(i, k, why);
      });

      if (blank(r.title)) flag(i, "title", "제목 비어 있음 (사이트에 안 보임)");
      else {
        // Patents: the same invention is filed in several countries, so only
        // the same title in the same country counts as a duplicate.
        var nt = (isPatent ? s(r.country).trim() + "|" : "") + norm(r.title);
        if (seenTitle[nt] !== undefined) flag(i, "title", (isPatent ? "같은 국가에 중복 제목 (" : "중복 제목 (") + (seenTitle[nt] + 2) + "행과 같음)");
        else seenTitle[nt] = i;
      }

      if (isPatent) {
        if (blank(r.inventors)) flag(i, "inventors", "발명자 비어 있음");
        if (blank(r.country)) flag(i, "country", "국가 비어 있음");
        if (blank(r.application_no)) flag(i, "application_no", "출원번호 비어 있음");
        var f = parseDate(r.filed), g = parseDate(r.registered);
        if (blank(r.filed)) flag(i, "filed", "출원일자 비어 있음");
        else if (!f || !f.d) flag(i, "filed", "날짜 형식 오류 (YYYY.MM.DD)");
        var registered = /등록|registered|granted/i.test(s(r.status));
        if (registered && blank(r.registration_no)) flag(i, "registration_no", "상태는 '등록'인데 등록번호 없음");
        if (registered && blank(r.registered)) flag(i, "registered", "상태는 '등록'인데 등록일자 없음");
        if (!blank(r.registered) && (!g || !g.d)) flag(i, "registered", "날짜 형식 오류 (YYYY.MM.DD)");
        if (f && g && g.key < f.key) flag(i, "registered", "등록일자가 출원일자보다 빠름");
        if (g && g.y > THIS_YEAR) flag(i, "registered", "미래 날짜");
        if (!blank(r.registration_no)) {
          var key = s(r.country).trim() + "|" + s(r.registration_no).replace(/\D/g, "");
          if (seenReg[key] !== undefined) flag(i, "registration_no", "중복 등록번호 (" + (seenReg[key] + 2) + "행과 같음)");
          else seenReg[key] = i;
        }
        return;
      }

      // Papers
      var y = s(r.year).trim();
      if (!y) flag(i, "year", "연도 비어 있음");
      else if (!/^\d{4}$/.test(y) || +y < FIRST_YEAR || +y > THIS_YEAR + 1) flag(i, "year", "연도 값 이상");
      if (blank(r.authors)) flag(i, "authors", "저자 비어 있음");
      else if (/[,;]\s*$|^\s*[,;]|,\s*,/.test(s(r.authors))) flag(i, "authors", "저자 목록 쉼표 오류");
      if (blank(r.venue)) flag(i, "venue", (isJournal ? "학술지" : "학회") + " 이름 비어 있음");

      if (!blank(r.no)) {
        var n = s(r.no).trim();
        if (!/^\d+(\.0+)?$/.test(n)) flag(i, "no", "번호가 숫자가 아님");
        else if (seenNo[+n] !== undefined) flag(i, "no", "중복 번호 (" + (seenNo[+n] + 2) + "행과 같음)");
        else seenNo[+n] = i;
      }

      if (!blank(r.date)) {
        var d = parseDate(r.date);
        if (!d) flag(i, "date", "날짜 형식 오류");
        else if (/^\d{4}$/.test(y) && d.y !== +y) flag(i, "date", "날짜의 연도(" + d.y + ")가 연도 칸(" + y + ")과 다름");
      }

      // A year written in the conference name should match the year column.
      if (isConf && /^\d{4}$/.test(y)) {
        var vy = s(r.venue).match(/(?:19|20)\d\d/g);
        if (vy && vy.indexOf(y) < 0) flag(i, "venue", "학회 이름의 연도(" + vy.join(",") + ")가 연도 칸(" + y + ")과 다름");
      }

      var linkWhy = checkLink(r.link);
      if (linkWhy) flag(i, "link", linkWhy);
      else if (!blank(r.link)) {
        var nl = s(r.link).trim().toLowerCase();
        if (seenLink[nl] !== undefined) flag(i, "link", "중복 링크 (" + (seenLink[nl] + 2) + "행과 같음)");
        else seenLink[nl] = i;
      }

      if (tab === "international_journal") {
        var early = /early\s*access/i.test(s(r.note));
        if (!early && /^\d{4}$/.test(y) && +y >= VOL_PAGES_FROM) {
          if (blank(r.volume)) flag(i, "volume", "권(Volume) 비어 있음 — 출판됐으면 입력, 아니면 비고에 Early Access");
          if (blank(r.pages)) flag(i, "pages", "페이지 비어 있음 — 출판됐으면 입력, 아니면 비고에 Early Access");
        }
        if (blank(r.link)) flag(i, "link", "DOI 링크 비어 있음");
      }
    });
    return out;
  }

  function fieldOf(header) { return HEAD[s(header).trim().toLowerCase()] || null; }

  return { check: check, fieldOf: fieldOf, HEAD: HEAD };
})();

if (typeof module !== "undefined") module.exports = EMC_CHECK;
