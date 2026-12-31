# Jihoop API 문서 생성하기

`library = "../lib"`로 설정하고 언어별로 `api.md`를 추가합니다. 라이브러리 루트에 패키지별 디렉터리를 두세요. `lib/std/io.jhp`는 `api/std/io/`에서 볼 수 있습니다. 가져온 모듈, 별칭과 선택한 이름이 표시됩니다. `pub`은 다시 공개한 항목입니다.

`.jihoop` 모듈에서도 암시적 매개변수, 효과 목록, 데이터 생성자,
다시 공개한 이름을 문서에 표시합니다. `lib/example/show.jihoop`의
문서 주소는 `api/example/show/`입니다. 같은 폴더에 `show.jhp`도 있으면
그 파일의 기존 주소를 유지하고 `api/example/show.jihoop/`에 검사 모드
문서를 만듭니다. 복사한 import 문에는 확장자가 남습니다. 이 문서에서 예제를
실행하려면 [검사 모드를 지원하는 컴파일러](writing.md#검사-모드-예제)를
함께 배포하세요.

선언 옆의 **import 복사**를 누르면 해당 이름만 가져오는 코드를 복사합니다.
예를 들어 `std.path`와 `std.text`는 모두 `join`을 공개합니다. 이미
`std.path`를 통째로 가져왔다면 `std.text`에서 `trim`만 가져와
`join`을 두 번 선언하는 문제를 피할 수 있습니다.

```jihoop run
import "@std/path.jhp" *
import "@std/text.jhp" { trim }
println(trim("  hello  "))
```

`Choice.value`처럼 모듈에 속한 멤버의 경우 `Choice`를 가져오는 코드를
복사합니다. 호출할 때는 `Choice.value`처럼 전체 이름을 쓰세요.

여러 이름을 한꺼번에 가져오려면 **전체 모듈** 옆의 **가져올 이름 선택**을
누르세요. 목록에서 원하는 이름을 체크하거나, 입력창에 이름의 일부를
입력한 뒤 Enter로 강조된 항목을 선택하거나 해제하세요. 다른 이름을
찾거나 다음 페이지로 넘어가도 선택은 유지됩니다.

예를 들어 `@std/prelude.jhp`에서 `Result`, `Ok`, `is_ok`를 차례로
선택하세요. **import 복사** 또는 Ctrl+Enter(Mac에서는 Cmd+Enter)를 누르면
아래 첫 줄을 복사합니다. 다른 파일에 정의된 이름도 지금 연 모듈에서
가져옵니다. 이 모듈이 별칭으로 공개한 이름은 그 별칭을 사용합니다.

```jihoop run
import "@std/prelude.jhp" { Result, Ok, is_ok }
let outcome: Result(i64, str) = Ok(42)
println(is_ok(outcome))
```

검색창에 가져오기 문장 한 줄을 붙여 넣으면 선언을 찾을 수 있습니다.
예를 들어 `import std.arena { release, arena }`를 검색하면 `release`와
`arena`가 그 순서로 나오고 관련 예제가 뒤따릅니다. `trim as clean`처럼
별칭을 붙여도 원래 이름인 `trim`을 찾습니다. `import "@std/text.jhp" *`처럼
모듈 전체를 가져오는 문장은 모듈 페이지를 찾습니다.

문서와 검색 색인에는 정리의 명제만 표시합니다. 예를 들어
`pub theorem same : true == true by refl`은
`pub theorem same : true == true`로 표시됩니다. `def`와 `opaque`의 증명도
같은 방식으로 생략합니다. `=`로 본문을 시작하는 `def`는 등호 앞의 선언만
표시합니다.

## 예제 추가하기

`jihoop doc`과 같은 형식의 주석을 사용합니다. 공개 선언 바로 위에 예제를
넣고 각 줄을 `// > `로 시작하세요. 마지막 공백 다음의 들여쓰기는 그대로
유지하고, 선언을 가져오는 `import`는 Folio가 추가합니다.

```jihoop
// 숫자를 두 배로 만듭니다.
// > let n = 21
// > println(double(n))
pub fn double(n: i64) -> i64 { n * 2 }
```

시그니처 아래의 **예제**를 펼치면 코드를 읽거나 복사할 수 있습니다.
실행기의 `lib.json`에 이 모듈이 있으면 코드를 수정하거나 **실행**을 눌러
결과가 `42`인지 확인할 수 있습니다. 표준 입력을 읽는 예제는 실행하기 전에
**프로그램 입력**을 펼쳐 내용을 입력하세요.

## 검색할 항목 만들기

공개 선언 바로 위에 `//` 주석을 넣으세요. 선언마다 새 줄에서 시작하고 이름을 첫 줄에 씁니다. `const`는 한 줄로 작성합니다. 공개 모듈의 멤버는 `Choice.value`처럼 모듈 이름과 함께 표시됩니다.

공개 합 타입의 생성자마다 링크와 **import 복사** 버튼이 있습니다.
`std.option.Some`과 `std.prelude.Some`을 검색하면 같은 생성자가 나옵니다.
`Option`이나 `None`을 가져오지 않고도 `Some`만 쓸 수 있습니다.

```jihoop run
import "@std/option.jhp" { Some }
println(Some(42))
```

`type` 선언은 `|` 앞이나 뒤에서 줄을 바꿔도 됩니다. 다음 예에서
검색 결과나 타입 아래의 목록에서 `ReadFailed`를 누르면 `ReadFailed(i64)`가
표시됩니다. 해당 링크를 공유하면 이 생성자의 시그니처가 바로 열립니다.
**InputError 생성자**를 누르면 타입 전체를 볼 수 있습니다.

```jihoop
pub type InputError = EmptyLine | InvalidInteger
    | LineTooLong | ReadFailed(i64)
```

고차 귀납 타입은 우주 수준, 매개변수와 생성자를 함께 표시합니다.
점 생성자와 경로 생성자는 각각 검색할 수 있습니다. `pub mutual` 블록에
들어 있는 생성자도 마찬가지입니다.

```jihoop check
pub hit Maybe.{u}(A: Type.{u}): Type.{u} {
    none: Maybe(A)
    some(x: A): Maybe(A)
}
```

Jihoop 문서에서 `std.verified.functor_models.some`을 검색하면 위 생성자를
찾을 수 있습니다. 호출할 때는 `Maybe`의 타입 매개변수 `A`를 값 `x`보다
먼저 넘기세요.

```jihoop check
import "@std/verified/functor_models.jhp" { Maybe, some }
def chosen : Maybe(Bool) { some(Bool, true) }
```

`/`를 누르고 `std.slice.sum`, `slice.sum` 또는 `std.slice sum`을 입력하면 `lib/std/slice.jhp`의 `sum`을 찾을 수 있습니다. 모듈 자체를 찾으려면 `std.slice`를 입력하세요. `lib/app/mod.jhp`처럼 패키지 진입점에 있는 멤버는 `app.Choice.value`로 검색합니다.

입력한 대소문자와 일치하는 이름이 먼저 나옵니다. 타입은 `std.arena.Arena`,
함수는 `std.arena.arena`로 찾아보세요. 대소문자가 기억나지 않아
`STD.ARENA.ARENA`로 검색해도 두 항목을 모두 볼 수 있습니다.

같은 문서에 포함된 모듈이 `pub import`로 다시 공개한 이름도 검색할 수
있습니다. 예를 들어 `std.input.read_line`을 검색하면
`@std/internal/line.jhp`에 있는 원래 선언이 열립니다. 이름을 바꾸거나
다른 모듈을 거쳐 공개한 경우에도 공개된 전체 경로를 입력하세요.

모듈에서 가져올 수 있는 이름을 보려면 정확한 모듈 경로 끝에 점을
붙이세요. `std.prelude.`를 입력하고 `res`를 이어 쓰면 `Result`,
`reserve`처럼 그 글자로 시작하는 이름이 위로 올라옵니다. 목록이 길면
Page Down과 Page Up으로 넘기세요. 다른 모듈에서 다시 공개한 이름도
포함됩니다. 별칭으로 공개한 항목에는 별칭과 원래 선언이 있는 파일,
원래 이름을 함께 표시합니다. Enter로 선언을 여세요. 모듈 전체를
별칭으로 공개한 경우에는 별칭 뒤에 점을 붙여 그 모듈도 살펴볼 수 있습니다.

함수는 문서와 검색 색인에 시그니처만 표시합니다. 예를 들어 `pub fn double(n) = n * 2`는 `pub fn double(n)`으로 표시됩니다. 직접 적은 반환 타입과 `comptime T: type = i64` 같은 매개변수 기본값은 그대로 남습니다. `=` 뒤의 식은 다음 줄에 이어서 써도 됩니다.

## 함수 명세 표시하기

공개 함수에 붙은 `verified`, `pure`, `readonly`는 문서에 그대로 표시됩니다.
함수의 사전 조건과 사후 조건, 명세 안의 지역 정의도 검색할 수 있습니다.
아래 함수의 문서에는 `ghost before = x`가 포함되고 마지막 줄은
`ensures result == before`입니다.

```jihoop
pub verified fn keep(x: i64) -> i64
    ghost before = x
    requires x >= 0
    ensures result == before
= x
```

`pub verified module` 안에서도 문서에 실을 멤버마다 `pub`을 붙이세요.
`Tickets`의 공개 함수 `quote`는 `Tickets.quote`로 표시됩니다.

## 소스 확인

문서 언어와 관계없이 유니코드로 쓴 선언 이름과 가져오기 별칭을 그대로 표시합니다. 예를 들어 `pub fn 제곱(n: i64) -> i64 { n * n }`은 `#제곱`으로 연결됩니다. 영어판과 한국어판 모두에서 `제곱`으로 검색할 수 있습니다.

`repository`를 지정하면 각 선언이 시작되는 줄로 연결됩니다. 색인은 `pub mutual` 블록의 타입을 포함해 소스 그대로 읽습니다. 타입은 `jihoop check --lib`로 확인하세요.

## 준비한 모듈을 원본에 연결하기

실행기에 쓸 `algebra/map.jhp`를 `lib/math/algebra/map.jhp`에 둘 수 있습니다.
`library = "lib"`와 함께 `library_strip = "lib/math/"`을 설정하면 가져오기
경로 `@math/algebra/map.jhp`를 유지하면서 저장소의 `algebra/map.jhp`에
연결합니다. 원본 파일을 가리키는 마크다운 링크도 자동으로 API 페이지를 엽니다.
경로의 디렉터리 이름마다 끝에 슬래시를 붙이세요.
