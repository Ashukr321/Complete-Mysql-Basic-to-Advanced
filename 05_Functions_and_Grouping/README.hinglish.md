# Functions aur Grouping

Seekho MySQL aggregate functions aur GROUP BY se data ko summarise kaise karta hai, aur built-in functions values ko clean, format aur transform kaise karte hain.

## Aap kya seekhenge

- Bahut saari rows ko ek answer mein badalna: total, average, count, sabse zyada aur sabse kam value.
- Rows ko group karna (har department, har month, har customer) aur un groups ko HAVING se filter karna.
- Roz use hone wale string, number, date, conversion aur conditional functions.

## Ye kyun zaroori hai

Lagbhag har report, dashboard aur interview ka SQL round kuch aisa poochta hai jaise "har department ki average salary" ya "wo customers jinke 5 se zyada orders hain". Ye topics simple SELECT queries aur real analytics ke beech ka bridge hain.

## Topics

| # | Topic | Kya cover hota hai |
|---|---|---|
| 1 | [Aggregate functions](01-aggregate-functions.md) | COUNT, SUM, AVG, MIN, MAX, GROUP_CONCAT aur NULLs ke saath kya hota hai |
| 2 | [GROUP BY aur HAVING](02-group-by-and-having.md) | Rows ko group karna, groups filter karna, WHERE vs HAVING, ONLY_FULL_GROUP_BY, WITH ROLLUP |
| 3 | [Built-in functions](03-built-in-functions.md) | String, numeric, date/time, CAST/CONVERT aur IF/IFNULL/COALESCE/NULLIF |

> **Tip:** Topics ko order mein padho. GROUP BY aggregate functions par based hai, aur built-in functions dono ke andar use hote hain.
