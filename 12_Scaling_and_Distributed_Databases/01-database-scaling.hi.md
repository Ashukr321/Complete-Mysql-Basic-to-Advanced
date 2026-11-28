# Database Scaling: Vertical बनाम Horizontal

Database scaling का मतलब है database को इतना बड़ा और मज़बूत बनाना कि वह ज़्यादा data, users और queries बिना धीमा या बंद हुए संभाल सके।

## Scaling क्या है और क्यों ज़रूरी है?

एक छोटी किराना दुकान सोचिए जिसमें एक ही दुकानदार है। आम दिन में वह सबको संभाल लेता है। दिवाली पर लाइन दुकान के बाहर तक चली जाती है। उसके पास दो रास्ते हैं:

- **ज़्यादा ताक़तवर बनो**: एक तेज़, अनुभवी दुकानदार रख लो (वही काउंटर, ज़्यादा ताक़त)। यह है **vertical scaling**।
- **ज़्यादा लोग लाओ**: और काउंटर खोलो, और दुकानदार रखो। यह है **horizontal scaling**।

Database भी ऐसे ही काम करता है। Startup एक MySQL server से शुरू होता है। Users बढ़ने पर ये लक्षण दिखते हैं:

| लक्षण | आम तौर पर इसका मतलब |
|---|---|
| Peak hours में queries धीमी | CPU या disk I/O भर गया |
| "Too many connections" error | Connection limit (`max_connections`) पूरी हो गई |
| Disk लगभग भर गई | Data server से बड़ा हो गया |
| एक ही server बंद = पूरी app बंद | कोई redundancy नहीं |

> **Note:** Hardware बढ़ाने से पहले धीमी queries और missing indexes ठीक करें। देखें [Query optimization](../11_Performance_and_Security/01-query-optimization.md) और [Indexes](../08_Database_Objects/02-indexes.md)। ख़राब query को scale करने से बस बिल बढ़ता है।

## Vertical scaling (scale up)

Vertical scaling का मतलब है **उसी server** को ज़्यादा resources देना: ज़्यादा CPU cores, ज़्यादा RAM, तेज़ SSD/NVMe disk।

MySQL के लिए अक्सर RAM सबसे बड़ा फ़ायदा देती है, क्योंकि InnoDB data और indexes को buffer pool में cache करता है।

```sql
-- InnoDB buffer pool अभी कितना बड़ा है? (GB में)
SELECT @@innodb_buffer_pool_size / 1024 / 1024 / 1024 AS buffer_pool_gb;
```

| buffer_pool_gb |
|---|
| 0.125000000000 |

Machine को 32 GB RAM पर upgrade करने के बाद इसे बढ़ा सकते हैं (MySQL 8 में online resize होता है):

```sql
-- Buffer pool को 24 GB करें (dedicated DB server पर RAM का लगभग 70-75%)
SET GLOBAL innodb_buffer_pool_size = 24 * 1024 * 1024 * 1024;
```

**फ़ायदे:** code बदलना नहीं पड़ता, data बाँटने की समस्या नहीं, सरल।
**नुक़सान:** hardware की एक सीमा है, बड़ी machines महँगी हैं, और फिर भी single point of failure है; upgrade में अक्सर downtime लगता है।

## Horizontal scaling (scale out)

Horizontal scaling का मतलब है **और servers जोड़ना** और काम उनमें बाँट देना। इसके दो मुख्य तरीक़े हैं:

1. **Reads बाँटो**: एक ही data की copies कई servers पर (read replicas, देखें [Replication](02-replication.md))।
2. **Data ही बाँट दो**: rows को अलग-अलग servers पर बाँटो (sharding, देखें [Partitioning and sharding](03-partitioning-and-sharding.md))।

**फ़ायदे:** लगभग असीमित growth, बेहतर fault tolerance, सस्ता सामान्य hardware।
**नुक़सान:** ज़्यादा जटिल: data consistency, replication lag, cross-server joins, ज़्यादा ops काम। देखें [CAP theorem](04-cap-theorem.md)।

