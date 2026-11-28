# Functions और Grouping

सीखें कि MySQL aggregate functions और GROUP BY से data को summarise कैसे करता है, और built-in functions values को साफ़, format और transform कैसे करते हैं।

## आप क्या सीखेंगे

- बहुत सारी rows को एक जवाब में बदलना: total, average, count, सबसे बड़ी और सबसे छोटी value।
- Rows को group करना (हर department, हर महीना, हर customer) और उन groups को HAVING से filter करना।
- रोज़ इस्तेमाल होने वाले string, number, date, conversion और conditional functions।

## यह क्यों ज़रूरी है

लगभग हर report, dashboard और interview का SQL round कुछ ऐसा पूछता है जैसे "हर department की average salary" या "वे customers जिनके 5 से ज़्यादा orders हैं"। ये topics साधारण SELECT queries और असली analytics के बीच का पुल हैं।

## Topics

| # | Topic | क्या cover होता है |
|---|---|---|
| 1 | [Aggregate functions](01-aggregate-functions.md) | COUNT, SUM, AVG, MIN, MAX, GROUP_CONCAT और NULLs के साथ क्या होता है |
| 2 | [GROUP BY और HAVING](02-group-by-and-having.md) | Rows को group करना, groups filter करना, WHERE बनाम HAVING, ONLY_FULL_GROUP_BY, WITH ROLLUP |
| 3 | [Built-in functions](03-built-in-functions.md) | String, numeric, date/time, CAST/CONVERT और IF/IFNULL/COALESCE/NULLIF |

> **Tip:** Topics को क्रम से पढ़ें। GROUP BY aggregate functions पर आधारित है, और built-in functions दोनों के अंदर इस्तेमाल होते हैं।
