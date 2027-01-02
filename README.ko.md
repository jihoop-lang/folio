# Folio 0.7.0

[사용 설명서](https://jihoop-lang.github.io/folio/ko/) · [Jihoop 프로젝트](https://jihoop-lang.github.io/ko/) · [기여 안내](https://github.com/jihoop-lang/.github/blob/main/CONTRIBUTING.ko.md)

[English](README.md) · [jihoop 한국어 문서](https://jihoop-lang.github.io/jihoop/docs/ko/) · [실행과 증명 실습](https://jihoop-lang.github.io/jihoop/docs/ko/start/)

Folio는 Markdown 파일을 정적 웹사이트로 만드는 도구입니다.
[Jihoop Markdown 파서](https://github.com/jihoop-lang/markdown)로 각 장을 읽고
[HTML을 생성](src/markdown.jhp)하며 링크 처리, 검색 색인 작성, 라이브러리
레퍼런스 생성을 담당합니다. 본문에 수식과 jihoop 예제를 넣을 수 있습니다.
독자는 브라우저에서 직접 프로그램을 실행하고 증명을 검사할 수 있습니다.

## 첫 사이트 만들기

Git과 [Jihoop 0.26.0 이상](https://jihoop-lang.github.io/jihoop/#install)을
준비하고 `jihoop install folio`를 실행하세요.
`jihoop install https://github.com/jihoop-lang/folio.git`처럼 URL을 지정해도
명령과 템플릿, 테마, 정적 파일을 함께 설치합니다.
운영체제에 맞는 [릴리스](https://github.com/jihoop-lang/folio/releases)의
압축을 풀고 `bin/` 디렉터리를 `PATH`에 추가해도 됩니다.
[project.jhp](project.jhp)에 따라 `runtime/`은 `bin/`과 나란히 두세요.

Folio는 procfs가 있는 리눅스 x86-64와 AArch64, Apple Silicon을 쓰는 macOS,
Windows x64에서 동작합니다. 소스에서 빌드하려면 `jihoop fetch --locked`로
[jihoop.lock](jihoop.lock)에 고정된 파서를 한 번 받은 뒤 `jihoop build --offline`을
실행하세요. 해당 커밋이 로컬에 있다면 `jihoop fetch --locked --local markdown ../markdown`으로
오프라인에서도 준비할 수 있습니다. 빌드 결과를 옮길 때는 `out/`과
같은 위치에 `runtime/`을 두세요. Windows PowerShell에서는 다음과 같이 실행합니다.

```powershell
jihoop fetch --locked
jihoop build --offline
.\out\folio.exe init ".\out\한글 노트"
.\out\folio.exe build ".\out\한글 노트\folio.toml"
.\out\folio.exe dev ".\out\한글 노트\folio.toml"
```

Windows 명령행에서는 두 가지 경로 구분자를 모두 쓸 수 있습니다.
`folio.toml` 안에서는 `output = "out/site"`처럼 슬래시를 사용하세요.

리눅스에서 컴파일러와 실행기를 소스부터 준비하려면 두 저장소를 나란히 내려받으세요.

```sh
git clone https://github.com/jihoop-lang/jihoop.git
git clone https://github.com/jihoop-lang/folio.git
(cd jihoop && ./bootstrap/stage1)
export PATH="$PWD/jihoop/out:$PATH"
cd folio
jihoop fetch --locked
jihoop build --offline
jihoop build playground -- ../jihoop
out/folio init out/notes
out/folio dev out/notes/folio.toml
```

[미리보기](http://127.0.0.1:4173/)를 열고 새 프로젝트의 `docs/README.md`를 고쳐
저장하면 페이지가 갱신됩니다. `FOLIO_PORT`로 포트를 바꿀 수 있습니다.
내장 미리보기 서버는 루프백에서만 연결을 받습니다. 리눅스는 inotify를 사용하고
macOS와 Windows는 250밀리초마다 파일 정보를 확인합니다. 빌드가 실패하면
브라우저는 마지막으로 성공한 페이지를 유지합니다. 자동 새로고침 없이 정적 사이트를
열려면 `folio serve DIR`을 사용하세요. 두 모드 모두 Windows의 디렉터리 접합점 등
요청 경로 안의 링크를 거부합니다. `public` 디렉터리의 파일을 복사할 때도
링크를 거부하고 숨김 파일을 건너뜁니다. [실행기 빌드 작업](build.jhp)이
WebAssembly 컴파일러와 그 버전에 맞는 표준 라이브러리를 함께 준비합니다.

자동 검사에서는 `folio serve DIR -- 명령 [인자 ...]`를 사용하세요. Folio가 빈 포트를
선택하고 `FOLIO_URL`로 주소를 넘깁니다. 명령이 끝나면 서버를 닫고 명령의 종료
코드를 반환합니다. `FOLIO_PORT`로 포트를 지정할 수도 있습니다.

```sh
FOLIO_PORT=0 folio serve out/notes/dist -- sh -c 'curl -fsS "$FOLIO_URL"'
```

`out/notes/folio.toml`에 `languages = "ko"`를 추가하면 기본 인터페이스가
한국어로 바뀝니다. `languages = "en ko"`라면 영문 파일과 같은 이름으로
한국어 파일을 `docs/ko/`에 두세요. 장별로 언어를 전환할 수 있습니다.
각 언어의 목차는 해당 디렉터리의 `README.md`에서 가져옵니다.

완성한 설명서는 `out/folio verify out/notes/folio.toml`로 검사하세요.
빌드할 때 `--out DIR`을 썼다면 같은 값을 지정합니다. 번역본의 문단 구성이 같으면
`--strict`를 추가해 수식도 비교하세요. [배포 안내](docs/ko/publish.md)에서
자세히 설명합니다.

## 수식과 실습 넣기

다음 내용을 `out/notes/docs/logic.md`로 저장해 보세요.

````md
# 논리

## 두 번 부정하기

불 값 $x$를 두 번 부정하면 원래 값으로 돌아옵니다.

$$
\neg(\neg x) = x
$$

```jihoop check
theorem twice : (x: Bool) -> Path(Bool, !(!x), x) by {
    intro x
    cases x
    refl
}
```

```jihoop run
import std.io

fn main() { io.println("Hello, Folio!") }
```
````

`docs/README.md`의 `##` 제목 아래에 `- [논리](logic.md)`를 추가하면 목차에서
순서를 정할 수 있습니다. `/`나 Ctrl+K로 이 책에서 내용을 검색합니다.
`*u8` 같은 포인터 타입이나 정리 이름, `std.slice.sum`처럼
[모듈을 포함한 이름](docs/ko/reference.md#검색할-항목-만들기)을 찾아보세요.
[검색 결과](docs/ko/writing.md#마크다운-문법)에는 코드를 그대로 표시하고
링크 주소는 생략합니다. 검색창에서 Ctrl+Enter나 Cmd+Enter를 누르면
항목을 새 탭에서 열어 다른 결과와 비교할 수 있습니다.

`jihoop run`은 프로그램을 컴파일해 실행하고 `jihoop check`는 소스를
검사합니다. 각 블록은 독립된 파일입니다. `refl`을 지우고 Ctrl+Enter 또는
Cmd+Enter를 눌러 남은 목표를 확인해 보세요. `jihoop`만 적으면 예제를
읽고 복사할 수 있습니다. 실행기를 준비하지 않은 경우에도 코드는 보입니다.

API를 찾아본 다음 같은 탭에서 [수정한 코드](docs/ko/writing.md#실습-실행하기)로
돌아올 수 있습니다. 초기화하면 해당 블록의 수정본을 지웁니다. 프로그램
입력과 출력은 저장하지 않습니다.

컴파일러는 실행이나 검사를 요청할 때 브라우저가 불러옵니다. 워커 안의
임시 파일 시스템에서 오프라인으로 동작하며 10초 또는 출력 64 KiB에서
중지합니다. 여러 파일이 필요한 예제는 [프로젝트 설정](README.md#write-a-lesson)을
참고하세요.

코드 블록 첫 줄에 `jihoop run stdin`을 적으면 **프로그램 입력** 칸이 생깁니다.
실행할 때마다 처음부터 읽고 초기화하면 비워집니다. `project=demo`와
함께 쓸 수도 있습니다.

독자가 실행 버튼을 누를 때 [직접 만든 편집기](docs/ko/writing.md#표준-입력)에서
`{mode: "run", source, stdin: "42\n"}`를 보낼 수 있습니다. 이 문자열은 실행하는
프로그램만 받습니다. 워커는 한 번에 UTF-8로 최대 64 KiB까지 받고 줄바꿈을
덧붙이지 않습니다. 읽지 않은 입력은 실행이 끝나면 사라집니다. 입력을 생략하거나
빈 문자열을 보내면 바로 파일 끝에 도달합니다. 검사 요청은 `stdin`을 무시합니다.

예제에서 컴파일 오류가 나면 밑줄 친 [오류 위치](docs/ko/writing.md#오류-고치기)를
눌러 편집기로 돌아가세요. 선택된 이름을 고친 뒤 다시 실행하거나 검사할 수 있습니다.

**실행**과 **검사** 모두 Jihoop 0.26.0의 컴파일 시점 검사를 사용합니다.
잘못된 인덱스나 나눗셈이 있으면 프로그램이 출력을 내기 전에 컴파일이
중단됩니다. 직접 만든 편집기에서는 `{mode: "run", source, runtimeErrors: true}`를
보내 프로그램이 실행된 뒤 실패했을 때 표준 오류를 `stderr`로 따로 받을 수
있습니다. `output`에는 두 출력이 함께 들어갑니다.

직접 만든 편집기에서 컴파일 오류의 위치를 찾으려면 `folio/jihoop.js`의
`FolioJihoop.errorLocation(source, output, file)`을 호출하세요. 파일 이름은
워커에 보낸 이름과 같아야 합니다. 기본값은 `demo.jhp`입니다. 현재 파일에
해당하는 오류 위치가 없으면 `undefined`를 반환합니다. 결과의 `label`은
출력의 `index`에서 시작합니다. 1부터 세는 행 번호 `line`과 바이트 단위
열 번호 `column`을 텍스트 입력란의 `start`, `end`로 변환합니다. 사용자가
위치 표시를 누르면 `FolioJihoop.revealError(editor, mirror, location)`에
입력란과 그 아래 정렬된 구문 강조용 `pre`, 위치 정보를 넘기세요. 소스를
수정하면 링크를 지우세요.

`by`로 쓴 증명에서는 **모든 목표**를 눌러 각 단계를 확인할 수 있습니다.
한 전술만 보려면 거기에 커서를 놓고 **커서 위치의 목표**를 누르세요.
Ctrl+Shift+Enter나 Cmd+Shift+Enter도 쓸 수 있습니다. **검사**는 중간
목표를 표시하지 않고 증명 전체를 확인합니다.

동봉한 컴파일러가 증명 상태 조회를 지원하면 편집기에서 워커에
`{mode: "check", source, goals: true}`를 보내 각 전술의 가정과 목표를
확인할 수 있습니다. 특정 위치를 보려면 `goals`에 `{line: 6, column: 5}`를
지정하세요. 행과 UTF-8 바이트 단위 열은 1부터 셉니다. 응답에는 컴파일러
출력과 일반 검사 결과가 함께 들어 있습니다.

## 라이브러리 문서 만들기

`folio.toml`에 `library = "../lib"`를 지정하고 언어별로 `api.md`를 추가하세요.
`lib/` 아래에 패키지별로 디렉터리를 둡니다. 예를 들어 `lib/std/io.jhp`의
문서는 `api/std/io/`에 생깁니다. 이 페이지에서 `import "@std/io.jhp" *`를
복사하고, 이 파일이 가져온 모듈과 선택한 이름, 별칭을 확인할 수 있습니다.
`pub`은 다시 공개한 항목을 나타냅니다. 선언 옆의 **import 복사**를 누르면
[그 이름이나 소속 모듈만 가져오는 코드](docs/ko/reference.md)를 복사합니다.
여러 이름을 한꺼번에 가져오려면 모듈 페이지 위쪽의 **가져올 이름 선택**을
누르세요. 별칭이 있으면 현재 모듈에서 공개한 별칭을 그대로 복사합니다.
이 코드를 검색창에 붙여 넣으면 해당 선언을 다시 찾을 수 있습니다.

`std.prelude.`처럼 모듈 경로 뒤에 점을 붙여 검색하면 공개된 이름이
나옵니다. 글자를 더 입력해 그 글자로 시작하는 이름을 찾으세요.
별칭과 원래 선언이 있는 모듈도 표시합니다.

공개 선언 바로 위에 [예제](docs/ko/reference.md#예제-추가하기)를 넣으려면
각 줄을 `// > `로 시작하세요. **예제**를 펼치면 `import`가 포함된 코드를
볼 수 있습니다. 실행기에 해당 모듈이 있으면 그 자리에서 수정하고 실행할 수
있습니다.

공개 선언과 바로 앞의 `//` 주석, 다시 공개할 때 선택한 이름은 검색할 수
있습니다. 함수의 `verified`, `pure`, `readonly`와
[명세](docs/ko/reference.md#함수-명세-표시하기)도 표시합니다.
`pub mutual` 안의 타입도 포함하며 공개 모듈의 멤버는
`Choice.value`처럼 모듈 이름과 함께 표시합니다. `repository`를 지정하면
선언이 시작되는 소스 줄로 연결합니다. 각 선언은 새 줄에서 시작하고 이름을
그 줄에 적으세요. `const` 선언은 한 줄에 쓰고 `type` 선언은 여러 줄에
나눠 쓸 수 있습니다. 타입을 확인하려면
`jihoop check --lib`를 사용하세요.

## Jihoop 프로젝트 사이트

Folio에는 [이 설정](folio.toml)에서 쓰는 테마가 포함됩니다.
`theme = "jihoop"`은 언어별 첫 화면과 각 장에 프로젝트 디자인을 적용합니다.
원문 링크에는 `repository`가 필요합니다. 기본 프로젝트에서 생성한 `layout` 설정은
장의 템플릿을 덮어쓰므로 테마를 쓰려면 해당 줄을 지우세요. 테마를 지정하지
않으면 기존 레이아웃과 출력 파일이 유지됩니다.

[첫 화면](docs/ko/README.md)은 제목, 소개, 링크 두 개가 든 목록으로 시작합니다.
이어지는 2단계 제목 세 개 아래에 가이드 카드, 예제와 참고 자료를 넣습니다.
예제의 3단계 제목마다 탭이 하나 생깁니다. `{{overview-nav}}`는 현재 언어의
첫 화면에 있는 2단계 제목으로 연결됩니다. [레이아웃 안내](docs/ko/layout.md)를 참고하세요.

테마는 Apache-2.0으로 공개한 [프로젝트 홈페이지](https://github.com/jihoop-lang/jihoop-lang.github.io)의
토끼, 호수, 픽셀 아이콘과 글자 디자인을 사용합니다.

기본 레이아웃과 Jihoop 테마는 영어와 한국어 본문에 [Jihoop 고리](https://github.com/jihoop-lang/fonts)를,
코드에 고리 모노를 씁니다. 고리 이모지로 그린 컬러 이모지는 코드에서 두 칸을 차지합니다.
수식이 있는 페이지에서는 고리 수학 글꼴로 연산자, 악센트, 크기가 변하는 괄호를 표시합니다.
Folio는 WOFF2 파일과 [라이선스](runtime/public/folio/gori/OFL.txt)를
`folio/gori/`에 복사합니다. `{{head}}` 슬롯은 [gori.css](runtime/public/folio/gori/gori.css)를 불러옵니다.
별도의 첫 화면은 `folio/gori/gori.css`를 연결한 뒤 스타일시트에서 `var(--gori)`와
`var(--gori-mono)`를 쓸 수 있습니다.

Chromium에서 테마와 수식 배치를 확인하려면 `out/browser` 아래에
`playwright-core`를 설치하고
`NODE_PATH="$PWD/out/browser/node_modules" CHROME=/path/to/chrome jihoop test browser/theme browser/sections browser/math`을 실행하세요.

## 배포하기

Ctrl+C로 미리보기를 종료하고 다음을 실행합니다.

```sh
out/folio build out/notes/folio.toml
out/folio verify out/notes/folio.toml
```

`out/notes/dist/`의 내용을 정적 웹 서버에 올리면 됩니다. 상대 경로를
사용하므로 하위 경로에서도 동작합니다. 배포할 때는 이전 빌드에만 있던
파일이 남지 않도록 `--out DIR`로 새 출력 디렉터리를 지정하세요.

Folio는 빌드할 때 [Jihoop 수식 파서](src/math.jhp)로 수식을 MathML로 바꾸고
원래 TeX 표기도 함께 저장합니다. 자바스크립트를 꺼도 수식을 볼 수 있습니다.
기존 빌드 스크립트에서 수식을 따로 변환했다면 그 단계를 빼세요.
[수식 작성법](docs/ko/writing.md#수식)에서 지원하는 TeX 문법을 확인할 수 있습니다.
모르는 명령이나 닫지 않은 그룹이 있으면 파일 이름과 줄 번호를 표시하고
빌드를 중단합니다. 본문 안의 HTML은 문자 그대로 표시하며 레이아웃과
부분 템플릿에는 HTML을 쓸 수 있습니다.

[테스트 계획](tests/main.jhp)에 등록된 검사와 파일 위치는 `jihoop test --list`로 확인합니다.
`jihoop test --show starter/links`로 준비 과정과 기대 결과를 읽은 뒤
`jihoop test starter/links`로 한 항목을, `jihoop test starter`로 묶음을 실행하세요.
`jihoop test library/lines`는 공개 모듈과 그 멤버, 상호 재귀 타입에 대해
설명서 검사기가 찾은 줄 번호를 Folio가 만든 소스 링크와 대조합니다.
`jihoop test targets/cross`는 네 대상의 실행 파일을 빌드하고 형식을 검사합니다.
`jihoop test preview`는 현재 운영체제에서 미리보기 서버를 검사합니다.

`jihoop test`는 curl, Node.js로 빌드 결과와 실시간 미리보기를 검사합니다.
`jihoop build playground -- ../jihoop`로 실행기를 준비한 뒤
`jihoop test starter/stdin starter/stdin_limit`로 실제 WebAssembly 컴파일러를
사용해 표준 입력과 파일 끝, UTF-8 바이트 제한을 검사할 수 있습니다.
`out/browser`에 `playwright-core`를 설치한 뒤
`NODE_PATH="$PWD/out/browser/node_modules" CHROME=/path/to/chrome jihoop test browser/drafts`로
뒤로 가거나 새로고침했을 때 화면에 보이는 코드가 실행되는지 확인합니다.
`browser/api_examples`로 프로그램 입력을 받는 라이브러리 예제를 실행해 봅니다.

[설정과 템플릿 전체 목록](README.md#configure-a-book)과
[jihoop 웹사이트의 실제 구성](https://github.com/jihoop-lang/jihoop/tree/main/site)을
함께 참고하세요. 라이선스와 외부 코드 정보는 [개발 안내](README.md#develop)에 있습니다.
