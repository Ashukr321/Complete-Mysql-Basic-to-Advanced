# Subqueries, CTEs aur Window Functions

Query ke andar query likho, CTEs se beech ke steps ko naam do, aur window functions se rows analyse karo. Ye advanced SQL interviews ka core hai.

## Kya seekhoge

- Ek query ka result dusri query ke andar kaise use karein (subqueries).
- Correlated subqueries row by row kaise chalti hain, aur unko fast kaise banayein.
- `WITH` se complex logic ko readable steps mein todna aur recursive CTEs se hierarchy traverse karna.
- Window functions se bina detail khoye rows ko rank, compare aur total karna.

## Kyun zaroori hai

"Nth highest salary", "har category ke top 3 products", "apne department average se zyada kamane wale employees" aur "duplicate rows hatao" jaise sawaal lagbhag har SQL interview mein aate hain. In sabka solution is section ke tools se hota hai. CTEs aur window functions ke liye **MySQL 8.0** ya usse naya version chahiye.

## Topics order mein

1. [Subqueries](01-subqueries.md) - scalar, multi-row, row aur table subqueries, IN/ANY/ALL, EXISTS, aur subquery vs JOIN.
2. [Correlated subqueries](02-correlated-subqueries.md) - row-by-row execution, classic examples aur JOIN ya window functions se rewrite.
3. [Common table expressions](03-common-table-expressions.md) - WITH clause, multiple CTEs, recursive CTEs aur recursion limit.
4. [Window functions](04-window-functions.md) - OVER, PARTITION BY, ROW_NUMBER/RANK/DENSE_RANK, LAG/LEAD, running totals aur classic problems.

> **Tip:** Shuru karne se pehle [GROUP BY and HAVING](../05_Functions_and_Grouping/02-group-by-and-having.md) aur [JOINs](../06_Joins_and_Set_Operations/01-joins-overview.md) achhe se samajh lo.
