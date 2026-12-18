# First steps

A small notebook for programs and proofs. Edit `docs/README.md` to change
this page. Add a Markdown file to `docs/` to create another one.

## Lessons

- [Boolean algebra](boolean.md) connects a formula with a proof.

## Compute a square

The block below computes $6^2+6$. Change the input and try again.

```jihoop run
include "@std/io.jhp"

fn square(n: i64) -> i64 { n * n }

fn main() {
    print_int(square(6) + 6)
    println("")
}
```
