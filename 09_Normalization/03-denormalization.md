# Denormalization

Denormalization deliberately adds redundant data to a normalized schema so that frequent reads need fewer joins and run faster.

## What is denormalization?

Think of a Flipkart order page. It shows the customer name, product name, price and delivery city. In a fully normalized design that is a 4-table join on every page load, for millions of users. Flipkart would rather **copy** a few values into the orders table once and read them instantly.

Denormalization is **not** "never normalizing". You first normalize (see [Normal forms](02-normal-forms.md)), then consciously add redundancy where performance demands it.

> **Note:** Denormalization trades write cost and storage for read speed.

## When to use it

| Situation | Why denormalize helps |
|---|---|
| Read-heavy apps (feeds, product pages) | Reads outnumber writes 100:1; avoid joins on the hot path |
| Reporting and dashboards | Aggregates over millions of rows are slow to compute live |
| Data warehouses / analytics (star schema) | Wide fact and dimension tables are easier for BI tools |
| Historical snapshots | An order must keep the price *at the time of purchase*, even if the product price changes later |
| Distributed / NoSQL-style storage | Joins across shards are expensive |

Avoid it for write-heavy OLTP tables where consistency matters most (bank balances, inventory counts without care).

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

Every order list needs a join:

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

Copy a frequently read column into the child table.

```sql
ALTER TABLE orders ADD COLUMN customer_name VARCHAR(50);

UPDATE orders o
JOIN customers c ON c.customer_id = o.customer_id
SET o.customer_name = c.name;

-- No join needed now
SELECT order_id, customer_name, amount FROM orders;
```

| order_id | customer_name | amount |
|---|---|---|
| 101 | Aman | 500 |
| 102 | Aman | 300 |
| 103 | Riya | 900 |

The cost: if Aman renames himself, both tables must change. Keep them in sync with a [trigger](../08_Database_Objects/04-triggers.md) or application code:

```sql
CREATE TRIGGER trg_customer_name
AFTER UPDATE ON customers
FOR EACH ROW
  UPDATE orders SET customer_name = NEW.name
  WHERE customer_id = NEW.customer_id;
```

## Technique 2: precomputed counts / derived columns

Store a value that could be calculated, like `order_count` or `total_spent`.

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

Examples in real life: likes count on a post, followers count, cart item count.

## Technique 3: summary (aggregate) tables

Build a separate table for reports and refresh it periodically (nightly cron job or a MySQL `EVENT`).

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

> **Tip:** MySQL has no materialized views. A summary table refreshed by an event or cron is the usual substitute. A normal [view](../08_Database_Objects/01-views.md) does **not** store data, so it is not denormalization.

## Other techniques

| Technique | Example |
|---|---|
| Storing history values | `order_items.unit_price` copied from `products.price` at checkout |
| Merging 1:1 tables | Put `user_profile` columns inside `users` |
| JSON column for read-mostly attributes | `products.specs JSON` instead of a key-value table |
| Star schema | Fact table `sales` + wide dimension tables in a warehouse |

## Trade-offs

| Benefit | Cost |
|---|---|
| Fewer joins, faster reads | Extra storage |
| Simpler queries for reports | Slower, more complex writes |
| Less CPU on hot read paths | Risk of inconsistent copies (update anomalies return) |
| Good for caching-style access | Sync logic (triggers/jobs) must be maintained |

## Normalization vs denormalization

| Point | Normalization | Denormalization |
|---|---|---|
| Goal | Remove redundancy, ensure integrity | Improve read performance |
| Redundancy | Minimal | Intentional |
| Number of tables | More | Fewer / wider |
| Joins | More | Fewer |
| Writes | Fast and simple | Slower (update copies) |
| Reads | Can be slower | Faster |
| Storage | Less | More |
| Best for | OLTP (banking, orders entry) | OLAP, reporting, read-heavy apps |

## Common mistakes

- Denormalizing before measuring; first add proper [indexes](../08_Database_Objects/02-indexes.md) and check with EXPLAIN.
- Forgetting to update the copies, leaving stale data.
- Starting with an unnormalized design and calling it "denormalized".
- Denormalizing write-heavy tables, which makes every insert expensive.
- Copying data that must always be current (e.g. stock quantity) without a reliable sync.

## Interview questions

**Q1. What is denormalization?**
Intentionally adding redundant data to a normalized schema to speed up reads by avoiding joins.

**Q2. Is denormalization the same as an unnormalized table?**
No. Denormalization is a deliberate step after normalization; unnormalized data was never designed properly.

**Q3. When would you denormalize?**
Read-heavy workloads, reporting, analytics, historical snapshots like order price, and where joins are too costly.

**Q4. How do you keep denormalized data consistent?**
Triggers, application logic inside transactions, or periodic batch refresh jobs.

**Q5. Give real examples.**
Likes count on posts, `order_items.unit_price`, daily sales summary tables.

## Quick recap

- Denormalization = deliberate redundancy for faster reads.
- Normalize first, denormalize only measured hot spots.
- Techniques: redundant columns, precomputed counts, summary tables, history values.
- Cost: storage, slower writes, risk of inconsistency.
- Keep copies in sync with triggers, transactions or scheduled jobs.
- OLTP leans normalized; OLAP/reporting leans denormalized.
