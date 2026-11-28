# Data aur Database

Data raw facts hota hai, information processed data hoti hai, aur database data ka organised collection hai jise software reliably store, search aur update kar sake.

## Data kya hai?

Data ek raw fact hai jiska koi context nahi hota. `85`, `Rahul`, `2024-07-15` data hain. Akele yeh kuch nahi batate.

School ka attendance register socho jab kisi ne usse padha bhi nahi: bas naam, ticks aur crosses.

| Raw data |
|---|
| Rahul |
| 85 |
| Maths |
| 2024-07-15 |

## Information kya hai?

Information woh data hai jise process, organise ya context diya gaya ho taaki uska matlab nikle.

> "Rahul ne 15 July 2024 ko Maths mein 85 score kiye" yeh information hai.

| Data | Information |
|---|---|
| Raw, unorganised facts | Processed, organised, meaningful |
| Koi context nahi | Context hota hai |
| Processing ka input | Processing ka output |
| Example: `85, 92, 78` | Example: "Class average 85 hai" |
| Decision ke liye seedha useful nahi | Decision lene mein use hoti hai |

> **Tip:** Yaad rakhne ka aasaan tareeka: Data + Context/Processing = Information.

## Database kya hai?

Database related data ka organised collection hai, jo electronically store hota hai, taaki use aasaani se access, manage aur update kiya ja sake.

Real-life analogy: library. Books (data) dher mein nahi phenki jaati; subject, author aur shelf number se arrange hoti hain (organisation), aur ek catalogue (index) hota hai jisse koi bhi book jaldi mil jaaye.

Database woh cheezein deta hai jo files ke dher mein nahi hoti:

- **Structure** — data ek defined format mein store hota hai (tables, documents...).
- **Fast search** — indexes se lakhon rows mein se ek row turant milti hai.
- **Safe sharing** — kai users ek saath read aur write kar sakte hain.
- **Rules** — constraints galat data rokte hain (jaise negative salary).
- **Recovery** — crash hone par bhi committed data nahi khota.

## Databases ke real examples

| Application | Database kya store karta hai |
|---|---|
| Flipkart / Amazon | Customers, products, orders, payments, reviews |
| Bank (SBI, HDFC) | Accounts, balances, transactions, loans |
| IRCTC | Trains, seats, bookings, PNR status |
| Instagram | Users, posts, likes, comments, followers |
| College ERP | Students, courses, marks, attendance, fees |
| Hospital | Patients, doctors, appointments, prescriptions |

Database table ka ek chhota example:

```sql
CREATE TABLE students (
  student_id INT PRIMARY KEY,
  name       VARCHAR(50),
  course     VARCHAR(30),
  marks      INT
);

INSERT INTO students VALUES
  (1, 'Rahul', 'BCA', 85),
  (2, 'Priya', 'BTech', 92),
  (3, 'Aman', 'BCA', 78);

SELECT * FROM students;
```

| student_id | name | course | marks |
|---|---|---|---|
| 1 | Rahul | BCA | 85 |
| 2 | Priya | BTech | 92 |
| 3 | Aman | BCA | 78 |

Us data ko information mein badalna:

```sql
SELECT course, AVG(marks) AS avg_marks
FROM students
GROUP BY course;
```

| course | avg_marks |
|---|---|
| BCA | 81.5000 |
| BTech | 92.0000 |

## DBMS kya hai?

**Database Management System (DBMS)** woh software hai jo database ko create, store, manage aur uska access control karta hai. MySQL, PostgreSQL, Oracle, SQL Server aur MongoDB sab DBMS hain.

```
User / Application  --->  DBMS (MySQL)  --->  Database files on disk
```

Iske baare mein aur [DBMS vs file system](02-dbms-vs-file-system.md) aur [DBMS vs RDBMS](03-dbms-vs-rdbms.md) mein.

## Databases ke types

### 1. Relational (SQL) databases

Data tables (rows aur columns) mein store hota hai. Tables keys se jude hote hain. SQL se query karte hain. Strong consistency (ACID).

