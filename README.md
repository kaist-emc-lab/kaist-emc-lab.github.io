# KAIST EMC Lab 홈페이지

https://kaist-emc-lab.github.io/ 의 소스입니다. 디자인은 [Oxford OMNI Lab](https://oxford-omni-lab.github.io/) 사이트(Lab Website Template, BSD-3) 형식을 따르고, 내용은 기존 emc.kaist.ac.kr 에서 옮겨왔습니다.

Jekyll을 쓰지 않는 정적 사이트입니다(`.nojekyll`). `data/*.json`을 고친 뒤 `python tools/build.py`를 실행하면 HTML이 다시 만들어집니다 (Python 3.12 이상, 추가 패키지 없음).

## 연구실적 (Publications)과 프로젝트 — 구글 시트 연동

Publications 페이지는 방문할 때마다 구글 시트에서 실적을 읽어 표시합니다. **시트에 행을 추가하면 홈페이지에 바로 반영됩니다.** 빌드나 커밋이 필요 없습니다.

- 시트 주소(ID)는 `assets/js/sheet-config.js`의 `SHEET_ID`에 있습니다.
- 탭 이름은 `International Journal`, `Domestic Journal`, `International Conference`, `Domestic Conference`, `Patent` 그대로 두세요. 첫 행(머리글)도 바꾸지 마세요.
- 시트는 "링크가 있는 모든 사용자: 뷰어"로 공유되어 있어야 합니다.
- 논문 탭의 `Link` 열에 주소를 넣으면 제목이 링크가 되고, `Note` 열에 `Early Access` 같은 문구를 넣으면 제목 옆에 배지로 표시됩니다. 정식 게재되면 `Note`를 지우고 Volume/Issue/Pages를 채우면 됩니다.
- Projects 페이지는 `Ongoing Project`, `Finished Project` 탭(열: Title, Sponsor, Start, End)을 읽습니다. 과제가 끝나면 행을 잘라서 `Finished Project` 탭 맨 위에 붙여 넣으면 됩니다.
- 시트를 읽지 못하면 `data/publications.json`, `data/projects.json`(이전 시점 사본)을 대신 보여줍니다.

## 그 밖의 내용 고치기

| 내용 | 파일 |
| --- | --- |
| 교수, 초빙교수(`visiting_professors`), 연구원, 학생, 졸업생 | `data/people.json` |
| 뉴스 / 갤러리 | `data/news.json`, `data/gallery.json` |
| 연구 분야 설명 | `data/research.json` |
| 협력기관, CAD 툴, 강의 | `data/misc.json` |
| 첫 화면 문구, 주소, 신입생 모집 안내 | `data/site.json` |

사진은 `files/` 아래에 넣고 JSON에 `/files/...` 경로로 적습니다. 초빙교수 예시:

```json
"visiting_professors": [{"name": "Hong Gildong", "affiliation": "Visiting Professor · OO University", "email": "", "photo": "/files/people/hong.jpg", "research": []}]
```

수정 후 `python tools/build.py` → 커밋 → 푸시하면 반영됩니다.

## 출처

디자인은 [Oxford OMNI Lab 웹사이트](https://github.com/oxford-omni-lab/oxford-omni-lab.github.io)를 바탕으로 했고, 그 사이트는 Greene Lab의 [Lab Website Template](https://github.com/greenelab/lab-website-template)(BSD 3-Clause)로 만들어졌습니다. 라이선스 전문은 `LICENSE-lab-website-template.md`에 있습니다.

## News / Gallery 글쓰기 (구글 계정 전용)

- 글쓰기 화면은 Google Apps Script 웹 앱입니다 (`tools/apps-script/Code.gs`, `Form.html` 이 원본). 연구실 구글 계정(emchompage)으로 로그인한 경우에만 열립니다 (배포 설정: 실행 = 나, 액세스 = 나만).
- 올린 글은 구글 시트 `EMC Lab Publications` 의 `News` / `Gallery` 탭에 한 줄씩 저장되고 (열: `ID, Date, Title, Body, Images, Created`), 사진은 구글 드라이브 `EMC Homepage Photos` 폴더(링크가 있는 모든 사용자: 뷰어)에 저장됩니다.
- 홈페이지는 `assets/js/posts.js` 가 이 두 탭을 읽어 기존 글 목록(정적 페이지)에 합쳐 보여 줍니다. 새 글의 주소는 `/news/post/#<ID>`, `/gallery/post/#<ID>` 입니다. 빌드나 push 없이 1~2분 안에 반영됩니다.
- 글 수정은 시트에서 해당 줄을 직접 고치면 됩니다. 삭제는 글쓰기 화면의 "삭제" 버튼(사진도 휴지통으로 이동) 또는 시트에서 줄 삭제. 탭 이름과 첫 줄(헤더)은 바꾸지 마세요.
- 글쓰기 화면 주소는 `assets/js/sheet-config.js` 의 `WRITE_URL` 에 넣으며, News / Gallery 페이지 아래 "글쓰기 (관리자)" 링크로 연결됩니다.
