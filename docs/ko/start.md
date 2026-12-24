# 설명서 만들고 미리 보기

리눅스에서 jpm을 설치하고 `notes`가 없는 디렉터리에서 실행하세요.

```sh
jpm install folio
folio init notes
folio dev notes/folio.toml
```

[미리 보기](http://127.0.0.1:4173/)를 열고 `notes/docs/README.md`의 첫 제목을 고쳐 저장하세요. 페이지가 갱신되면 Ctrl+C로 종료합니다. `folio build notes/folio.toml`을 실행하고 `notes/dist/` 안의 파일을 배포하세요.

[문제 해결](troubleshooting.md)