## Vertical बनाम horizontal scaling

| बिंदु | Vertical (scale up) | Horizontal (scale out) |
|---|---|---|
| कैसे | बड़ी machine | ज़्यादा machines |
| सीमा | Hardware की अधिकतम क्षमता | व्यवहार में कोई नहीं |
| लागत | ऊपर जाकर बहुत महँगा | लगभग सीधी रेखा में बढ़ता है |
| Scale करने में downtime | अक्सर हाँ (restart/migrate) | आम तौर पर नहीं (nodes जोड़ें) |
| Single point of failure | हाँ | नहीं (अगर design सही है) |
| App code में बदलाव | नहीं | अक्सर (reads/writes routing, shard key) |
| Data consistency | आसान (एक copy) | कठिन (कई copies) |
| उदाहरण | 8 GB RAM -> 64 GB RAM server | 1 primary + 3 read replicas, या 4 shards |

> **Interview tip:** कहें "पहले vertical scale करो क्योंकि सरल है, फिर hardware या availability की सीमा आने पर horizontal।" इससे practical समझ दिखती है।

## Read replicas

ज़्यादातर apps **read-heavy** होती हैं (Flipkart सोचिए: लाखों लोग product देखते हैं, order बहुत कम लोग करते हैं)। Read replica, primary की एक copy है जो सारे बदलाव प्राप्त करती है और `SELECT` queries संभालती है।

```
            writes (INSERT/UPDATE/DELETE)
   App  ───────────────────────────────►  Primary
    │                                        │ binlog
    │  reads (SELECT)                        ▼
    └──────────────────►  Replica 1   Replica 2   Replica 3
```

Replica को आम तौर पर read-only रखा जाता है ताकि गलती से कोई उसमें write न करे:

```sql
-- Replica पर चलाएँ
SET GLOBAL super_read_only = ON;
SELECT @@read_only, @@super_read_only;
```

| @@read_only | @@super_read_only |
|---|---|
| 1 | 1 |

> **Note:** Replicas primary से थोड़ा पीछे हो सकती हैं (replication lag)। जिस user ने अभी profile update की, उसे replica से पुराना data दिख सकता है। आम हल "read-your-own-writes" है: कुछ seconds तक उस user के reads primary पर भेजें।

## Caching layer

सबसे तेज़ query वह है जो MySQL तक जाए ही नहीं। **Redis** या **Memcached** जैसा cache database के आगे बैठता है और बार-बार माँगे जाने वाले results memory में रखता है।

आम pattern है **cache-aside**:

1. App, Redis में `product:101` ढूँढती है।
2. Hit: वही लौटा दो (microseconds)।
3. Miss: SQL चलाओ, result को Redis में TTL के साथ रखो (जैसे 5 मिनट), लौटा दो।
4. Update पर: MySQL में लिखो, फिर cache key delete करो।

```sql
-- वह query जिसे cache बचा रहा है (केवल cache miss पर चलती है)
SELECT product_id, name, price FROM products WHERE product_id = 101;
```

| product_id | name | price |
|---|---|---|
| 101 | Wireless Mouse | 799.00 |

अच्छे उम्मीदवार: product pages, user profiles, config, leaderboards। ख़राब उम्मीदवार: bank balance या जो भी इसी पल बिल्कुल सही होना चाहिए।

> **Note:** MySQL 8 ने पुराना built-in query cache हटा दिया है, इसलिए caching application layer (Redis) या ProxySQL में होती है।

## Connection pooling

MySQL connection खोलने में समय लगता है (TCP handshake, authentication, हर thread की memory)। अगर हर web request अपना connection खोले और बंद करे, तो server की मेहनत बर्बाद होती है और `max_connections` भर सकता है।

