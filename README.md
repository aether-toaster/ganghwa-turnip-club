# 강화순무클럽 — 배포 준비 수정본

강화도 방문객이 다른 사람의 순무를 보고, 자신의 마음을 한 포기 심는
모바일 웹앱입니다. 원본 프로토타입의 디자인과 흐름은 유지하면서 공개
배포에 필요한 공유 저장, 실제 위치 확인, 접근성 및 반응형
문제를 수정했습니다.

## 달라진 점

- 방문객의 순무를 브라우저가 아닌 공유 D1 데이터베이스에 저장합니다.
- 테스트용 가짜 GPS와 디버그 UI를 제거하고 실제 위치만 사용합니다.
- 여섯 장소의 임시 좌표를 2026-07-25 확인 좌표로 교체했습니다.
- 320×568 화면과 가로 모드에서 심기 화면 전체를 스크롤할 수 있습니다.
- 화면 전환 시 제목에 포커스를 옮겨 스크린리더에 새 화면을 알립니다.
- 존재하지 않던 흙 이미지 요청을 제거해 404를 없앴습니다.
- 원본 백업 이미지는 배포 자산에서 제외해 이미지 폴더를 약 1.4MB로 줄였습니다.
- 메타 설명, 공유 카드, 아이콘, robots 설정과 기본 보안 헤더를 추가했습니다.

## 로컬 실행

Node.js 22.13 이상에서 실행합니다.

```bash
npm install
npm run dev
```

개발 서버가 알려주는 로컬 주소를 브라우저에서 엽니다. 로컬 D1 저장소가
자동으로 준비되며, QR 진입은 다음처럼 확인할 수 있습니다.

```text
http://localhost:3000/?place=sochang
```

장소 ID:

- `sochang`
- `jouyang`
- `cathedral`
- `dongmun`
- `gwangseong`
- `daeryong`

실제 위치 권한은 `localhost` 또는 HTTPS 주소에서만 사용할 수 있습니다.

## 배포 전 운영 확인

1. HTTPS 주소로 배포합니다.
2. D1 바인딩 이름은 `.openai/hosting.json`의 `DB`를 유지합니다.
3. 샘플 순무 20개를 실제 서비스에서도 노출할지 결정합니다.
4. 장소가 이전되거나 출입 지점이 바뀌면 `public/data.js`의 좌표와 반경을 재확인합니다.

## 본문 폰트 (Pretendard)

보안 정책(CSP)이 `font-src 'self'` 라 외부 CDN 에서 폰트를 못 받아옵니다.
그래서 폰트 파일을 저장소 안에 직접 두고 씁니다.

- 파일: `public/assets/fonts/PretendardVariable.subset.woff2` (447KB)
- 설정: `app/globals.css` 맨 위 `@font-face`
- 미리 받기: `app/layout.tsx` 의 `<link rel="preload" ... as="font">`

전체 Pretendard 는 2.0MB 라 모바일에 무거워서, **상용 한글 2,350자(KS X 1001)
+ 영문 + 기호**만 남겨 447KB 로 줄였습니다. 앱의 모든 문구와 샘플 방명록이
빠짐없이 들어가는 것을 확인했습니다.

아주 드문 한글(예: `뷁`, `똠`)을 방문객이 쓰면 그 글자만 시스템 고딕으로
표시됩니다. 모든 한글(11,172자)을 담고 싶으면 아래처럼 다시 만들면 됩니다.
파일은 약 1.7MB 가 됩니다.

```bash
pip install fonttools brotli
curl -L -o full.woff2 "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/packages/pretendard/dist/web/variable/woff2/PretendardVariable.woff2"
pyftsubset full.woff2 --flavor=woff2 --layout-features='*' --name-IDs='*' \
  --unicodes="U+0020-007E,U+00A0-00FF,U+1100-11FF,U+3130-318F,U+AC00-D7A3" \
  --output-file=public/assets/fonts/PretendardVariable.subset.woff2
```

## 데이터 구조

- `entries`: 방문객이 심은 공유 순무

사용자의 현재 위치는 가까운 장소를 추천하는 브라우저 내부 계산에만
사용하며 서버에 저장하지 않습니다.

## 검증

```bash
npm run build
npm test
npm run lint
```
