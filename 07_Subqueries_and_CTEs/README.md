# Subqueries, CTEs and Window Functions

Write queries inside queries, name intermediate steps with CTEs, and analyse rows with window functions, the core of advanced SQL interviews.

## What you will learn

- How to use the result of one query inside another (subqueries).
- How correlated subqueries run row by row, and how to make them faster.
- How to break complex logic into readable steps with `WITH` and walk hierarchies with recursive CTEs.
- How to rank, compare and total rows without losing detail using window functions.

## Why it matters

Questions like "Nth highest salary", "top 3 products per category", "employees above their department average" and "remove duplicate rows" appear in almost every SQL interview. All of them are solved with the tools in this section. CTEs and window functions need **MySQL 8.0** or later.

## Topics in order

1. [Subqueries](01-subqueries.md) - scalar, multi-row, row and table subqueries, IN/ANY/ALL, EXISTS, and subquery vs JOIN.
2. [Correlated subqueries](02-correlated-subqueries.md) - row-by-row execution, classic examples and rewrites with JOIN or window functions.
3. [Common table expressions](03-common-table-expressions.md) - the WITH clause, multiple CTEs, recursive CTEs and the recursion limit.
4. [Window functions](04-window-functions.md) - OVER, PARTITION BY, ROW_NUMBER/RANK/DENSE_RANK, LAG/LEAD, running totals and classic problems.

> **Tip:** Make sure you are comfortable with [GROUP BY and HAVING](../05_Functions_and_Grouping/02-group-by-and-having.md) and [JOINs](../06_Joins_and_Set_Operations/01-joins-overview.md) before starting.