**Connection pool** कुछ तय open connections रखता है और requests को उधार देता है। उदाहरण: HikariCP (Java), mysql2 pool (Node.js), SQLAlchemy pool (Python), या ProxySQL जैसा proxy।

```sql
-- हम connection limit के कितने पास हैं?
SHOW VARIABLES LIKE 'max_connections';
SHOW STATUS LIKE 'Threads_connected';
```

| Variable_name | Value |
|---|---|
| max_connections | 151 |

| Variable_name | Value |
|---|---|
| Threads_connected | 37 |

> **Tip:** बड़ा pool हमेशा तेज़ नहीं होता। हर app instance के लिए 10-30 connections का pool अक्सर 500 से बेहतर चलता है, क्योंकि DB कम context switching करता है।

## कब क्या scale करें

| समस्या | पहले यह आज़माएँ |
|---|---|
| कुछ queries धीमी | EXPLAIN, indexes जोड़ें, query दोबारा लिखें |
| एक ही data बार-बार पढ़ा जा रहा | Cache (Redis) लगाएँ |
| बहुत ज़्यादा connections | Connection pooling / proxy |
| सभी queries पर CPU या RAM भरी | Vertical scaling (बड़ा server, बड़ा buffer pool) |
| एक server reads नहीं संभाल पा रहा | Read replicas |
| High availability चाहिए | Replicas + automatic failover (InnoDB Cluster) |
| Writes या data size एक server से बड़ा | Partitioning, फिर sharding |

आम growth का रास्ता: **एक server -> queries tune -> बड़ा server -> cache + pool -> read replicas -> sharding**।

## Common mistakes

- Missing indexes और ख़राब queries ठीक किए बिना hardware scale करना।
- Replication lag संभाले बिना reads को replicas पर भेजना (users को पुराना data दिखता है)।
- बिना invalidation योजना के data cache करना, जिससे users को पुराने दाम दिखते हैं।
- Pool की जगह `max_connections` बहुत ऊँचा रख देना।
- बहुत जल्दी sharding पर कूद जाना; इससे भारी जटिलता आती है जो ज़्यादातर apps को कभी नहीं चाहिए।
- यह सोचना कि replicas write load में मदद करती हैं; हर replica फिर भी हर write लागू करती है।

## Interview questions

**Q1. Vertical और horizontal scaling में क्या अंतर है?**
Vertical एक server में ज़्यादा CPU/RAM/disk जोड़ता है; horizontal और servers जोड़ता है और load या data उनमें बाँटता है।

**Q2. पहले कौन-सा चुनेंगे और क्यों?**
Vertical, क्योंकि code बदलना नहीं पड़ता और एक consistent copy रहती है। Hardware लागत या availability की सीमा आने पर horizontal पर जाएँ।

**Q3. क्या read replicas write-heavy workload में मदद करती हैं?**
नहीं। हर write फिर भी primary पर जाता है और हर replica पर दोहराया जाता है। Write scaling के लिए sharding चाहिए।

**Q4. Connection pooling क्यों इस्तेमाल करते हैं?**
Connection बनाना महँगा है; pool तय संख्या के open connections दोबारा इस्तेमाल करता है, latency घटाता है और `max_connections` को बचाता है।

**Q5. Cache-aside क्या है?**
App पहले cache से पढ़ती है; miss पर database से पढ़कर cache भरती है; write पर DB update करके cache key हटा देती है।

## Quick recap

- Scaling = ज़्यादा data, users और queries संभालना।
- Vertical = बड़ी machine; सरल पर सीमित और single point of failure।
- Horizontal = ज़्यादा machines; scalable और fault tolerant पर जटिल।
- Read replicas reads को scale करती हैं, writes को नहीं; replication lag का ध्यान रखें।
- Cache (Redis) बार-बार के reads हटाता है; connection pool connections दोबारा इस्तेमाल करता है।
- Hardware ख़रीदने से पहले हमेशा queries और indexes optimize करें।
- Sharding आख़िरी कदम है, जब writes या data एक server में न समाए।
