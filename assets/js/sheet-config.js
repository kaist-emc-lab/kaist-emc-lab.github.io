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
  /*
    Gallery posts written on the website ("글쓰기" on the Gallery page).
    Setup steps: tools/gallery-write/README.md. While CLIENT_ID or ENDPOINT is
    empty, the write button stays hidden. Neither value is a secret.
      TAB        spreadsheet tab the posts are stored in
      CLIENT_ID  Google OAuth client ID of the sign-in button
      ENDPOINT   address of the deployed Apps Script web app (ends with /exec)
  */
  GALLERY: { TAB: "Gallery", CLIENT_ID: "", ENDPOINT: "" },
};
