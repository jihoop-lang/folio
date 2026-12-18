# Boolean algebra

## Double negation

For each Boolean $x$, negating it twice gives the original value.

$$
\forall x \in \{0,1\},\qquad \neg(\neg x) = x.
$$

Starting at `false`, two negations return to the starting value.

```diagram flow
false --not--> true --not--> false
```

```jihoop check
theorem twice : (x: Bool) -> Path(Bool, !(!x), x) by {
    intro x
    cases x
    refl
}
```

The `cases` step reduces the problem to two computations. Remove `refl`
to see the first goal that still needs a proof.

[Back to the program](README.md#compute-a-square)
