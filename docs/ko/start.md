# 설명서 만들고 미리 보기

Folio 0.5.0은 리눅스 x86-64와 AArch64, Apple Silicon을 쓰는 macOS, Windows x64에서
동작합니다. Git과 [Jihoop 0.26.0 이상](https://jihoop-lang.github.io/jihoop/#install)을
준비한 뒤 `notes`가 없는
디렉터리에서 다음 명령을 실행하세요.
직접 설치하려면 [릴리스](https://github.com/jihoop-lang/folio/releases)의 압축을 풀고
`runtime/`은 `bin/`과 나란히 둡니다. `bin/`을 `PATH`에 추가하고 `folio init notes`부터 실행하세요.

```sh
jihoop install folio
folio init notes
folio dev notes/folio.toml
```

Windows 명령행에서는 `folio dev notes\folio.toml`로도 실행할 수 있습니다.
`folio.toml` 안에서는 `output = "out/site"`처럼 슬래시를 사용하세요.

[미리 보기](http://127.0.0.1:4173/)를 열고 `notes/docs/README.md`의 첫 제목을 고쳐 저장하세요. 페이지가 갱신되면 Ctrl+C로 종료합니다. `folio build notes/folio.toml`을 실행하고 `notes/dist/` 안의 파일을 배포하세요.

[문제 해결](troubleshooting.md)
