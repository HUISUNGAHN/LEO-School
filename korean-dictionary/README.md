# LEO LEARNING

아티팩트: https://claude.ai/artifact/S3Xp3BadGv3qn99112XCkR (만든 사람만 열 수 있음)

세 화면으로 나뉩니다.

## 홈

최근 기록(레슨, 찾아본 낱말), 이번 주 경험치, 배움 진도, 저장한 말을 봅니다.

## 배움

- 5개 섹션, 75개 단원, 750개 레슨(단원마다 10개). 낱말 1,500개와 문장 450개로 문제를 만듭니다.
- 포인트는 7개입니다. 틀릴 때마다 하나씩 줄고, 다 쓰면 레슨을 할 수 없습니다. 한 시간에 하나씩 다시 찹니다.
- 레슨은 차례대로 열립니다. 아는 내용이면 섹션 건너뛰기 시험을 볼 수 있습니다(세 문제까지 틀려도 통과).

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
| `data/course.json` | 배움 원고를 묶은 파일 |
| `entries/*.txt` | 직접 쓴 풀이 원고. 한 줄에 낱말 하나 |
| `data/words.json` | 원고를 묶은 파일 |
| `data/idx`, `core.txt`, `en.txt` | 낱말, 한자, 영어 찾기 목록 |
| `data/ref` | 풀이를 쓸 때 사실을 확인하는 참고 자료(짧게 줄인 사전 뜻 포함) |
| `data/hanja.json` | 한자 훈음 |
| `scripts/` | 자료를 만드는 스크립트 |

## 실행과 추가

파일을 바로 열면 자료를 읽지 못하니 이 폴더에서 `python3 -m http.server`를 켜고 접속하세요. 이때는 Claude 풀이 기능 없이 직접 쓴 풀이와 사전 정보만 보입니다.

풀이를 더하려면 `entries/`에 줄을 추가하고 `python3 -I scripts/build_words.py .`를 실행합니다. 한자 음과 칸 수를 검사합니다. 배움 원고(`course/`)를 고쳤으면 `python3 -I scripts/build_course.py .`를 실행합니다.

## 출처와 이용 조건

- 국립국어원 표준국어대사전, 한국어기초사전, 우리말샘: [CC BY-SA 2.0 KR](https://creativecommons.org/licenses/by-sa/2.0/kr/). [spellcheck-ko/korean-dict-nikl](https://github.com/spellcheck-ko/korean-dict-nikl)에서 받아 표제어를 고르고 뜻을 줄였습니다. 예문은 한국어기초사전의 것만 뜻마다 하나씩 `ref`에 실었고, 출판물 인용이 섞인 다른 두 사전의 예문은 싣지 않았습니다. 직접 쓴 카드(`entries/`, `words.json`)의 뜻풀이도 이 사전들을 본떠 썼습니다. 따라서 `entries/`와 `data/`의 `idx`, `ref`, `core.txt`, `en.txt`, `words.json`도 같은 조건을 따릅니다.
- 한자 훈음: [libhangul](https://github.com/libhangul/libhangul) hanja.txt, Copyright (c) 2005,2006 Choe Hwanjin, BSD 3-Clause. 전문은 `LICENSE-libhangul.txt`.
