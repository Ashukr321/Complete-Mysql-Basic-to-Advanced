# Normalization

Learn how to design tables that store every fact once, using functional dependencies, normal forms and smart denormalization.

## What you'll learn

- How functional dependencies describe which columns decide other columns.
- Why redundant data causes insert, update and delete anomalies.
- How to take a messy table step by step through 1NF, 2NF, 3NF and BCNF.
- When it is smart to break the rules on purpose for faster reads.

## Why it matters

Normalization is one of the most asked DBMS interview topics, and good schema design saves you from data bugs that no query can fix later.

## Topics

1. [Functional Dependency](01-functional-dependency.md) — X → Y, Armstrong's axioms, closures and finding candidate keys.
2. [Normal Forms](02-normal-forms.md) — anomalies, 1NF to BCNF with one running example, 4NF/5NF, lossless join.
3. [Denormalization](03-denormalization.md) — deliberate redundancy for read-heavy and reporting workloads, and its trade-offs.
