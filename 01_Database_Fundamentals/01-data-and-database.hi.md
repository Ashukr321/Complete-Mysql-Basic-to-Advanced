# Data और Database

Data कच्चे तथ्य हैं, information processed data है, और database data का व्यवस्थित संग्रह है जिसे software भरोसे से store, search और update कर सके।

## Data क्या है?

Data एक कच्चा तथ्य है जिसका कोई संदर्भ (context) नहीं होता। `85`, `Rahul`, `2024-07-15` data हैं। अकेले ये कुछ नहीं बताते।

स्कूल का attendance register सोचिए जिसे अभी किसी ने पढ़ा भी नहीं: बस नाम, ticks और crosses।

| Raw data |
|---|
| Rahul |
| 85 |
| Maths |
| 2024-07-15 |

## Information क्या है?

Information वह data है जिसे process, व्यवस्थित या संदर्भ दिया गया हो ताकि उसका अर्थ निकले।

> "Rahul ने 15 जुलाई 2024 को Maths में 85 अंक पाए" यह information है।

| Data | Information |
|---|---|
| कच्चे, अव्यवस्थित तथ्य | Processed, व्यवस्थित, अर्थपूर्ण |
| कोई context नहीं | Context होता है |
| Processing का input | Processing का output |
| उदाहरण: `85, 92, 78` | उदाहरण: "Class का average 85 है" |
| निर्णय के लिए सीधे उपयोगी नहीं | निर्णय लेने में उपयोग होती है |

> **Tip:** याद रखने का आसान तरीका: Data + Context/Processing = Information।

## Database क्या है?

Database संबंधित data का व्यवस्थित संग्रह है, जो electronically store होता है, ताकि उसे आसानी से access, manage और update किया जा सके।

वास्तविक उदाहरण: library। किताबें (data) ढेर में नहीं फेंकी जातीं; subject, author और shelf number से सजाई जाती हैं (organisation), और एक catalogue (index) होता है जिससे कोई भी किताब जल्दी मिल जाए।

Database वे चीज़ें देता है जो files के ढेर में नहीं होतीं:

- **Structure** — data एक तय format में store होता है (tables, documents...)।
- **Fast search** — indexes से लाखों rows में से एक row तुरंत मिलती है।
- **Safe sharing** — कई users एक साथ read और write कर सकते हैं।
- **Rules** — constraints गलत data रोकते हैं (जैसे negative salary)।
- **Recovery** — crash होने पर भी committed data नहीं खोता।

## Databases के वास्तविक उदाहरण

| Application | Database क्या store करता है |
|---|---|
| Flipkart / Amazon | Customers, products, orders, payments, reviews |
| Bank (SBI, HDFC) | Accounts, balances, transactions, loans |
| IRCTC | Trains, seats, bookings, PNR status |
| Instagram | Users, posts, likes, comments, followers |
| College ERP | Students, courses, marks, attendance, fees |
| Hospital | Patients, doctors, appointments, prescriptions |

Database table का एक छोटा उदाहरण:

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

उस data को information में बदलना:

```sql
SELECT course, AVG(marks) AS avg_marks
FROM students
GROUP BY course;
```

| course | avg_marks |
|---|---|
| BCA | 81.5000 |
| BTech | 92.0000 |

## DBMS क्या है?

**Database Management System (DBMS)** वह software है जो database को create, store, manage और उसका access control करता है। MySQL, PostgreSQL, Oracle, SQL Server और MongoDB सभी DBMS हैं।

```
User / Application  --->  DBMS (MySQL)  --->  Database files on disk
```

इसके बारे में और [DBMS vs file system](02-dbms-vs-file-system.md) और [DBMS vs RDBMS](03-dbms-vs-rdbms.md) में।

## Databases के प्रकार

### 1. Relational (SQL) databases

Data tables (rows और columns) में store होता है। Tables keys से जुड़ी होती हैं। SQL से query करते हैं। मज़बूत consistency (ACID)।

उदाहरण: MySQL, PostgreSQL, Oracle, SQL Server। Banking, orders, ERP के लिए — जहाँ structure और relationships स्पष्ट हों।

### 2. NoSQL databases

