# Querying Data (data पढ़ना)

ठीक वही data पढ़ना सीखें जो चाहिए: columns चुनें, rows filter करें, results sort और page करें, NULLs संभालें और CASE से if-then-else logic लगाएँ।

## आप क्या सीखेंगे

रोज़ का ज़्यादातर SQL (और ज़्यादातर interview सवाल) `SELECT` ही होता है। यह chapter आपको सीधे `SELECT` से operators द्वारा filtering, pattern matching, sorting, pagination, NULL व्यवहार और conditional logic तक ले जाता है। हर topic में वही छोटा `employees` table इस्तेमाल होता है ताकि आप data की जगह concept पर ध्यान दें।

## यह क्यों ज़रूरी है

- Reports, dashboards और APIs सब एक अच्छे SELECT से शुरू होते हैं।
- Interviewers को यहाँ के traps बहुत पसंद हैं: NULL के साथ `NOT IN`, AND/OR precedence, second-highest salary, `= NULL`।
- अच्छी filtering और pagination की आदत बड़े tables पर queries तेज़ रखती है।

## Topics क्रम में

1. [SELECT and DISTINCT](01-select-and-distinct.md) - columns चुनना, aliases, computed columns, duplicates हटाना, logical execution order।
2. [WHERE and operators](02-where-and-operators.md) - comparison, AND/OR/NOT, precedence, arithmetic, backticks।
3. [IN, BETWEEN and LIKE](03-in-between-like.md) - lists, inclusive ranges, patterns, escaping, REGEXP और NOT IN का NULL trap।
4. [ORDER BY, LIMIT and OFFSET](04-order-by-limit-offset.md) - sorting, top-N, Nth highest, OFFSET vs keyset pagination।
5. [NULL handling](05-null-handling.md) - IS NULL, three-valued logic, IFNULL, COALESCE, NULLIF, `<=>`, aggregates और sorting में NULL।
6. [CASE expression](06-case-expression.md) - simple और searched CASE, conditional counts, pivots, UPDATE में CASE, IF()।

> **Tip:** हर example ख़ुद MySQL 8 पर चलाएँ। पहले topic से `employees` table एक बार बना लें और बार-बार इस्तेमाल करें।
