# 📸 Pexels Custom Image Downloader

Chrome Extension으로 Pexels API를 활용하여 맞춤형 이미지 검색 및 다운로드를 지원합니다.

## ✨ 주요 기능

- **테이블 형식 입력**: Excel/Google Sheets에서 복사-붙여넣기로 여러 키워드 한번에 입력
- **선호 ID 우선순위**: 특정 이미지 ID를 우선적으로 배열
- **제외 ID 필터링**: 원하지 않는 이미지 제외 (와일드카드 `*` 지원)
- **자동 폴더 생성**: 키워드별로 자동으로 폴더 생성 및 정리
- **일괄 다운로드**: 필터링된 모든 이미지를 한번에 다운로드

## 🚀 설치 방법

### 1. 필수 파일 확인
프로젝트 폴더에 다음 파일들이 있는지 확인하세요:
- `manifest.json`
- `popup.html`
- `popup.css`
- `popup.js`
- `background.js`

### 2. 아이콘 파일 준비
다음 크기의 PNG 아이콘 파일들을 프로젝트 폴더에 추가해야 합니다:
- `icon16.png` (16x16)
- `icon48.png` (48x48)
- `icon128.png` (128x128)

*간단한 아이콘을 온라인에서 생성하거나, 기존 이미지를 사용할 수 있습니다.*

### 3. Chrome에 로드
1. Chrome 브라우저에서 `chrome://extensions/` 접속
2. 오른쪽 상단의 **개발자 모드** 활성화
3. **압축해제된 확장 프로그램을 로드합니다** 클릭
4. 이 프로젝트 폴더 선택

## 🔑 Pexels API Key 발급

1. [Pexels 웹사이트](https://www.pexels.com/) 방문
2. 회원가입 또는 로그인
3. [API 페이지](https://www.pexels.com/api/) 접속
4. "Get Started" 클릭하여 무료 API Key 발급
5. Extension에서 API Key 입력 및 저장

## 📖 사용 방법

### 1. 데이터 입력

#### 방법 A: Bulk Paste (권장)

Excel이나 Google Sheets에서 다음 형식으로 테이블을 만들고 복사-붙여넣기:

| Keyword | Preferred IDs | Ignore IDs |
|---------|---------------|------------|
| Grand Canyon | 2882603, 774123, 371572 | 33041, 1882017, 906092 |
| Dunedin | 27843765, 1260512 | * |
| Yellowstone National Park | 464398, 843556 | 34005859, 397854 |

**중요**: 각 열은 **탭(Tab)** 으로 구분되어야 합니다.

#### 방법 B: Manual Entry

"Input Mode"를 "Manual Entry"로 변경하고 각 키워드를 개별 입력

### 2. 파싱 및 검증

1. **Parse & Validate** 버튼 클릭
2. 파싱된 결과를 테이블 형태로 확인
3. 내용이 정확한지 검토

### 3. 이미지 검색

1. **🔍 Search Images** 버튼 클릭
2. 각 키워드별로 Pexels API 호출
3. 필터링 결과 확인:
   - Original count (API에서 받은 이미지 수)
   - Filtered count (필터링 후 이미지 수)
   - 각 이미지의 ID, 크기, URL

### 4. 다운로드

1. **⬇️ Download All Images** 버튼 클릭
2. 확인 대화상자에서 확인
3. 진행률 확인
4. 완료 후 다운로드 폴더 확인

## 📁 다운로드 폴더 구조

```
Downloads/
├── 1 Grand Canyon/
│   ├── GrandCanyon_1_2560x1440.jpg
│   ├── GrandCanyon_2_1920x1080.jpg
│   └── ...
├── 2 Dunedin/
│   ├── Dunedin_1_3840x2160.jpg
│   └── ...
└── 3 Yellowstone National Park/
    └── ...
```

## 🔧 필터링 로직

### Preferred ID 처리
- Preferred ID에 해당하는 이미지를 배열의 앞부분으로 이동
- 검색 결과에서 우선적으로 표시됨

### Ignore ID 처리

#### 일반 제외
```
ignore_id: 33041, 1882017, 906092
```
→ 해당 ID들을 결과에서 제외

#### 와일드카드 (*)
```
ignore_id: *
```
→ Preferred ID에 있는 이미지만 포함, 나머지 모두 제외

## 🎯 API 파라미터

- **query**: 검색 키워드
- **per_page**: 100 (최대 요청)
- **orientation**: landscape (가로 방향만)

## ⚠️ 주의사항

1. **API Rate Limit**: Pexels 무료 플랜은 시간당 200 요청 제한
2. **네트워크**: 많은 이미지 다운로드 시 시간이 소요될 수 있음
3. **파일명**: 키워드에 특수문자가 있을 경우 자동으로 제거됨
4. **중복 파일**: 동일한 파일명이 있으면 자동으로 번호 추가 (uniquify)

## 🐛 문제 해결

### API Key 오류
- API Key가 올바른지 확인
- Pexels 계정이 활성화되어 있는지 확인

### 파싱 오류
- Excel/Sheets에서 복사 시 탭 구분이 유지되는지 확인
- 각 행이 정확히 3개의 열을 가지고 있는지 확인

### 다운로드 실패
- Chrome 다운로드 권한이 부여되어 있는지 확인
- 다운로드 폴더에 충분한 저장 공간이 있는지 확인

## 📝 라이선스

이 프로젝트는 개인 사용을 위한 커스텀 도구입니다.

## 🙏 Credits

- [Pexels](https://www.pexels.com/) - 무료 고품질 이미지 제공
- Chrome Extensions API

---

Made with ❤️ for efficient image management

