# Functions and Grouping

Learn how MySQL summarises data with aggregate functions and GROUP BY, and how built-in functions clean, format and transform values.

## What you will learn

- How to turn many rows into one answer: totals, averages, counts, highest and lowest values.
- How to group rows (per department, per month, per customer) and filter those groups with HAVING.
- The everyday string, number, date, conversion and conditional functions used in real queries.

## Why it matters

Almost every report, dashboard and interview SQL round asks for something like "average salary per department" or "customers with more than 5 orders". These topics are the bridge between simple SELECT queries and real analytics.

## Topics

| # | Topic | What it covers |
|---|---|---|
| 1 | [Aggregate functions](01-aggregate-functions.md) | COUNT, SUM, AVG, MIN, MAX, GROUP_CONCAT and how NULLs are treated |
| 2 | [GROUP BY and HAVING](02-group-by-and-having.md) | Grouping rows, filtering groups, WHERE vs HAVING, ONLY_FULL_GROUP_BY, WITH ROLLUP |
| 3 | [Built-in functions](03-built-in-functions.md) | String, numeric, date/time, CAST/CONVERT and IF/IFNULL/COALESCE/NULLIF |

> **Tip:** Read the topics in order. GROUP BY builds on aggregate functions, and built-in functions are used inside both.
