# LEO LEARNING

아티팩트: https://claude.ai/artifact/S3Xp3BadGv3qn99112XCkR (만든 사람만 열 수 있음)

네 화면으로 나뉩니다: 홈, 배움, 대결, 사전. 기본어(한국어, English)를 고르면 화면 글과 배울 수 있는 코스가 바뀝니다.

## 시작 화면과 알림

처음 열면 리오가 말풍선으로 코스, 배우는 까닭, 실력, 하루 목표, 알림 시각을 묻고 첫 레슨이나 실력 시험으로 데려갑니다. 홈의 '시작 화면' 버튼으로 다시 볼 수 있습니다.

알림은 세 가지입니다. 서버가 없으므로 프로그램이 꺼져 있을 때는 캘린더 알림만 옵니다.

- Claude 데스크톱 앱에서 이 아티팩트를 앱으로 설치하면 Windows와 Mac의 알림으로 옵니다.
- 웹사이트에서는 브라우저 알림이 오고, 탭이 열려 있어야 합니다.
- 캘린더 파일을 받아 일정에 넣으면 매일 그 시각에 캘린더가 알려 줍니다.

## 홈

코스 고르기, 최근 기록, 이번 주 XP, 배움 진도, 저장한 말을 봅니다.

## 배움

| 기본어 | 코스 |
|---|---|
| 한국어 | 영어(영국식), 미국식·인도식·호주식 영어, 불어, 독일어, 이탈리아어, 스페인어, 폴란드어, 중국어(간체·번체), 포르투갈어(브라질), 히브리어(유대어), 라틴어, 일본어, 한국어 깊이 배우기 |
| English | 한국어, 미국식·인도식·호주식 영어, 위의 다른 언어, 수학, 음악, 체스, 체커스, 럼미 |

- 코스마다 10개 단원, 300개 세션, 4,500개 레슨입니다. 세션마다 레슨 15개가 연습, 읽기, 듣기, 복습을 세 번 되풀이하고 마무리 세 개로 끝납니다. 예전 짜임(3,500레슨)의 기록은 처음 열 때 새 짜임으로 옮깁니다.
- 언어 코스는 주제마다 고른 낱말과 문장을 듣기, 쓰기, 짝 맞추기, 문장 만들기로 되풀이합니다. 원고는 Claude가 썼습니다.
- 수학, 음악, 게임 코스의 문제는 열 때마다 새로 만듭니다. 체스의 '가장 좋은 수'와 '한 수 메이트'는 `data/games/chess.json`에서 뽑습니다.
- 문제와 보기의 순서는 열 때마다 바뀌고, 문제마다 학습과 풀기 탭이 있습니다.
- 레슨 하나를 마치면 10XP와 1포인트를 받습니다. 포인트는 7개까지이고, 틀릴 때마다 하나 줄며, 한 시간에 하나씩 찹니다. 광고(자체 홍보 15초)를 보면 가득 찹니다.

## 대결

체스, 체커스, 럼미를 AI와 겨룹니다. 난이도는 네 가지입니다. AI는 `js/engines.js`에 있고 인터넷 없이 돌아갑니다.

## 사전

한국어 낱말 403,827개를 찾아 어휘 카드로 봅니다.

- **직접 쓴 풀이**: `entries/`에 193개. 국립국어원 사전의 뜻을 하나씩 대조해 본떠 썼습니다.
- **나머지 낱말**: 사전의 뜻과 한자 훈음, 품사, 비슷한말, 반대말(사전에 있는 경우), 영어(약 5만 개)가 바로 나옵니다. claude.ai에서 열면 Claude가 사전의 뜻과 예문을 본떠 쉬운 카드를 쓰고, 한 번 더 사전과 맞대어 검사한 뒤 저장합니다. 검사를 통과하지 못한 뜻은 사전의 뜻으로 바꾸고, 예문과 맥락은 뺍니다.
- 낱말마다 네이버 사전 링크가 있습니다.

## 구성

| 경로 | 내용 |
|---|---|
| `index.html`, `style.css`, `js/` | 프로그램 |
| `course/*.txt` | 배움 원고 |
| `data/course.json` | 한국어 깊이 배우기 원고를 묶은 파일 |
| `course/lang/*.txt`, `data/lang/` | 언어 코스 원고와 묶은 파일(`scripts/build_lang.py`) |
| `js/subjects.js`, `js/gamelessons.js` | 수학·음악, 체스·체커스·럼미 문제를 만드는 코드 |
| `js/start.js`, `js/remind.js`, `sw.js` | 시작 화면, 공부 알림 |
| `js/games.js`, `js/engines.js` | 대결 화면, 규칙과 AI |
| `data/games/chess.json` | 체스 문제(`scripts/build_chess.js`) |
| `entries/*.txt` | 직접 쓴 풀이 원고. 한 줄에 낱말 하나 |
| `data/words.json` | 원고를 묶은 파일 |
| `data/idx`, `core.txt`, `en.txt` | 낱말, 한자, 영어 찾기 목록 |
| `data/ref` | 풀이를 쓸 때 사실을 확인하는 참고 자료(짧게 줄인 사전 뜻 포함) |
| `data/hanja.json` | 한자 훈음 |
| `scripts/` | 자료를 만드는 스크립트 |

## 실행과 추가

파일을 바로 열면 자료를 읽지 못하니 이 폴더에서 `python3 -m http.server`를 켜고 접속하세요. 이때는 Claude 풀이 기능 없이 직접 쓴 풀이와 사전 정보만 보입니다.

풀이를 더하려면 `entries/`에 줄을 추가하고 `python3 -I scripts/build_words.py .`를 실행합니다. 한자 음과 칸 수를 검사합니다. 배움 원고(`course/`)를 고쳤으면 `python3 -I scripts/build_course.py .`를, 언어 원고(`course/lang/`)를 고쳤으면 `python3 scripts/build_lang.py`(pypinyin, opencc-python-reimplemented, korean_romanizer 필요)를 실행합니다.

## 출처와 이용 조건

- 국립국어원 표준국어대사전, 한국어기초사전, 우리말샘: [CC BY-SA 2.0 KR](https://creativecommons.org/licenses/by-sa/2.0/kr/). [spellcheck-ko/korean-dict-nikl](https://github.com/spellcheck-ko/korean-dict-nikl)에서 받아 표제어를 고르고 뜻을 줄였습니다. 예문은 한국어기초사전의 것만 뜻마다 하나씩 `ref`에 실었고, 출판물 인용이 섞인 다른 두 사전의 예문은 싣지 않았습니다. 직접 쓴 카드(`entries/`, `words.json`)의 뜻풀이도 이 사전들을 본떠 썼습니다. 따라서 `entries/`와 `data/`의 `idx`, `ref`, `core.txt`, `en.txt`, `words.json`도 같은 조건을 따릅니다.
- 한자 훈음: [libhangul](https://github.com/libhangul/libhangul) hanja.txt, Copyright (c) 2005,2006 Choe Hwanjin, BSD 3-Clause. 전문은 `LICENSE-libhangul.txt`.
