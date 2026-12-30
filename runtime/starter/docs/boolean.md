# Boolean algebra

## Double negation

For each Boolean $x$, negating it twice gives the original value.

$$
\forall x \in \{0,1\},\qquad \neg(\neg x) = x.
$$

```jihoop check
theorem twice : (x: Bool) -> Path(Bool, !(!x), x) by {
    intro x
    cases x
    refl
}
```

The `cases` step reduces the problem to two computations. Remove `refl`
to see the first goal that still needs a proof.

In the interactive editor, choose **All goals** to follow the proof.
Put the cursor on `refl` and choose **Goal at cursor**. What does the
checker need to show when `x` is true? What changes when it is false?

[Back to the program](README.md#compute-a-square)
