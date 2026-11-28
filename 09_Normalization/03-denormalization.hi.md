# Denormalization समझें

Denormalization जानबूझकर normalized schema में redundant data जोड़ता है ताकि बार-बार होने वाले reads को कम joins चाहिए और वे तेज़ चलें।

## Denormalization क्या है?

Flipkart का order page सोचिए। उसमें customer name, product name, price और delivery city दिखती है। पूरी तरह normalized design में यह हर page load पर 4-table join है, लाखों users के लिए। Flipkart चाहेगा कि कुछ values एक बार orders table में **copy** कर ले और तुरंत पढ़ ले।

Denormalization का मतलब "कभी normalize न करना" **नहीं** है। पहले normalize करें (देखें [Normal forms](02-normal-forms.md)), फिर जहाँ performance की माँग हो वहाँ सोच-समझकर redundancy जोड़ें।

> **Note:** Denormalization read speed के बदले write cost और storage देता है।

## कब इस्तेमाल करें

| स्थिति | Denormalize क्यों मदद करता है |
|---|---|
| Read-heavy apps (feeds, product pages) | Reads, writes से 100:1 ज़्यादा; hot path पर joins से बचें |
| Reporting और dashboards | लाखों rows पर aggregates live निकालना धीमा है |
| Data warehouses / analytics (star schema) | Wide fact और dimension tables BI tools के लिए आसान |
| Historical snapshots | Order को *खरीद के समय वाली* price रखनी है, भले बाद में product price बदल जाए |
| Distributed / NoSQL-style storage | Shards के पार joins महँगे हैं |

Write-heavy OLTP tables के लिए इससे बचें जहाँ consistency सबसे ज़रूरी है (bank balances, बिना सावधानी के inventory counts)।

## Running example

Normalized tables:

**customers**

| customer_id | name | city |
|---|---|---|
| 1 | Aman | Delhi |
| 2 | Riya | Pune |

**orders**

| order_id | customer_id | amount |
|---|---|---|
| 101 | 1 | 500 |
| 102 | 1 | 300 |
| 103 | 2 | 900 |

हर order list को join चाहिए:

```sql
SELECT o.order_id, c.name, c.city, o.amount
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id;
```

| order_id | name | city | amount |
|---|---|---|---|
| 101 | Aman | Delhi | 500 |
| 102 | Aman | Delhi | 300 |
| 103 | Riya | Pune | 900 |

## Technique 1: redundant columns

बार-बार पढ़े जाने वाले column को child table में copy करें।

```sql
ALTER TABLE orders ADD COLUMN customer_name VARCHAR(50);

UPDATE orders o
JOIN customers c ON c.customer_id = o.customer_id
SET o.customer_name = c.name;

-- अब join की ज़रूरत नहीं
SELECT order_id, customer_name, amount FROM orders;
```

| order_id | customer_name | amount |
|---|---|---|
| 101 | Aman | 500 |
| 102 | Aman | 300 |
| 103 | Riya | 900 |

कीमत: अगर Aman अपना नाम बदले, तो दोनों tables बदलने होंगे। इन्हें [trigger](../08_Database_Objects/04-triggers.md) या application code से sync रखें:

```sql
CREATE TRIGGER trg_customer_name
AFTER UPDATE ON customers
FOR EACH ROW
  UPDATE orders SET customer_name = NEW.name
  WHERE customer_id = NEW.customer_id;
```

## Technique 2: precomputed counts / derived columns

ऐसी value store करें जो गणना से निकल सकती थी, जैसे `order_count` या `total_spent`।

```sql
ALTER TABLE customers
  ADD COLUMN order_count INT DEFAULT 0,
  ADD COLUMN total_spent DECIMAL(10,2) DEFAULT 0;

UPDATE customers c
SET order_count = (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.customer_id),
    total_spent = (SELECT COALESCE(SUM(amount),0) FROM orders o WHERE o.customer_id = c.customer_id);

SELECT customer_id, name, order_count, total_spent FROM customers;
```

| customer_id | name | order_count | total_spent |
|---|---|---|---|
| 1 | Aman | 2 | 800.00 |
| 2 | Riya | 1 | 900.00 |

असल जीवन के उदाहरण: post पर likes count, followers count, cart item count।

