# Folio 0.1.0

[English](README.md) · [jihoop 한국어 문서](https://jihoop-lang.github.io/jihoop/docs/ko/) · [실행과 증명 실습](https://jihoop-lang.github.io/jihoop/docs/ko/start/)

Folio는 Markdown 파일을 정적 웹사이트로 만드는 도구입니다. 파서와 HTML
생성기, 템플릿, 링크 처리, 검색 색인, 라이브러리 레퍼런스 생성을
[jihoop으로 구현](src/main.jhp)했습니다. 수식과 [그림](#그림-그리기)을 넣고 독자가 브라우저에서
직접 실행하거나 증명을 검사할 수 있는 예제를 넣을 수 있습니다.

## 첫 사이트 만들기

리눅스 x86-64와 AArch64에서 jihoop 0.9.0으로 빌드합니다. `./dev`는
`JIHOOP`에 지정한 경로, `../jihoop/out/jihoop`, `PATH` 순서로 컴파일러를
찾습니다. 실행기까지 포함해 처음부터 준비하려면 두 저장소를 나란히 내려받으세요.

```sh
git clone --branch v0.9.0 https://github.com/jihoop-lang/jihoop.git
git clone https://github.com/jihoop-lang/folio.git
./jihoop/dev
cd folio
./dev playground ../jihoop
out/folio init out/notes
out/folio dev out/notes/folio.toml
```

[미리보기](http://127.0.0.1:4173/)를 열고 `out/notes/docs/README.md`를 고쳐
저장하면 페이지가 갱신됩니다. `FOLIO_PORT`로 포트를 바꿀 수 있습니다.
미리보기와 실행기 준비에는 Python 3.9 이상이 필요합니다.

`out/notes/folio.toml`에 `languages = "ko"`를 추가하면 기본 인터페이스가
한국어로 바뀝니다. `languages = "en ko"`라면 영문 파일과 같은 이름으로
한국어 파일을 `docs/ko/`에 두세요. 장별로 언어를 전환할 수 있습니다.
각 언어의 목차는 해당 디렉터리의 `README.md`에서 가져옵니다.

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

fn main() { io.println("안녕, Folio!") }
```
````

`docs/README.md`의 `##` 제목 아래에 `- [논리](logic.md)`를 추가하면 목차에서
순서를 정할 수 있습니다. `/`나 Ctrl+K로 이 책에서 내용을 검색합니다.

`jihoop run`은 프로그램을 컴파일해 실행하고 `jihoop check`는 소스를
검사합니다. 각 블록은 독립된 파일입니다. `refl`을 지우고 Ctrl+Enter 또는
Cmd+Enter를 눌러 남은 목표를 확인해 보세요. `jihoop`만 적으면 예제를
읽고 복사할 수 있습니다. 실행기를 준비하지 않은 경우에도 코드는 보입니다.

컴파일러는 실행이나 검사를 요청할 때 브라우저가 불러옵니다. 워커 안의
임시 파일 시스템에서 오프라인으로 동작하며 10초 또는 출력 64 KiB에서
중지합니다. 여러 파일이 필요한 예제는 [프로젝트 설정](README.md#write-a-lesson)을
참고하세요.

## 그림 그리기

그림 앞에 핵심 내용을 한 문장으로 적어 두세요. Markdown 원문을 읽거나
`jihoop search`로 검색할 때도 경로가 무엇을 뜻하는지 알 수 있습니다.
예를 들어 모나드의 단위에 대해 `x`에서 `T(y)`로 가는 두 합성은 같습니다.

```diagram square
x --η(x)--> T(x) --T(f)--> T(y)
x --f--> y --η(y)--> T(y)
```

첫 줄은 오른쪽으로 간 뒤 아래로 내려가는 경로입니다. 둘째 줄은 아래로
내려간 뒤 오른쪽으로 갑니다. 각 경로는 화살표 두 개로 이루어지고 서로
시작점과 끝점이 같아야 합니다. 네 꼭짓점의 이름이 모두 같아도 됩니다.
`diagram square` 뒤에 이름을 덧붙이면 가운데에 표시합니다. Folio는
경로의 모양을 검사합니다. 두 합성이 같다는 증명은 별도의 `jihoop check`
블록에서 검사할 수 있습니다.

흐름도는 한 줄에 경로 하나를 씁니다. 흐름도와 사각형 모두 화살표에
이름을 붙일 때는 `--이름-->`, 생략할 때는 `-->`로 씁니다.

```diagram flow
Red --tick--> Green --tick--> Amber --tick--> Red
```

트리는 맨 왼쪽에 루트 하나를 쓰고 부모보다 두 칸 들여써서 자식을
표시합니다. 서로 다른 노드에 같은 라벨을 붙여도 됩니다.

```diagram tree
true
  true
  false
    bit
```

라벨은 공백과 유니코드를 포함한 일반 텍스트로 읽습니다. 경로에서
`--`는 화살표 구분에 씁니다. 빈 줄은 무시합니다. 문법이 잘못되면 파일명과
줄 번호를 알려 줍니다. 빌드할 때 HTML과 CSS로 그림을 만들고 라벨은 읽는
순서대로 검색 색인에 넣습니다. 자바스크립트를 끄거나 실행기와 수식 변환
단계를 생략해도 그림이 보입니다.

## 라이브러리 문서 만들기

`folio.toml`에 `library = "../lib"`를 지정하고 언어별로 `api.md`를 추가하세요.
`lib/` 아래에 패키지별로 디렉터리를 둡니다. 예를 들어 `lib/std/io.jhp`의
문서는 `api/std/io/`에 생깁니다. 이 페이지에서 `import "@std/io.jhp" *`를
복사하고, 이 파일이 가져온 모듈과 선택한 이름, 별칭을 확인할 수 있습니다.
`pub`은 다시 공개한 항목을 나타냅니다.

공개 선언과 바로 앞의 `//` 주석, 다시 공개할 때 선택한 이름은 검색할 수
있습니다. `pub mutual` 안의 타입도 포함하며 공개 모듈의 멤버는
`Choice.value`처럼 모듈 이름과 함께 표시합니다. `repository`를 지정하면
선언이 시작되는 소스 줄로 연결합니다. 각 선언은 새 줄에서 시작하고 이름을
그 줄에 적으세요. `const`와 `type` 선언은 한 줄에 씁니다. 타입을 확인하려면
`jihoop check --lib`를 사용하세요.

## 배포하기

Ctrl+C로 미리보기를 종료하고 다음을 실행합니다.

```sh
out/folio build out/notes/folio.toml
node runtime/typeset.cjs out/notes/dist
```

`out/notes/dist/`의 내용을 정적 웹 서버에 올리면 됩니다. 상대 경로를
사용하므로 하위 경로에서도 동작합니다. 배포할 때는 이전 빌드에만 있던
파일이 남지 않도록 `--out DIR`로 새 출력 디렉터리를 지정하세요.

두 번째 명령은 선택 사항입니다. 빌드할 때 KaTeX 수식을 HTML과 MathML로
변환하면 자바스크립트를 끈 독자도 수식을 볼 수 있습니다. 생략하면 해당
페이지에서 사이트에 포함된 KaTeX로 수식을 표시합니다. 지원하는 범위는
Markdown의 일부 구문과 KaTeX 수식입니다. 본문 안의 HTML은 문자 그대로
표시하며 레이아웃과 부분 템플릿에는 HTML을 쓸 수 있습니다.

[설정과 템플릿 전체 목록](README.md#configure-a-book)과
[jihoop 웹사이트의 실제 구성](https://github.com/jihoop-lang/jihoop/tree/main/site)을
함께 참고하세요. 라이선스와 외부 코드 정보는 [개발 안내](README.md#develop)에 있습니다.
