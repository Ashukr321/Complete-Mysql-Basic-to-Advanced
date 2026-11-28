# Subqueries, CTEs और Window Functions

Query के अंदर query लिखें, CTEs से बीच के steps को नाम दें, और window functions से rows का विश्लेषण करें। यह advanced SQL interviews का मूल है।

## आप क्या सीखेंगे

- एक query का result दूसरी query के अंदर कैसे इस्तेमाल करें (subqueries)।
- Correlated subqueries row-दर-row कैसे चलती हैं, और उन्हें तेज़ कैसे बनाएँ।
- `WITH` से जटिल logic को पढ़ने योग्य steps में बाँटना और recursive CTEs से hierarchy पार करना।
- Window functions से बिना detail खोए rows को rank, compare और total करना।

## यह क्यों ज़रूरी है

"Nth highest salary", "हर category के top 3 products", "अपने department औसत से ज़्यादा कमाने वाले employees" और "duplicate rows हटाओ" जैसे सवाल लगभग हर SQL interview में आते हैं। इन सबका हल इस section के tools से होता है। CTEs और window functions के लिए **MySQL 8.0** या उससे नया version चाहिए।

## Topics क्रम में

1. [Subqueries](01-subqueries.md) - scalar, multi-row, row और table subqueries, IN/ANY/ALL, EXISTS, और subquery vs JOIN।
2. [Correlated subqueries](02-correlated-subqueries.md) - row-दर-row execution, उदाहरण और JOIN या window functions से rewrite।
3. [Common table expressions](03-common-table-expressions.md) - WITH clause, multiple CTEs, recursive CTEs और recursion limit।
4. [Window functions](04-window-functions.md) - OVER, PARTITION BY, ROW_NUMBER/RANK/DENSE_RANK, LAG/LEAD, running totals और classic problems।

> **Tip:** शुरू करने से पहले [GROUP BY and HAVING](../05_Functions_and_Grouping/02-group-by-and-having.md) और [JOINs](../06_Joins_and_Set_Operations/01-joins-overview.md) अच्छी तरह समझ लें।
