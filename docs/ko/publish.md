# 미리 보기와 배포

## 수정 결과 확인

[새 책](start.md)을 만든 뒤 상위 디렉터리에서 `folio dev notes/folio.toml`을 실행합니다. 로컬 서버는 루프백에서만 연결을 받고 빌드가 성공하면 페이지를 갱신합니다. 리눅스에서는 inotify를 사용합니다. macOS와 Windows에서는 250밀리초마다 파일 정보를 확인합니다. Ctrl+C로 종료합니다.

포트를 바꾸려면 POSIX 셸에서 `FOLIO_PORT=4180 folio dev notes/folio.toml`을 실행하세요. PowerShell에서는 Folio를 시작하기 전에 `$env:FOLIO_PORT = "4180"`을 설정하세요.

## 새 출력 디렉터리에서 확인

```sh
folio build notes/folio.toml --out preview
folio serve preview
```

아직 사용하지 않은 출력 디렉터리를 지정하세요. `--out` 경로는 현재 작업 디렉터리 기준입니다. 빌드는 새로 생성한 경로만 덮어쓰므로 예전 파일이 남을 수 있습니다. 표시된 주소에서 장 링크를 열고 제목을 검색하세요. 정적 서버는 다시 빌드하지 않고 기존 파일을 보여 줍니다.

## 파일 올리기

글꼴과 검색 색인을 포함한 `preview/`의 내용물을 올리세요. 상대 경로라서 프로젝트 하위 디렉터리에서도 링크가 동작합니다. Folio 저장소에서 수식을 미리 렌더링하려면 업로드 전에 `node runtime/typeset.cjs preview`를 실행합니다. 생략하면 수식이 있는 페이지에서 동봉한 KaTeX를 불러옵니다.
