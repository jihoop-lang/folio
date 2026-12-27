# Folio

마크다운으로 검색 가능한 한영 문서를 만들고 Jihoop 실습을 넣어 보세요.

- [첫 문서 만들기](start.md)
- [예제 보기](#예제)

## 가이드

- [문서 작성](writing.md) ![](@/jihoop/typewriter.svg) 목차 순서를 정하고 장을 연결한 뒤 코드 블록과 수식을 넣습니다.
- [사이트 꾸미기](layout.md) ![](@/jihoop/board.svg) 테마를 고르고 언어별 메뉴와 HTML 레이아웃을 구성합니다.
- [미리 보기와 배포](publish.md) ![](@/jihoop/computer.svg) 수정한 내용을 로컬에서 확인하고 프로젝트 하위 경로에 배포합니다.

## 예제

빈 디렉터리에서 두 장짜리 설명서를 만들 때 사용하는 명령과 파일을 살펴보세요.

### 설명서 만들기

```sh
folio init notes
cd notes
folio dev
```

미리 보기 서버가 출력하는 주소를 여세요. [시작하기 →](start.md)

### 장 추가

```md
# Field notes

## Lessons

- [Boolean logic](boolean.md)
```

`docs/README.md`에 이 목록을 넣어 기본 예제와 연결합니다. [문서 작성 →](writing.md)

### 설명서 설정

```toml
title = "Field notes"
languages = "en ko"
output = "dist"
playground = "off"
```

한국어를 켜기 전에 `docs/ko/README.md`를 추가하세요. [사이트 꾸미기 →](layout.md)

## 참고 자료

- [API 문서 생성](reference.md) Jihoop의 공개 선언으로 검색 가능한 레퍼런스를 만듭니다.
- [문제 해결](troubleshooting.md) 목차 순서와 빠진 번역을 확인합니다.
- [Jihoop](https://jihoop-lang.github.io/jihoop/docs/ko/) Folio를 빌드하고 테스트 목록을 확인합니다.
- [GitHub ↗](https://github.com/jihoop-lang/folio) Folio 소스 코드와 예제, 테스트 계획을 살펴보세요.
