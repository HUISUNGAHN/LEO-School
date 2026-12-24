# 한국어 어휘 사전

아티팩트: https://claude.ai/artifact/S3Xp3BadGv3qn99112XCkR (만든 사람만 열 수 있음)

한국어 낱말 403,083개를 찾아 뜻, 영어, 한자 훈음, 비슷한말, 반대말, 예문, 맥락을 보는 프로그램입니다.

- **직접 쓴 풀이**: `entries/`에 193개. 뜻, 예문, 맥락을 Claude가 새로 썼습니다.
- **나머지 낱말**: 한자 훈음, 품사, 비슷한말, 반대말(사전에 있는 경우)과 영어(약 5만 개)가 바로 나옵니다. 뜻풀이, 예문, 맥락은 claude.ai에서 낱말을 열 때 Claude가 새로 쓰고 저장합니다.
- 낱말마다 네이버 사전 링크가 있습니다.

## 구성

| 경로 | 내용 |
|---|---|
| `index.html`, `app.js` | 프로그램 |
| `entries/*.txt` | 직접 쓴 풀이 원고. 한 줄에 낱말 하나 |
| `data/words.json` | 원고를 묶은 파일 |
| `data/idx`, `core.txt`, `en.txt` | 낱말, 한자, 영어 찾기 목록 |
| `data/ref` | 풀이를 쓸 때 사실을 확인하는 참고 자료(짧게 줄인 사전 뜻 포함) |
| `data/hanja.json` | 한자 훈음 |
| `scripts/` | 자료를 만드는 스크립트 |

## 실행과 추가

파일을 바로 열면 자료를 읽지 못하니 이 폴더에서 `python3 -m http.server`를 켜고 접속하세요. 이때는 Claude 풀이 기능 없이 직접 쓴 풀이와 사전 정보만 보입니다.

풀이를 더하려면 `entries/`에 줄을 추가하고 `python3 -I scripts/build_words.py .`를 실행합니다. 한자 음과 칸 수를 검사합니다.

## 출처와 이용 조건

- 국립국어원 표준국어대사전, 한국어기초사전, 우리말샘: [CC BY-SA 2.0 KR](https://creativecommons.org/licenses/by-sa/2.0/kr/). [spellcheck-ko/korean-dict-nikl](https://github.com/spellcheck-ko/korean-dict-nikl)에서 받아 표제어를 고르고 뜻을 줄였습니다. 사전의 예문은 싣지 않았습니다. 따라서 `data/`의 `idx`, `ref`, `core.txt`, `en.txt`도 같은 조건을 따릅니다.
- 한자 훈음: [libhangul](https://github.com/libhangul/libhangul) hanja.txt, Copyright (c) 2005,2006 Choe Hwanjin, BSD 3-Clause. 전문은 `LICENSE-libhangul.txt`.
