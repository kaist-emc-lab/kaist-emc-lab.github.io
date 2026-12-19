# KAIST EMC Lab 홈페이지

https://kaist-emc-lab.github.io/ 의 소스입니다. 디자인은 [Oxford OMNI Lab](https://oxford-omni-lab.github.io/) 사이트(Lab Website Template, BSD-3) 형식을 따르고, 내용은 기존 emc.kaist.ac.kr 에서 옮겨왔습니다.

Jekyll을 쓰지 않는 정적 사이트입니다(`.nojekyll`). `data/*.json`을 고친 뒤 `python tools/build.py`를 실행하면 HTML이 다시 만들어집니다 (Python 3.12 이상, 추가 패키지 없음).

## 연구실적 (Publications)과 프로젝트 — 구글 시트 연동

Publications 페이지는 방문할 때마다 구글 시트에서 실적을 읽어 표시합니다. **시트에 행을 추가하면 홈페이지에 바로 반영됩니다.** 빌드나 커밋이 필요 없습니다.

- 시트 주소(ID)는 `assets/js/sheet-config.js`의 `SHEET_ID`에 있습니다.
- 탭 이름은 `International Journal`, `Domestic Journal`, `International Conference`, `Domestic Conference`, `Patent` 그대로 두세요. 첫 행(머리글)도 바꾸지 마세요.
- 시트는 "링크가 있는 모든 사용자: 뷰어"로 공유되어 있어야 합니다.
- 논문 탭의 `Link` 열에 주소를 넣으면 제목이 링크가 되고, `Note` 열에 `Early Access` 같은 문구를 넣으면 제목 옆에 배지로 표시됩니다. 정식 게재되면 `Note`를 지우고 Volume/Issue/Pages를 채우면 됩니다.
- Projects 페이지는 `Ongoing Project`, `Finished Project` 탭(열: `Title, Sponsor, Start, End` 또는 `Organization, Acronym, Research area, Project name, Start, End`. 홈페이지에는 과제명, 기관, 기간만 표시)을 읽습니다. 과제가 끝나면 행을 잘라서 `Finished Project` 탭 맨 위에 붙여 넣으면 됩니다.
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

- 글쓰기 화면은 Google Apps Script 웹 앱입니다 (`tools/apps-script/Code.gs`, `Form.html` 이 원본). 연구실 구글 계정으로 로그인한 경우에만 열립니다 (배포 설정: 실행 = 나, 액세스 = 나만).
- 올린 글은 구글 시트 `EMC Lab Publications` 의 `News` / `Gallery` 탭에 한 줄씩 저장되고 (열: `ID, Date, Title, Body, Images, Created`), 사진은 구글 드라이브 `EMC Homepage Photos` 폴더(링크가 있는 모든 사용자: 뷰어)에 저장됩니다.
- 홈페이지는 `assets/js/posts.js` 가 이 두 탭을 읽어 기존 글 목록(정적 페이지)에 합쳐 보여 줍니다. 새 글의 주소는 `/news/post/#<ID>`, `/gallery/post/#<ID>` 입니다. 빌드나 push 없이 1~2분 안에 반영됩니다.
- 사진은 복사해서 글쓰기 화면에 Ctrl+V 로 붙여넣거나 파일을 끌어다 놓으면 추가됩니다(파일 선택도 가능). 추가한 사진을 누르면 빠집니다.
- 글 수정은 글쓰기 화면 아래 목록의 "수정" 버튼으로 합니다(제목·날짜·내용·사진, 뺀 사진은 휴지통으로 이동). 시트에서 해당 줄을 직접 고쳐도 됩니다. 삭제는 "삭제" 버튼(사진도 휴지통으로 이동) 또는 시트에서 줄 삭제. 탭 이름과 첫 줄(헤더)은 바꾸지 마세요.
- `Code.gs` 나 `Form.html` 을 고친 뒤에는 Apps Script 편집기에 두 파일 내용을 붙여넣고, 배포 > 배포 관리 > 연필 > 버전 "새 버전" > 배포 를 해야 글쓰기 화면에 반영됩니다(주소는 그대로).
- 글쓰기 화면 주소는 `assets/js/sheet-config.js` 의 `WRITE_URL` 에 넣으며, News / Gallery 페이지 아래 "글쓰기 (관리자)" 링크로 연결됩니다.
## 매일 자동 동기화 (검색 노출 · 백업)

`.github/workflows/sync-sheet.yml` 이 매일 새벽 3시 17분(한국 시간)에 `tools/sync_sheet.py` → `tools/build.py` 를 실행하고, 바뀐 것이 있으면 저장소에 커밋합니다. GitHub 저장소의 **Actions** 탭에서 `Sync sheet` → **Run workflow** 로 바로 실행할 수도 있습니다.

- 글쓰기 화면으로 올린 News / Gallery 글이 `data/news.json`, `data/gallery.json` 에 들어가고 사진은 `files/posts/` 로 복사됩니다. 그 글은 `/news/<ID>/` 같은 일반 페이지가 되어 검색엔진과 링크 미리보기에 잡힙니다. 기존 `/news/post/#<ID>` 주소로 들어오면 새 주소로 넘어갑니다.
- 이 글들의 원본은 계속 시트입니다. 시트에서 줄을 고치면 다음 실행 때 페이지가 바뀌고, 줄을 지우면 페이지와 사진도 지워집니다. `data/*.json` 에서 `"source": "sheet"` 인 항목은 직접 고치지 마세요 (다음 실행 때 덮어씁니다).
- `data/publications.json`, `data/projects.json` (시트를 읽지 못할 때 쓰는 사본)도 시트 내용으로 갱신됩니다.
- 시트를 읽지 못하거나 내용이 이상하면 (탭 없음, 줄 수 급감 등) 해당 부분은 건드리지 않고 실행이 실패로 표시됩니다. 사진을 내려받지 못한 글은 다음 날 다시 시도합니다.
- 저장소에 60일 동안 아무 변화가 없으면 GitHub이 예약 실행을 멈춥니다. Actions 탭에서 다시 켜면 됩니다.

