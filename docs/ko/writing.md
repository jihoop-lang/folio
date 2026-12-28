# 문서 작성하기

마크다운 파일 첫 줄에는 제목 하나만 씁니다. 아래 예제를 기본 `README.md` 옆의 `docs/area.md`로 저장하세요.

````md
# 넓이

## 정사각형

한 변이 $x$인 정사각형의 넓이는 $x^2$입니다.

```jihoop run
import std.io
fn main() { io.print_int(6 * 6) }
```
````

## 목차에 추가하기

`docs/README.md`의 `## Lessons` 아래에 `- [넓이](area.md)`를 추가합니다. 이 순서가 이전·다음 링크에도 적용됩니다. 빠진 파일은 파일명 순서로 뒤에 붙습니다. 절은 `[정사각형](area.md#정사각형)`으로 연결합니다. `public` 아래에 있는 파일은 어디서나 `@/plot.svg`처럼 참조할 수 있습니다.

제목과 장 링크 문구에 코드와 강조 표시를 쓸 수 있습니다.
아래 제목의 `for`는 본문에서 코드로 표시되고 목차와 검색 결과에는
“for로 반복하기”라고 나옵니다. 기존 `#for로-반복하기` 링크도 그대로 동작합니다.

```md
## `for`로 반복하기
```

## 실습 실행하기

$x=6$이면 결과는 $6^2=36$입니다. `jihoop` 블록은 코드만 보여 줍니다. 완전한 프로그램에는 `jihoop run`, 증명에는 `jihoop check`를 사용하세요. 컴파일러를 함께 배포하면 Ctrl+Enter 또는 Cmd+Enter로 실행할 수 있습니다. 워커는 요청이 있을 때 컴파일러를 불러오고 실행 시간은 10초, 출력은 64 KiB로 제한합니다.

[실습 예제](https://jihoop-lang.github.io/jihoop/docs/ko/start/)를 확인하세요. 정적 사이트라면 `playground = "off"`로 설정해도 코드를 읽고 복사할 수 있습니다.

## 표준 입력

`jihoop run stdin`을 쓰면 독자가 직접 입력할 수 있습니다. 다음 예제에는
Jihoop 0.19.0 이상의 라이브러리가 필요합니다. 초기화 버튼은 코드와 입력을 함께
초기화합니다.

~~~~markdown
```jihoop run stdin
import std.input { read_int }

println(read_int())
```
~~~~

Folio 0.4.1에서는 독자가 실행 버튼을 누를 때 직접 만든 편집기에서 프로그램에
입력할 글을 보낼 수 있습니다. 사이트 루트의 페이지에서 `folio/jihoop.js`를 불러오고
Jihoop 0.19.0 이상의 실행기를 준비하세요. 버튼과 입력란, 출력 영역의 ID를 각각 `run`,
`input`, `output`으로 지정합니다.

```js
const runner = FolioJihoop.runner('worker.js')
const source = 'import std.input { read_int }\nprintln(read_int())'
document.querySelector('#run').onclick = () => {
  const stdin = document.querySelector('#input').value
  runner.start({mode: 'run', source, stdin}, result => {
    const output = document.querySelector('#output')
    output.textContent = result.output ?? (result.timeout ? 'Timed out' : 'Stopped')
  })
}
```

`42`를 입력하고 실행하면 `Ok(42)`가 나옵니다. 입력란을 비우고 다시 실행하면
`Err(EndOfInput)`이 나옵니다. 기본 `jihoop run` 블록은 `stdin`을 생략하므로
처음부터 파일 끝에 도달합니다.

한 번에 UTF-8로 최대 65,536바이트인 문자열을 보낼 수 있습니다. 워커는 입력이
더 크면 컴파일러를 불러오기 전에 거부합니다. 프로그램은 널 문자와 줄바꿈까지
전달받은 바이트 그대로 표준 입력에서 읽습니다. 워커는 줄바꿈을 덧붙이지 않고
다음 실행을 위해 입력을 저장하지도 않습니다. 컴파일러에는 입력을 전달하지 않으며
`mode: 'check'`는 입력을 무시합니다. 출력의 64 KiB 제한은 따로 적용됩니다.

## 마크다운 문법

제목, 한 단계 목록, 강조, 링크, 이미지, 인용문과 파이프 표를 지원합니다. 별도 줄에 달러 기호 두 개로 수식 블록을 열고 닫습니다. 본문의 HTML은 글자로 표시됩니다. 직접 작성한 HTML은 [레이아웃](layout.md)에 넣으세요.

본문에 짧은 코드를 쓸 때는 양쪽에 같은 개수의 백틱을 붙입니다.
Jihoop의 원시 문자열을 넣으려면 아래처럼 백틱을 두 개씩 쓰세요.
이 예제의 파이프는 표의 열을 나누지 않고 셀 안에 표시됩니다.
링크 문구에 `items[i]`를 쓸 때도 닫는 대괄호가 코드에 포함됩니다.

```md
| 예제 | 출력 |
| --- | --- |
| ``println(`a|b`)`` | `a|b` |
```

코드 블록은 백틱이나 물결표를 세 개 이상 써서 엽니다.
닫을 때는 같은 문자를 여는 줄과 같거나 더 많이 쓰세요.

`/`나 Ctrl+K를 누르고 `6 * 6`을 검색해 정사각형 예제를 찾아보세요.
본문에 쓴 짧은 코드와 코드 블록 모두 검색 결과에 연산자와 `*u8` 같은
포인터 타입이 그대로 표시됩니다. 링크 문구와 이미지 설명도 검색할 수 있습니다.
링크 주소와 장식용 이미지는 제외합니다. 한글은 완성형 음절과 조합용 자모로
나뉜 글자를 같은 글자로 인식합니다.
`Intl.Segmenter`를 지원하는 브라우저는 검색 결과의 앞뒤를 줄일 때 이모지 조합이나
결합 부호가 붙은 글자를 중간에서 자르지 않습니다.
