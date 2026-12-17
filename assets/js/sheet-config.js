/*
  Google Sheets connection for the Publications and Projects pages.
  SHEET_ID is the long id in the spreadsheet address:
    https://docs.google.com/spreadsheets/d/<SHEET_ID>/edit
  The spreadsheet must be shared as "Anyone with the link: Viewer".
  Tab names must match the names below. Leave SHEET_ID empty to use
  data/publications.json only.
*/
window.EMC_SHEET = {
  SHEET_ID: "1d472GkLk1vL2sSGU6xKRTBHad03V7Ywn1Z2V1Ly2EWE",
  TABS: {
    international_journal: "International Journal",
    domestic_journal: "Domestic Journal",
    international_conference: "International Conference",
    domestic_conference: "Domestic Conference",
    patent: "Patent",
  },
  PROJECT_TABS: { ongoing: "Ongoing Project", finished: "Finished Project" },
  // News / Gallery posts written through the write page (tools/apps-script)
  POST_TABS: { news: "News", gallery: "Gallery" },
  // Address of the write page (Apps Script web app, opens for the lab account only). Empty = link hidden.
  WRITE_URL: "https://script.google.com/macros/s/AKfycbxfDS_SjDztmnZ1vmf-Bn8hByr_ID2b2SzOf1ANIloiD6i03P4gN72qqErC4lixEpz3pQ/exec",
};
