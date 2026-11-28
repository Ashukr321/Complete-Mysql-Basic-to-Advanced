# Querying Data (data padhna)

Bilkul wahi data padhna seekho jo chahiye: columns choose karo, rows filter karo, results sort aur page karo, NULLs handle karo aur CASE se if-then-else logic lagao.

## Aap kya seekhoge

Roz ka zyadatar SQL (aur zyadatar interview questions) `SELECT` hi hota hai. Ye chapter aapko simple `SELECT` se le jaata hai operators se filtering, pattern matching, sorting, pagination, NULL behaviour aur conditional logic tak. Har topic mein wahi chhota `employees` table use hota hai taaki aap data ki jagah concept par focus karo.

## Ye kyun zaroori hai

- Reports, dashboards aur APIs sab ek achhe SELECT se start hote hain.
- Interviewers ko yahan ke traps bahut pasand hain: NULL ke saath `NOT IN`, AND/OR precedence, second-highest salary, `= NULL`.
- Achhi filtering aur pagination ki aadat bade tables par queries fast rakhti hai.

## Topics order mein

1. [SELECT and DISTINCT](01-select-and-distinct.md) - columns choose karna, aliases, computed columns, duplicates hatana, logical execution order.
2. [WHERE and operators](02-where-and-operators.md) - comparison, AND/OR/NOT, precedence, arithmetic, backticks.
3. [IN, BETWEEN and LIKE](03-in-between-like.md) - lists, inclusive ranges, patterns, escaping, REGEXP aur NOT IN ka NULL trap.
4. [ORDER BY, LIMIT and OFFSET](04-order-by-limit-offset.md) - sorting, top-N, Nth highest, OFFSET vs keyset pagination.
5. [NULL handling](05-null-handling.md) - IS NULL, three-valued logic, IFNULL, COALESCE, NULLIF, `<=>`, aggregates aur sorting mein NULL.
6. [CASE expression](06-case-expression.md) - simple aur searched CASE, conditional counts, pivots, UPDATE mein CASE, IF().

> **Tip:** Har example khud MySQL 8 par chalao. Pehle topic se `employees` table ek baar bana lo aur baar baar use karo.