Examples: MySQL, PostgreSQL, Oracle, SQL Server. Banking, orders, ERP ke liye — jahan structure aur relationships clear hon.

### 2. NoSQL databases

"Not only SQL". Flexible schema, scale aur specific access patterns ke liye bane hain.

| NoSQL type | Data kaisa dikhta hai | Examples | Kiske liye achha |
|---|---|---|---|
| Document | JSON jaise documents | MongoDB, CouchDB | Product catalogue, user profiles |
| Key-value | `key -> value` pairs | Redis, DynamoDB | Caching, sessions, shopping cart |
| Graph | Nodes aur edges | Neo4j, Amazon Neptune | Social network, recommendations, fraud detection |
| Columnar (wide-column) | Column-family wise data | Cassandra, HBase | Bahut zyada writes, analytics |

MongoDB mein ek document aisa dikhta hai:

```
{ "_id": 1, "name": "Rahul", "skills": ["SQL", "Java"], "address": { "city": "Pune" } }
```

### 3. Time-series databases

Timestamp wale data points ke liye optimised: sensor readings, stock prices, server metrics. Examples: InfluxDB, TimescaleDB, Prometheus.

### 4. In-memory databases

Data disk ki jagah RAM mein rakhte hain, microsecond reads ke liye. Examples: Redis, Memcached, SAP HANA. MySQL ke aage cache ki tarah use hote hain.

### Summary table

| Type | Structure | Schema | Example | Typical use |
|---|---|---|---|---|
| Relational | Tables | Fixed | MySQL | Banking, e-commerce orders |
| Document | JSON documents | Flexible | MongoDB | Catalogues, CMS |
| Key-value | Key/value | None | Redis | Cache, sessions |
| Graph | Nodes/edges | Flexible | Neo4j | Friends-of-friends |
| Columnar | Column families | Flexible | Cassandra | IoT, logs at scale |
| Time-series | Timestamped points | Semi-fixed | InfluxDB | Monitoring, stock ticks |
| In-memory | RAM structures | Varies | Redis | Leaderboards, caching |

> **Interview tip:** Real systems aksar ek se zyada database use karte hain: orders ke liye MySQL, cache ke liye Redis, search ke liye Elasticsearch. Ise **polyglot persistence** kehte hain.

## Common mistakes

- "Data aur information same hain" kehna. Information processed data hai.
- MySQL ko "database" kehna. MySQL ek DBMS hai; database woh data hai jise woh manage karta hai.
- Sochna ki NoSQL ka matlab "kabhi SQL nahi". Matlab hai "not only SQL"; kai NoSQL stores ki SQL jaisi query language hoti hai.
- Sochna ki NoSQL hamesha fast hai. Woh sirf usi access pattern ke liye fast hai jiske liye bana hai.

## Interview questions

**Q1. Data aur information mein kya difference hai?**
Data raw, unprocessed facts hai; information woh data hai jise process karke context diya gaya ho taaki woh meaningful aur decisions ke liye useful ho.

**Q2. Database kya hai?**
Related data ka organised collection jo electronically store hota hai taaki efficiently access, manage aur update ho sake.

**Q3. DBMS kya hai? Examples do.**
Database create, manage aur access control karne wala software, jaise MySQL, PostgreSQL, Oracle, MongoDB.

**Q4. NoSQL databases ke types batao.**
Document, key-value, graph aur wide-column (columnar).

**Q5. NoSQL ki jagah relational database kab choose karoge?**
Jab data structured ho, relationships important hon aur strong consistency aur transactions (ACID) chahiye, jaise banking ya orders.

## Quick recap

- Data = raw facts; information = context ke saath processed data.
- Database related data ka organised, electronically stored collection hai.
- DBMS (jaise MySQL) woh software hai jo database manage karta hai.
- Relational databases data tables mein rakhte hain aur SQL use karte hain.
- NoSQL types: document, key-value, graph, columnar.
- Time-series aur in-memory databases special needs (metrics, speed) solve karte hain.
