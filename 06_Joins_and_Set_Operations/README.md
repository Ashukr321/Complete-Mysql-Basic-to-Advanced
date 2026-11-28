# Joins and Set Operations

Learn how to combine data from many tables with JOINs, and how to stack or compare result sets with UNION, INTERSECT and EXCEPT.

## What you will learn

- Why normalised databases split data across tables, and how JOINs put it back together.
- Every join type: INNER, LEFT, RIGHT, FULL (emulated in MySQL), SELF, CROSS and NATURAL.
- How to find unmatched rows (anti-joins) and avoid the "filter in ON vs WHERE" trap.
- How set operations combine whole result sets, and their rules.

## Why it matters

Real data never lives in one table: orders link to customers, employees link to departments. JOINs are the single most asked SQL topic in backend and data interviews, and set operations come up right after.

## Topics

| # | Topic | What it covers |
|---|---|---|
| 1 | [Joins overview](01-joins-overview.md) | Why joins exist, sample tables and all 7 Venn-diagram joins at a glance |
| 2 | [INNER JOIN](02-inner-join.md) | Matching rows, ON vs USING, 3+ table joins, duplicates from one-to-many |
| 3 | [Outer joins](03-outer-joins.md) | LEFT, RIGHT, emulated FULL JOIN, anti-joins, ON vs WHERE gotcha |
| 4 | [SELF, CROSS and NATURAL JOIN](04-self-cross-natural-join.md) | Employee-manager hierarchy, cartesian products, why NATURAL JOIN is risky |
| 5 | [UNION, INTERSECT and EXCEPT](05-union-intersect-except.md) | UNION vs UNION ALL, set operation rules, MySQL 8.0.31 support and older emulations |

> **Tip:** Start with the overview; it uses the same employees and departments tables as every other topic in this section.
