# Joins aur Set Operations

Seekho JOINs se kai tables ka data kaise combine karte hain, aur UNION, INTERSECT aur EXCEPT se result sets ko jodna ya compare karna.

## Aap kya seekhenge

- Normalised databases data ko alag tables mein kyun todte hain, aur JOINs use wapas kaise jodte hain.
- Har join type: INNER, LEFT, RIGHT, FULL (MySQL mein emulated), SELF, CROSS aur NATURAL.
- Unmatched rows kaise dhoondhein (anti-joins) aur "filter ON mein ya WHERE mein" wale trap se kaise bachein.
- Set operations poore result sets ko kaise combine karte hain, aur unke rules.

## Ye kyun zaroori hai

Real data kabhi ek table mein nahi hota: orders customers se jude hote hain, employees departments se. Backend aur data interviews mein JOINs sabse zyada poocha jaane wala SQL topic hai, aur uske turant baad set operations aate hain.

## Topics

| # | Topic | Kya cover hota hai |
|---|---|---|
| 1 | [Joins overview](01-joins-overview.md) | Joins kyun hain, sample tables aur saare 7 Venn-diagram joins ek nazar mein |
| 2 | [INNER JOIN](02-inner-join.md) | Matching rows, ON vs USING, 3+ tables ka join, one-to-many se duplicates |
| 3 | [Outer joins](03-outer-joins.md) | LEFT, RIGHT, emulated FULL JOIN, anti-joins, ON vs WHERE gotcha |
| 4 | [SELF, CROSS aur NATURAL JOIN](04-self-cross-natural-join.md) | Employee-manager hierarchy, cartesian product, NATURAL JOIN risky kyun hai |
| 5 | [UNION, INTERSECT aur EXCEPT](05-union-intersect-except.md) | UNION vs UNION ALL, set operation rules, MySQL 8.0.31 support aur purane versions ke emulations |

> **Tip:** Overview se shuru karo; isme wahi employees aur departments tables hain jo is section ke har topic mein use hote hain.