## Technique 3: summary (aggregate) tables

Reports के लिए अलग table बनाएँ और समय-समय पर refresh करें (nightly cron job या MySQL `EVENT`)।

```sql
CREATE TABLE city_sales_summary AS
SELECT c.city, COUNT(*) AS orders, SUM(o.amount) AS revenue
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id
GROUP BY c.city;

SELECT * FROM city_sales_summary;
```

| city | orders | revenue |
|---|---|---|
| Delhi | 2 | 800.00 |
| Pune | 1 | 900.00 |

> **Tip:** MySQL में materialized views नहीं होते। Event या cron से refresh होने वाला summary table सामान्य विकल्प है। सामान्य [view](../08_Database_Objects/01-views.md) data store **नहीं** करता, इसलिए वह denormalization नहीं है।

## अन्य techniques

| Technique | उदाहरण |
|---|---|
| History values store करना | Checkout पर `products.price` से `order_items.unit_price` copy करना |
| 1:1 tables को मिलाना | `user_profile` के columns `users` के अंदर रखना |
| Read-mostly attributes के लिए JSON column | Key-value table की जगह `products.specs JSON` |
| Star schema | Warehouse में fact table `sales` + wide dimension tables |

## Trade-offs

| फ़ायदा | कीमत |
|---|---|
| कम joins, तेज़ reads | Extra storage |
| Reports के लिए सरल queries | धीमे, जटिल writes |
| Hot read paths पर कम CPU | Inconsistent copies का खतरा (update anomalies वापस) |
| Caching जैसे access के लिए अच्छा | Sync logic (triggers/jobs) संभालना पड़ता है |

## Normalization बनाम denormalization

| बिंदु | Normalization | Denormalization |
|---|---|---|
| लक्ष्य | Redundancy हटाना, integrity सुनिश्चित करना | Read performance बढ़ाना |
| Redundancy | न्यूनतम | जानबूझकर |
| Tables की संख्या | ज़्यादा | कम / wide |
| Joins | ज़्यादा | कम |
| Writes | तेज़ और सरल | धीमे (copies update) |
| Reads | धीमे हो सकते हैं | तेज़ |
| Storage | कम | ज़्यादा |
| किसके लिए best | OLTP (banking, order entry) | OLAP, reporting, read-heavy apps |

## आम गलतियाँ

- मापे बिना denormalize करना; पहले सही [indexes](../08_Database_Objects/02-indexes.md) लगाएँ और EXPLAIN से जाँचें।
- Copies update करना भूल जाना, जिससे पुराना (stale) data रह जाता है।
- Unnormalized design से शुरू करके उसे "denormalized" कहना।
- Write-heavy tables को denormalize करना, जिससे हर insert महँगा हो जाता है।
- ऐसा data copy करना जो हमेशा ताज़ा होना चाहिए (जैसे stock quantity) बिना भरोसेमंद sync के।

## Interview questions

**Q1. Denormalization क्या है?**
Normalized schema में जानबूझकर redundant data जोड़ना ताकि joins से बचकर reads तेज़ हों।

**Q2. क्या denormalization और unnormalized table एक ही हैं?**
नहीं। Denormalization, normalization के बाद का सोचा-समझा कदम है; unnormalized data कभी ठीक से design ही नहीं हुआ।

**Q3. आप कब denormalize करेंगे?**
Read-heavy workloads, reporting, analytics, order price जैसे historical snapshots, और जहाँ joins बहुत महँगे हों।

**Q4. Denormalized data को consistent कैसे रखते हैं?**
Triggers, transactions के अंदर application logic, या periodic batch refresh jobs।

**Q5. असली उदाहरण दीजिए।**
Posts पर likes count, `order_items.unit_price`, daily sales summary tables।

## Quick recap

- Denormalization = तेज़ reads के लिए जानबूझकर redundancy।
- पहले normalize, फिर केवल मापे गए hot spots को denormalize।
- Techniques: redundant columns, precomputed counts, summary tables, history values।
- कीमत: storage, धीमे writes, inconsistency का खतरा।
- Copies को triggers, transactions या scheduled jobs से sync रखें।
- OLTP normalized की ओर, OLAP/reporting denormalized की ओर।
