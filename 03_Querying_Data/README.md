# Querying Data

Learn to read exactly the data you need: choose columns, filter rows, sort and page results, handle NULLs and add if-then-else logic with CASE.

## What you will learn

Most of your day-to-day SQL (and most interview questions) is `SELECT`. This chapter takes you from a plain `SELECT` to filtering with operators, pattern matching, sorting, pagination, NULL behaviour and conditional logic. Every topic uses the same small `employees` table so you can focus on the concept, not the data.

## Why it matters

- Reports, dashboards and APIs all start with a well-written SELECT.
- Interviewers love the traps covered here: `NOT IN` with NULL, AND/OR precedence, second-highest salary, `= NULL`.
- Good filtering and pagination habits keep queries fast on big tables.

## Topics in order

1. [SELECT and DISTINCT](01-select-and-distinct.md) - pick columns, aliases, computed columns, remove duplicates, logical execution order.
2. [WHERE and operators](02-where-and-operators.md) - comparison, AND/OR/NOT, precedence, arithmetic, backticks.
3. [IN, BETWEEN and LIKE](03-in-between-like.md) - lists, inclusive ranges, patterns, escaping, REGEXP and the NOT IN NULL trap.
4. [ORDER BY, LIMIT and OFFSET](04-order-by-limit-offset.md) - sorting, top-N, Nth highest, OFFSET vs keyset pagination.
5. [NULL handling](05-null-handling.md) - IS NULL, three-valued logic, IFNULL, COALESCE, NULLIF, `<=>`, NULL in aggregates and sorting.
6. [CASE expression](06-case-expression.md) - simple and searched CASE, conditional counts, pivots, CASE in UPDATE, IF().

> **Tip:** Run every example yourself on MySQL 8. Create the `employees` table from the first topic once and reuse it.
