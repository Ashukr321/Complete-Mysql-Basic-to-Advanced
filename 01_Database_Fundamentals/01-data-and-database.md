# Data and Database

Data is raw facts, information is processed data, and a database is an organised collection of data that software can store, search and update reliably.

## What is data?

Data is a raw fact with no context. `85`, `Rahul`, `2024-07-15` are data. Alone, they tell you nothing.

Think of a school attendance register before anyone reads it: just names, ticks and crosses.

| Raw data |
|---|
| Rahul |
| 85 |
| Maths |
| 2024-07-15 |

## What is information?

Information is data that has been processed, organised or given context so it becomes meaningful.

> "Rahul scored 85 in Maths on 15 July 2024" is information.

| Data | Information |
|---|---|
| Raw, unorganised facts | Processed, organised, meaningful |
| No context | Has context |
| Input to processing | Output of processing |
| Example: `85, 92, 78` | Example: "Class average is 85" |
| Not directly useful for decisions | Used for decisions |

> **Tip:** Easy way to remember: Data + Context/Processing = Information.

## What is a database?

A database is an organised collection of related data, stored electronically, so that it can be easily accessed, managed and updated.

Real-life analogy: a library. Books (data) are not thrown in a heap; they are arranged by subject, author and shelf number (organisation), and there is a catalogue (index) to find any book fast.

A database adds things a heap of files does not have:

- **Structure** — data is stored in a defined format (tables, documents...).
- **Fast search** — indexes let you find one row among millions.
- **Safe sharing** — many users can read and write at the same time.
- **Rules** — constraints stop bad data (e.g. negative salary).
- **Recovery** — crashes do not lose committed data.

## Real examples of databases

| Application | What the database stores |
|---|---|
| Flipkart / Amazon | Customers, products, orders, payments, reviews |
| Bank (SBI, HDFC) | Accounts, balances, transactions, loans |
| IRCTC | Trains, seats, bookings, PNR status |
| Instagram | Users, posts, likes, comments, followers |
| College ERP | Students, courses, marks, attendance, fees |
| Hospital | Patients, doctors, appointments, prescriptions |

A tiny example of a database table:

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

Turning that data into information:

```sql
SELECT course, AVG(marks) AS avg_marks
FROM students
GROUP BY course;
```

| course | avg_marks |
|---|---|
| BCA | 81.5000 |
| BTech | 92.0000 |

## What is a DBMS?

A **Database Management System (DBMS)** is the software that creates, stores, manages and controls access to a database. MySQL, PostgreSQL, Oracle, SQL Server and MongoDB are DBMSs.

```
User / Application  --->  DBMS (MySQL)  --->  Database files on disk
```

More on this in [DBMS vs file system](02-dbms-vs-file-system.md) and [DBMS vs RDBMS](03-dbms-vs-rdbms.md).

## Types of databases

### 1. Relational (SQL) databases

Data is stored in tables (rows and columns). Tables are linked with keys. Queried with SQL. Strong consistency (ACID).

Examples: MySQL, PostgreSQL, Oracle, SQL Server. Use for banking, orders, ERP — anything with clear structure and relationships.

### 2. NoSQL databases

"Not only SQL". Flexible schema, built for scale and specific access patterns.

| NoSQL type | How data looks | Examples | Good for |
|---|---|---|---|
| Document | JSON-like documents | MongoDB, CouchDB | Product catalogues, user profiles |
| Key-value | `key -> value` pairs | Redis, DynamoDB | Caching, sessions, shopping carts |
| Graph | Nodes and edges | Neo4j, Amazon Neptune | Social networks, recommendations, fraud detection |
| Columnar (wide-column) | Data stored column-family wise | Cassandra, HBase | Huge write-heavy data, analytics |

A document in MongoDB looks like:

```
{ "_id": 1, "name": "Rahul", "skills": ["SQL", "Java"], "address": { "city": "Pune" } }
```

### 3. Time-series databases

Optimised for data points with timestamps: sensor readings, stock prices, server metrics. Examples: InfluxDB, TimescaleDB, Prometheus.

### 4. In-memory databases

Keep data in RAM instead of disk for microsecond reads. Examples: Redis, Memcached, SAP HANA. Used as cache in front of MySQL.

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

> **Interview tip:** Real systems often use more than one: MySQL for orders, Redis for cache, Elasticsearch for search. This is called **polyglot persistence**.

## Common mistakes

- Saying "data and information are the same". Information is processed data.
- Calling MySQL "a database". MySQL is a DBMS; the database is the data it manages.
- Thinking NoSQL means "no SQL ever". It means "not only SQL"; many NoSQL stores have SQL-like query languages.
- Thinking NoSQL is always faster. It is faster only for the access pattern it was designed for.

## Interview questions

**Q1. What is the difference between data and information?**
Data is raw, unprocessed facts; information is data processed and put in context so it is meaningful and useful for decisions.

**Q2. What is a database?**
An organised collection of related data stored electronically so it can be efficiently accessed, managed and updated.

**Q3. What is a DBMS? Give examples.**
Software to create, manage and control access to databases, e.g. MySQL, PostgreSQL, Oracle, MongoDB.

**Q4. Name the types of NoSQL databases.**
Document, key-value, graph and wide-column (columnar).

**Q5. When would you choose a relational database over NoSQL?**
When data is structured, relationships matter and you need strong consistency and transactions (ACID), e.g. banking or orders.

## Quick recap

- Data = raw facts; information = processed data with context.
- A database is an organised, electronically stored collection of related data.
- A DBMS (like MySQL) is the software that manages a database.
- Relational databases store data in tables and use SQL.
- NoSQL types: document, key-value, graph, columnar.
- Time-series and in-memory databases solve special needs (metrics, speed).
