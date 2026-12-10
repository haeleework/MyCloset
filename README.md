# 오늘의 옷장 · ClosetAgent

보유한 옷으로 날씨와 일정에 맞는 코디를 추천하는 앱입니다. 소스 버전은 [package.json](package.json)의 `version`에 기록합니다.

## 0.27.1 변경 내역

2026년 12월 10일. 이전 GitHub 버전 0.27.0(`26240e2`)에서 ‘오늘 챙길 것’ 수정과 옷장 저장·추천 코드 정리를 반영했습니다. [두 버전의 코드 차이](https://github.com/haeleework/MyCloset/compare/26240e2bc35dd0f31b9e3f25ec0e4ccaa7cf859f...32045d4a92cbb5e1800f8c6ad15ad4f26f86eb6f)

| 영역 | 0.27.0에서 달라진 점 |
| --- | --- |
| 기기에서 추천 계산 | 서버 연결이 끊기거나 구매 후보를 비교할 때 조합을 하나씩 만들고 최대 2,000개까지 비교합니다. 상한에 도달해 일부만 비교했다면 화면에 안내합니다. |
| 옷장 저장 | 두 탭에서 같은 옷을 편집하면 오래된 탭에 새로고침을 안내해 먼저 저장한 편집을 보호합니다. 저장이 중단되거나 공간이 부족하면 입력창에서 다시 시도할 수 있습니다. 기기 백업과 복원 위치도 한 번에 저장합니다. |
| 날씨와 준비물 | 자동 예보를 기본으로 사용합니다. 추천 화면에 각 활동 지역의 기온·강수 확률과 예보가 없는 지역을 구분해 표시합니다. ‘오늘 챙길 것’은 낮·저녁 활동 시간에 맞춰 겉옷·우산·눈 안내를 갱신합니다. 직접 입력이나 체험 날씨를 선택하면 그 값과 출처를 표시합니다. |
| 일정과 다른 조합 | ‘발표 취소, 오늘은 산책’이나 평범한 저녁 식사에는 일상복을 추천할 수 있습니다. 정장 필수 면접이나 출근 신발 조건 때문에 추천이 비면 이유를 표시합니다. ‘다른 조합’은 실제로 볼 수 있는 목록을 한 바퀴 돌았을 때 안내합니다. |
| 코드 구조와 버전 | 기기 저장은 `local-closet-store.js`, 날씨 화면 표시는 `frontend-weather.js`로 분리했습니다. 동일한 지역·예보를 다시 조회할 때 중복 저장을 줄였고, 화면과 서버 시작 기록이 같은 앱 버전을 표시하도록 했습니다. |

**검증 결과.** 자동 검사 356건, 로컬 데이터베이스 검사 46건, 사진을 포함한 옷 등록부터 새 탭에서 착용 기록을 다시 여는 사용자 흐름 10단계를 통과했습니다. 같은 옷 9개와 같은 20~22℃에서 산책의 1순위는 청바지·운동화였고, 정장 필수 면접에서는 슬랙스·구두로 바뀌었습니다.

**남은 확인 사항.** 응답 시간과 메모리 사용량의 개선 폭은 측정하지 않았습니다. 실물 휴대폰 시험은 미검증이며 가디건 두께에 따른 추천 판단은 보류했습니다. 새 사진을 클라우드에 올리다 중단했을 때 다른 기기에서 직전 백업을 복원하는 문제도 남아 있습니다.

### 이전 버전 0.27.0

2026년 10월 8일에 옷 추가 화면에 Gemini 사진 분석과 선택적 배경 제거를 연결했습니다. 원본을 보관하고 처리용 사본은 긴 변 1,600px·2.5MB 이하로 변환합니다. 로컬·배포본의 사진·텍스트 호출은 Supabase의 같은 5,000원 추정 예산을 사용합니다. 정식 계정·기기 간 복구는 후속 범위입니다.

## 현재 상태

- 날씨·복장 필수조건, 색 점수, Top 5 추천, 편안함 우선 조정, 사용자/개발자 화면이 구현됐습니다.
- Supabase DB 18개 표와 비공개 사진 버킷, 소유권 정책, 공동 예산 함수가 생성됐습니다. 사진·분석 결과·생활·기록의 수동 전체 저장/복원과 실제 API 검증을 완료했습니다. 개인 자료 이전은 아직 하지 않았습니다.
- 이 저장소는 최신 소스와 필수 문서를 정리한 버전입니다. **Vercel 요청 처리와 정적 화면 빌드를 분리했습니다.** 설정 및 배포 확인은 [배포 문서](docs/DEPLOYMENT.md)에 구분했습니다.

## 로컬 실행

Node.js 24를 설치한 환경에서 이 폴더를 터미널로 열고 다음 명령을 실행합니다.

```sh
npm ci
npm start
```

브라우저에서 http://127.0.0.1:4331 을 엽니다. 이미 같은 포트로 실행 중인 앱이 있다면 그 앱을 유지하고 PORT를 다른 번호로 설정합니다. 주소·포트가 바뀌면 기존 브라우저 옷장이 자동으로 옮겨지지 않습니다. 처음에는 화면의 ‘12개 옷장으로 체험하기’를 사용할 수 있습니다.

기본 저장 방식은 local, Gemini는 기본 비활성입니다. 설정이 필요하면 이 폴더에 직접 .env를 만들고 아래 이름에 해당하는 값을 넣습니다. .env는 GitHub에 올리지 않습니다. 설정 변경 후 서버를 다시 시작합니다.

| 설정 | 용도 |
| --- | --- |
| PORT | 기본 4331, 다른 로컬 서버와 겹치지 않는 번호 |
| CLOSET_TEST_MODE | 1이면 Gemini와 날씨·공휴일 배경 수집 중지 |
| KMA_SERVICE_KEY / KMA_PROVIDER | 기상청 인증값 / 기본 data |
| KASI_SERVICE_KEY | 공휴일 인증값 |
| CLOSET_STORAGE_MODE | 기본 local; 사진 포함 클라우드 저장을 사용할 때 supabase |
| CLOSET_AUTH_MODE | demo이면 이메일/비밀번호 없는 전용 저장 공간 자동 연결 |
| CLOSET_RECOMMENDATION_MODE | local이면 클라우드 저장 전에도 현재 브라우저 옷장으로 추천 |
| SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY | 프로젝트 주소 / 공개용 키. 관리자 키는 넣지 않음 |
| CLOSET_ENABLE_OBSERVATIONS | 1이면 관측 온습도 연결 활성화 |
| CLOSET_ENABLE_GEMINI / GEMINI_API_KEY | 유료 호출을 명시적으로 활성화할 때 1 / 비밀 인증값 |
| CLOSET_BUDGET_DIR | 공동 API가 없는 로컬에서만 사용. 이미 이전한 원장을 새 예산으로 재사용하지 않음 |

CLOSET_TEST_MODE는 모든 외부 통신을 막는 설정이 아닙니다. 자동 검사에서는 별도의 네트워크 차단 도구를 사용합니다. 프로그램 설정값을 외부로 공개하지 마세요.

## 발표자료와 시연 영상

| 자료 | GitHub 파일 확인 | 원본 다운로드 |
| --- | --- | --- |
| 신혜리 · MyCloset 발표자료 (PowerPoint) | [파일 확인](https://github.com/haeleework/MyCloset/blob/main/docs/presentations/MyCloset-presentation.pptx) | [PPTX 다운로드](https://raw.githubusercontent.com/haeleework/MyCloset/main/docs/presentations/MyCloset-presentation.pptx) |
| MyCloset 모바일 시연 영상 | [파일 확인](https://github.com/haeleework/MyCloset/blob/main/docs/presentations/MyCloset-demo.mp4) | [MP4 다운로드](https://raw.githubusercontent.com/haeleework/MyCloset/main/docs/presentations/MyCloset-demo.mp4) |

두 파일 모두 사용자 제공 원본과 내용이 같습니다. 링크 호환성을 위해 저장소 파일명만 영문으로 정리했습니다. GitHub에서 미리보기가 나오지 않으면 원본 다운로드를 이용해주세요. 발표자료는 PowerPoint에서, 영상은 동영상 재생 앱에서 열 수 있습니다.

## 문서

- [제품 요구사항](docs/PRD.md) · [기능 명세](docs/SPEC.md)
- [추천 규칙](docs/RECOMMENDATION-RULES.md) · [사용 방법](docs/USER-GUIDE.md)
- [DB 구조와 필드 대응](docs/DATA.md) · [기존 옷장 이전 계획](docs/DATA-IMPORT.md)
- [Vercel 배포 전환](docs/DEPLOYMENT.md) · [검증 방법과 범위](docs/TESTING.md)
- [사용한 외부 구성 요소](THIRD_PARTY.md)

## GitHub에 올리는 범위

**이 폴더의 내용만 저장소 최상위로 사용합니다.** 바깥 워크샵 폴더 전체를 업로드하지 않습니다. 구버전·작업일지·조사 자료·저장 지점·개인 사진·실제 계정 자료·비밀 설정은 포함하지 않았습니다. fixtures의 작은 사진은 EXIF 검사에 쓰는 합성 회색 이미지입니다.

.gitignore는 비밀 설정, 설치 패키지, 캐시, 로그, 개인 백업, 검사 결과를 제외합니다. 웹사이트에서 파일을 직접 끌어 올리는 방식은 이 규칙을 자동으로 적용하지 않을 수 있으므로 Git이 표시하는 변경 목록을 확인하고 업로드합니다. 제외 파일을 강제로 추가하지 않습니다. GitHub 저장소는 [haeleework/MyCloset](https://github.com/haeleework/MyCloset)입니다. Vercel 프로젝트 haelee/mycloset과 main 자동 배포 연결을 완료했습니다. 공개 주소는 https://mycloset-fawn.vercel.app 입니다.

공동 비용 연결: `CLOSET_BUDGET_API_URL`, `CLOSET_BUDGET_API_TOKEN`을 서버 설정으로 사용합니다. Vercel에는 `GEMINI_API_KEY`, `CLOSET_ENABLE_GEMINI=1`도 필요합니다. 실제 비밀값은 Git에 넣지 않습니다.
