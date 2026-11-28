# Denormalization ko samjho

Denormalization jaan-boojh kar normalized schema mein redundant data add karta hai taaki frequent reads ko kam joins chahiye aur wo fast chalein.

## Denormalization kya hai?

Flipkart ka order page socho. Usme customer name, product name, price aur delivery city dikhti hai. Fully normalized design mein ye har page load par 4-table join hai, lakhon users ke liye. Flipkart chahega ki kuch values ek baar orders table mein **copy** kar le aur turant padh le.

Denormalization ka matlab "kabhi normalize na karna" **nahi** hai. Pehle normalize karo (dekho [Normal forms](02-normal-forms.md)), phir jahan performance demand kare wahan soch-samajh kar redundancy add karo.

> **Note:** Denormalization read speed ke badle write cost aur storage deta hai.

## Kab use karein

| Situation | Denormalize kyun help karta hai |
|---|---|
| Read-heavy apps (feeds, product pages) | Reads writes se 100:1 zyada; hot path par joins avoid karo |
| Reporting aur dashboards | Lakhon rows par aggregates live compute karna slow hai |
| Data warehouses / analytics (star schema) | Wide fact aur dimension tables BI tools ke liye aasaan |
| Historical snapshots | Order ko price *purchase ke time wali* rakhni hai, chahe baad mein product price badal jaaye |
| Distributed / NoSQL-style storage | Shards ke across joins mehenge hain |

Write-heavy OLTP tables ke liye avoid karo jahan consistency sabse important hai (bank balances, inventory counts bina dhyan ke).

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

Har order list ko join chahiye:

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

Frequently read column ko child table mein copy karo.

```sql
ALTER TABLE orders ADD COLUMN customer_name VARCHAR(50);

UPDATE orders o
JOIN customers c ON c.customer_id = o.customer_id
SET o.customer_name = c.name;

-- Ab join ki zaroorat nahi
SELECT order_id, customer_name, amount FROM orders;
```

| order_id | customer_name | amount |
|---|---|---|
| 101 | Aman | 500 |
| 102 | Aman | 300 |
| 103 | Riya | 900 |

Cost: agar Aman apna naam badle, toh dono tables change karne padenge. Inhe [trigger](../08_Database_Objects/04-triggers.md) ya application code se sync rakho:

```sql
CREATE TRIGGER trg_customer_name
AFTER UPDATE ON customers
FOR EACH ROW
  UPDATE orders SET customer_name = NEW.name
  WHERE customer_id = NEW.customer_id;
```

## Technique 2: precomputed counts / derived columns

Aisi value store karo jo calculate ho sakti thi, jaise `order_count` ya `total_spent`.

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

Real life examples: post par likes count, followers count, cart item count.

## Technique 3: summary (aggregate) tables

Reports ke liye alag table banao aur periodically refresh karo (nightly cron job ya MySQL `EVENT`).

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

> **Tip:** MySQL mein materialized views nahi hote. Event ya cron se refresh hone wala summary table usual substitute hai. Normal [view](../08_Database_Objects/01-views.md) data store **nahi** karta, isliye wo denormalization nahi hai.

## Doosri techniques

| Technique | Example |
|---|---|
| History values store karna | Checkout par `products.price` se `order_items.unit_price` copy karna |
| 1:1 tables merge karna | `user_profile` ke columns `users` ke andar daal do |
| Read-mostly attributes ke liye JSON column | Key-value table ki jagah `products.specs JSON` |
| Star schema | Warehouse mein fact table `sales` + wide dimension tables |

## Trade-offs

| Fayda | Cost |
|---|---|
| Kam joins, fast reads | Extra storage |
| Reports ke liye simple queries | Slow, complex writes |
| Hot read paths par kam CPU | Inconsistent copies ka risk (update anomalies wapas) |
| Caching-style access ke liye achha | Sync logic (triggers/jobs) maintain karna padta hai |

## Normalization vs denormalization

| Point | Normalization | Denormalization |
|---|---|---|
| Goal | Redundancy hatana, integrity ensure karna | Read performance badhana |
| Redundancy | Minimal | Intentional |
| Tables ki sankhya | Zyada | Kam / wide |
| Joins | Zyada | Kam |
| Writes | Fast aur simple | Slow (copies update) |
| Reads | Slow ho sakte hain | Fast |
| Storage | Kam | Zyada |
| Best for | OLTP (banking, order entry) | OLAP, reporting, read-heavy apps |

## Common mistakes

- Measure kiye bina denormalize karna; pehle sahi [indexes](../08_Database_Objects/02-indexes.md) lagao aur EXPLAIN se check karo.
- Copies update karna bhool jana, jisse stale data reh jaata hai.
- Unnormalized design se shuru karke usse "denormalized" bolna.
- Write-heavy tables ko denormalize karna, jisse har insert mehenga ho jaata hai.
- Aisa data copy karna jo hamesha current hona chahiye (jaise stock quantity) bina reliable sync ke.

## Interview questions

**Q1. Denormalization kya hai?**
Normalized schema mein jaan-boojh kar redundant data add karna taaki joins avoid karke reads fast hon.

**Q2. Kya denormalization aur unnormalized table same hain?**
Nahi. Denormalization normalization ke baad ka deliberate step hai; unnormalized data kabhi properly design hi nahi hua.

**Q3. Aap kab denormalize karoge?**
Read-heavy workloads, reporting, analytics, order price jaise historical snapshots, aur jahan joins bahut mehenge hon.

**Q4. Denormalized data consistent kaise rakhte ho?**
Triggers, transactions ke andar application logic, ya periodic batch refresh jobs.

**Q5. Real examples do.**
Posts par likes count, `order_items.unit_price`, daily sales summary tables.

## Quick recap

- Denormalization = fast reads ke liye deliberate redundancy.
- Pehle normalize, phir sirf measured hot spots ko denormalize.
- Techniques: redundant columns, precomputed counts, summary tables, history values.
- Cost: storage, slow writes, inconsistency ka risk.
- Copies ko triggers, transactions ya scheduled jobs se sync rakho.
- OLTP normalized ki taraf, OLAP/reporting denormalized ki taraf.