"Not only SQL"। लचीला schema, scale और विशेष access patterns के लिए बने हैं।

| NoSQL प्रकार | Data कैसा दिखता है | उदाहरण | किसके लिए अच्छा |
|---|---|---|---|
| Document | JSON जैसे documents | MongoDB, CouchDB | Product catalogue, user profiles |
| Key-value | `key -> value` जोड़े | Redis, DynamoDB | Caching, sessions, shopping cart |
| Graph | Nodes और edges | Neo4j, Amazon Neptune | Social network, recommendations, fraud detection |
| Columnar (wide-column) | Column-family के अनुसार data | Cassandra, HBase | बहुत ज़्यादा writes, analytics |

MongoDB में एक document ऐसा दिखता है:

```
{ "_id": 1, "name": "Rahul", "skills": ["SQL", "Java"], "address": { "city": "Pune" } }
```

### 3. Time-series databases

Timestamp वाले data points के लिए optimised: sensor readings, stock prices, server metrics। उदाहरण: InfluxDB, TimescaleDB, Prometheus।

### 4. In-memory databases

Data को disk की जगह RAM में रखते हैं, microsecond में पढ़ने के लिए। उदाहरण: Redis, Memcached, SAP HANA। MySQL के आगे cache की तरह उपयोग होते हैं।

### सारांश table

| प्रकार | Structure | Schema | उदाहरण | सामान्य उपयोग |
|---|---|---|---|---|
| Relational | Tables | Fixed | MySQL | Banking, e-commerce orders |
| Document | JSON documents | Flexible | MongoDB | Catalogues, CMS |
| Key-value | Key/value | None | Redis | Cache, sessions |
| Graph | Nodes/edges | Flexible | Neo4j | Friends-of-friends |
| Columnar | Column families | Flexible | Cassandra | IoT, logs at scale |
| Time-series | Timestamped points | Semi-fixed | InfluxDB | Monitoring, stock ticks |
| In-memory | RAM structures | Varies | Redis | Leaderboards, caching |

> **Interview tip:** वास्तविक systems अक्सर एक से ज़्यादा database उपयोग करते हैं: orders के लिए MySQL, cache के लिए Redis, search के लिए Elasticsearch। इसे **polyglot persistence** कहते हैं।

## आम गलतियाँ

- "Data और information एक ही हैं" कहना। Information processed data है।
- MySQL को "database" कहना। MySQL एक DBMS है; database वह data है जिसे वह manage करता है।
- सोचना कि NoSQL का मतलब "कभी SQL नहीं"। मतलब है "not only SQL"; कई NoSQL stores की SQL जैसी query language होती है।
- सोचना कि NoSQL हमेशा तेज़ है। वह सिर्फ़ उसी access pattern के लिए तेज़ है जिसके लिए बना है।

## Interview प्रश्न

**Q1. Data और information में क्या अंतर है?**
Data कच्चे, unprocessed तथ्य हैं; information वह data है जिसे process करके context दिया गया हो ताकि वह अर्थपूर्ण और निर्णयों के लिए उपयोगी हो।

**Q2. Database क्या है?**
संबंधित data का व्यवस्थित संग्रह जो electronically store होता है ताकि कुशलता से access, manage और update हो सके।

**Q3. DBMS क्या है? उदाहरण दें।**
Database create, manage और access control करने वाला software, जैसे MySQL, PostgreSQL, Oracle, MongoDB।

**Q4. NoSQL databases के प्रकार बताइए।**
Document, key-value, graph और wide-column (columnar)।

**Q5. NoSQL की जगह relational database कब चुनेंगे?**
जब data structured हो, relationships महत्वपूर्ण हों और मज़बूत consistency व transactions (ACID) चाहिए, जैसे banking या orders।

## Quick recap

- Data = कच्चे तथ्य; information = context के साथ processed data।
- Database संबंधित data का व्यवस्थित, electronically stored संग्रह है।
- DBMS (जैसे MySQL) वह software है जो database manage करता है।
- Relational databases data को tables में रखते हैं और SQL उपयोग करते हैं।
- NoSQL प्रकार: document, key-value, graph, columnar।
- Time-series और in-memory databases विशेष ज़रूरतें (metrics, speed) पूरी करते हैं।
