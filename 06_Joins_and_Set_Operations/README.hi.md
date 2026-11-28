# Joins और Set Operations

सीखें कि JOINs से कई tables का data कैसे combine करते हैं, और UNION, INTERSECT और EXCEPT से result sets को जोड़ना या compare करना।

## आप क्या सीखेंगे

- Normalised databases data को अलग-अलग tables में क्यों बाँटते हैं, और JOINs उसे वापस कैसे जोड़ते हैं।
- हर join type: INNER, LEFT, RIGHT, FULL (MySQL में emulated), SELF, CROSS और NATURAL।
- Unmatched rows कैसे ढूँढें (anti-joins) और "filter ON में या WHERE में" वाले trap से कैसे बचें।
- Set operations पूरे result sets को कैसे combine करते हैं, और उनके नियम।

## यह क्यों ज़रूरी है

असली data कभी एक table में नहीं होता: orders customers से जुड़े होते हैं, employees departments से। Backend और data interviews में JOINs सबसे ज़्यादा पूछा जाने वाला SQL topic है, और उसके ठीक बाद set operations आते हैं।

## Topics

| # | Topic | क्या cover होता है |
|---|---|---|
| 1 | [Joins overview](01-joins-overview.md) | Joins क्यों हैं, sample tables और सभी 7 Venn-diagram joins एक नज़र में |
| 2 | [INNER JOIN](02-inner-join.md) | Matching rows, ON बनाम USING, 3+ tables का join, one-to-many से duplicates |
| 3 | [Outer joins](03-outer-joins.md) | LEFT, RIGHT, emulated FULL JOIN, anti-joins, ON बनाम WHERE gotcha |
| 4 | [SELF, CROSS और NATURAL JOIN](04-self-cross-natural-join.md) | Employee-manager hierarchy, cartesian product, NATURAL JOIN जोखिम भरा क्यों है |
| 5 | [UNION, INTERSECT और EXCEPT](05-union-intersect-except.md) | UNION बनाम UNION ALL, set operation के नियम, MySQL 8.0.31 support और पुराने versions के emulations |

> **Tip:** Overview से शुरू करें; इसमें वही employees और departments tables हैं जो इस section के हर topic में इस्तेमाल होते हैं।
