# Partitioning और Sharding समझें

Partitioning एक बड़ी table को एक ही server के अंदर छोटे हिस्सों में बाँटता है; sharding data को कई servers पर फैलाता है। दोनों को MySQL syntax के साथ सीखें।

## क्या है और क्यों ज़रूरी है

सोचिए एक school register है जिसमें 20 साल की attendance एक ही विशाल किताब में है। "March 2024" ढूँढने के लिए हज़ारों पन्ने पलटने पड़ेंगे। दो उपाय:

- **Partitioning**: किताब को हर साल के एक volume में काट दो, लेकिन सब एक ही shelf पर रखो। सिर्फ़ वही volume खोलो जो चाहिए।
- **Sharding**: school इतना बड़ा हो गया कि एक shelf (एक server) में सारी किताबें नहीं आतीं, तो volumes अलग-अलग कमरों (अलग servers) में भेज दो।

| | Partitioning | Sharding |
|---|---|---|
| Data कहाँ रहता है | एक database server | कई database servers |
| Query को route कौन करता है | ख़ुद MySQL (partition pruning) | Application / proxy / middleware |
| मुख्य लक्ष्य | बड़ी tables पर तेज़ queries और आसान maintenance | एक machine से ज़्यादा writes और storage scale करना |

## Horizontal बनाम vertical partitioning

एक `orders` table से शुरू करते हैं:

| order_id | customer_id | order_date | amount | invoice_pdf (big BLOB) |
|---|---|---|---|---|
| 1 | 101 | 2023-04-10 | 500 | ... |
| 2 | 102 | 2024-07-22 | 1200 | ... |
| 3 | 101 | 2025-01-05 | 300 | ... |

- **Horizontal partitioning** **rows** को बाँटता है: 2023 के orders एक हिस्से में, 2024 के दूसरे में। हर हिस्से में सारे columns होते हैं।
- **Vertical partitioning** **columns** को बाँटता है: ज़्यादा पढ़े जाने वाले columns (`order_id, customer_id, order_date, amount`) एक table में रखो और कभी-कभी पढ़ा जाने वाला `invoice_pdf` को `order_invoices(order_id, invoice_pdf)` में ले जाओ।

| | Horizontal | Vertical |
|---|---|---|
| क्या बाँटता है | Rows | Columns |
| हर हिस्से में | वही columns, कम rows | वही rows, कम columns |
| MySQL support | Native `PARTITION BY` | Manual: अलग tables जो key से join होती हैं |
| सामान्य उपयोग | Time-series data, logs, orders | Wide tables जिनमें बड़े/कम उपयोग वाले columns हैं |

> **Note:** Sharding असल में servers के पार किया गया horizontal partitioning ही है।

## MySQL में partitioning

MySQL (InnoDB) चार मुख्य प्रकार support करता है। याद रखने वाला नियम: **partition column हर unique key का हिस्सा होना चाहिए, primary key का भी।**

### RANGE partitioning

Rows value range के आधार पर partition में जाती हैं। Dates के लिए बढ़िया।

```sql
CREATE TABLE orders (
    order_id    INT NOT NULL,
    customer_id INT NOT NULL,
    order_date  DATE NOT NULL,
    amount      DECIMAL(10,2),
    PRIMARY KEY (order_id, order_date)   -- partition column का PK में होना ज़रूरी है
)
PARTITION BY RANGE (YEAR(order_date)) (
    PARTITION p2023 VALUES LESS THAN (2024),
    PARTITION p2024 VALUES LESS THAN (2025),
    PARTITION p2025 VALUES LESS THAN (2026),
    PARTITION pmax  VALUES LESS THAN MAXVALUE
);

INSERT INTO orders VALUES
 (1, 101, '2023-04-10', 500), (2, 102, '2024-07-22', 1200),
 (3, 101, '2025-01-05', 300), (4, 103, '2025-03-18', 800);

-- हर partition में कितनी rows गईं?
SELECT PARTITION_NAME, TABLE_ROWS
FROM INFORMATION_SCHEMA.PARTITIONS
WHERE TABLE_NAME = 'orders';
```

| PARTITION_NAME | TABLE_ROWS |
|---|---|
| p2023 | 1 |
| p2024 | 1 |
| p2025 | 2 |
| pmax | 0 |

> **Note:** InnoDB के लिए `TABLE_ROWS` एक अनुमान है; अगर 0 दिखे तो `ANALYZE TABLE orders` चलाएँ।

**Partition pruning**: MySQL उन partitions को छोड़ देता है जो match हो ही नहीं सकते।

```sql
EXPLAIN SELECT * FROM orders WHERE order_date >= '2025-01-01';
```

| id | select_type | table | partitions | type | rows |
|---|---|---|---|---|---|
| 1 | SIMPLE | orders | p2025,pmax | ALL | 2 |

सिर्फ़ `p2025` और `pmax` scan होते हैं, पूरी table नहीं।

पुराना data हटाना धीमे `DELETE` की जगह तुरंत हो जाता है:

```sql
ALTER TABLE orders DROP PARTITION p2023;   -- 2023 की सारी rows एक साथ हटा देता है
```

### LIST partitioning

Rows अलग-अलग values की list के आधार पर partition में जाती हैं, जैसे region codes।

```sql
CREATE TABLE customers (
    customer_id INT NOT NULL,
    name        VARCHAR(50),
    region_id   INT NOT NULL,
    PRIMARY KEY (customer_id, region_id)
)
PARTITION BY LIST (region_id) (
    PARTITION p_north VALUES IN (1, 2, 3),
    PARTITION p_south VALUES IN (4, 5),
    PARTITION p_west  VALUES IN (6, 7)
);
```

> **Tip:** `region_id = 9` insert करने पर error आएगा "Table has no partition for value 9"। हर value पहले से plan करें, या `RANGE` इस्तेमाल करें।

### HASH partitioning

MySQL `MOD(expression, N)` निकालकर rows को बराबर फैलाता है। जब कोई प्राकृतिक range न हो तब अच्छा है।

```sql
CREATE TABLE sessions (
    session_id INT NOT NULL PRIMARY KEY,
    user_id    INT,
    created_at DATETIME
)
PARTITION BY HASH (session_id)
PARTITIONS 4;
```

`session_id = 10` partition `10 MOD 4 = 2` में जाएगा।

### KEY partitioning

HASH जैसा ही, लेकिन MySQL अपना internal hash function इस्तेमाल करता है और column non-integer (जैसे `VARCHAR`) भी हो सकता है। Column list न दें तो primary key इस्तेमाल होती है।

```sql
CREATE TABLE users (
    email VARCHAR(100) NOT NULL PRIMARY KEY,
    name  VARCHAR(50)
)
PARTITION BY KEY (email)
PARTITIONS 4;
```

| प्रकार | Partition कैसे तय होता है | किसके लिए सबसे अच्छा |
|---|---|---|
| RANGE | Value ranges (`LESS THAN`) | Dates, समय के साथ बढ़ते IDs |
| LIST | सटीक value lists (`IN`) | Regions, categories, status codes |
| HASH | `MOD(int expression, N)` | Integer column पर बराबर फैलाव |
| KEY | MySQL internal hash, कोई भी column type | String/PK पर बराबर फैलाव |

## Sharding

जब एक server writes या data size नहीं संभाल पाता (सोचिए पूरे भारत के Flipkart orders), तब rows को कई स्वतंत्र MySQL servers में बाँट देते हैं।

- **Shard**: एक server (या cluster) जो rows का एक subset रखता है। हर shard का schema एक जैसा होता है।
- **Shard key**: वह column जिससे तय होता है कि row किस shard में जाएगी, जैसे `customer_id`।

```
            Application / shard router
           /           |             \
   Shard 1          Shard 2         Shard 3
customer 1-1M   customer 1M-2M   customer 2M-3M
```

MySQL अपने-आप shard नहीं करता; routing application, proxy (ProxySQL) या Vitess जैसा system करता है।

### Sharding strategies

| Strategy | कैसे काम करती है | फ़ायदे | नुकसान |
|---|---|---|---|
| Range-based | `customer_id` 1–1M shard 1 में, 1M–2M shard 2 में | सरल, range queries आसान | Hotspots: सारे नए users आख़िरी shard पर |
| Hash-based | `shard = hash(customer_id) MOD N` | बराबर बँटवारा | Range queries सारे shards पर जाती हैं; N बदला तो ज़्यादातर data move |
| Directory-based | एक lookup table key को shard से map करती है | लचीला, कोई भी key कभी भी move करो | Lookup table अतिरिक्त hop और single point of failure |

## Consistent hashing

`hash(key) MOD N` की समस्या: 3 से 4 shards करने पर लगभग 75% keys का परिणाम बदल जाता है, यानी लगभग सारा data move करना पड़ता है।

**Consistent hashing** servers और keys दोनों को hash values के एक गोल ring (मान लीजिए 0–359, degrees जैसा) पर रखता है। Key को उस **पहले server पर रखा जाता है जो key की position से clockwise चलने पर मिलता है**।

```
                 0
             S1 (at 90)
   270                     90
   S3 (at 270)
                180
             S2 (at 180)

Key hashes:  K1 = 40  -> clockwise -> S1 (90)
             K2 = 120 -> clockwise -> S2 (180)
             K3 = 200 -> clockwise -> S3 (270)
             K4 = 300 -> clockwise -> wraps past 0 -> S1 (90)
```

| Key | Hash position | Server |
|---|---|---|
| K1 | 40 | S1 |
| K2 | 120 | S2 |
| K3 | 200 | S3 |
| K4 | 300 | S1 |

**S4 को position 225 पर जोड़ें**: सिर्फ़ 180 और 225 के बीच वाली keys S3 से S4 पर जाएँगी। K3 (200) move होती है; K1, K2, K4 वहीं रहती हैं। लगभग सारी keys की जगह लगभग `1/N` keys ही move होती हैं।

**S2 हटाएँ**: सिर्फ़ S2 की keys (K2) clockwise अगले server (S4 या S3) पर चली जाती हैं।

> **Tip:** असली systems हर server को ring पर कई जगह रखते हैं (**virtual nodes**) ताकि load बराबर रहे। Cassandra, DynamoDB और कई caches यही इस्तेमाल करते हैं।

## Sharding की समस्याएँ

| समस्या | क्यों दिक्कत है | आम समाधान |
|---|---|---|
| Cross-shard joins | एक JOIN का data अलग servers पर है | ऐसी shard key चुनें कि जुड़ा data साथ रहे (orders भी `customer_id` से shard करें); denormalize करें |
| Cross-shard transactions | Servers के पार एक single ACID transaction नहीं | बचें; sagas या 2-phase commit |
| Rebalancing | नए shards जोड़ने पर चालू system में data move करना | Consistent hashing, directory-based mapping |
| Hotspots | एक shard पर ज़्यादा traffic (celebrity user, नवीनतम range) | बेहतर shard key, range की जगह hash |
| Global unique IDs | हर shard का `AUTO_INCREMENT` टकराता है | UUIDs, Snowflake IDs, हर shard के लिए ID ranges |
| Operational cost | Backups, schema changes x N servers | Vitess जैसे tools |

## Partitioning बनाम sharding

| बिंदु | Partitioning | Sharding |
|---|---|---|
| दायरा | Single server | Multiple servers |
| MySQL में built-in | हाँ (`PARTITION BY`) | नहीं (app/proxy/Vitess) |
| एक machine से आगे writes scale | नहीं | हाँ |
| Joins और transactions | सामान्य रूप से काम करते हैं | Shards के पार कठिन |
| जटिलता | कम | ज़्यादा |
| कब इस्तेमाल करें | बड़ी table, time-based data, आसान purging | जब एक server load या size न संभाल पाए |

## Common mistakes

- भूल जाना कि partition column primary key और हर unique key में होना चाहिए।
- यह सोचना कि partitioning हर query तेज़ कर देगा; जिन queries में partition column नहीं होता वे सारे partitions scan करती हैं।
- Partitioned InnoDB tables पर foreign keys इस्तेमाल करना (supported नहीं है)।
- बहुत जल्दी sharding करना; पहले indexes, caching और [read replicas](02-replication.md) आज़माएँ।
- कम cardinality या असमान shard key चुनना (जैसे `country`), जिससे hotspots बनते हैं।
- `MOD N` hashing इस्तेमाल करना और फिर हैरान होना कि shard जोड़ने पर सब reshuffle हो गया।

## Interview questions

**Partitioning और sharding में क्या अंतर है?**
Partitioning table को एक ही server पर हिस्सों में बाँटता है; sharding data को कई servers पर बाँटता है, हर server rows का एक subset रखता है।

**Shard key क्या है और कैसे चुनें?**
वह column जो तय करता है कि row किस shard में जाएगी। High-cardinality, बराबर बँटा हुआ column चुनें जिस पर ज़्यादातर queries filter करती हैं, ताकि जुड़ा data एक ही shard पर रहे।

**Consistent hashing समझाइए।**
Servers और keys एक ring पर hash होते हैं; हर key clockwise अगले server की होती है। Server जोड़ने/हटाने पर सिर्फ़ लगभग 1/N keys move होती हैं।

**MySQL कौन-से partition types support करता है?**
RANGE, LIST, HASH और KEY (साथ में LINEAR variants और subpartitioning)।

**Partition pruning क्या है?**
MySQL उन partitions को छोड़ देता है जिनमें matching rows हो ही नहीं सकतीं, यह `EXPLAIN` के `partitions` column में दिखता है।

**Sharding कौन-सी समस्याएँ लाता है?**
Cross-shard joins और transactions, rebalancing, hotspots, global ID generation और ज़्यादा operational cost।

## Quick recap

- Partitioning = एक server पर एक table को बाँटना; sharding = data को servers के पार बाँटना।
- Horizontal rows बाँटता है, vertical columns।
- MySQL types: RANGE, LIST, HASH, KEY; partition column हर unique key में होना चाहिए।
- Pruning से MySQL सिर्फ़ ज़रूरी partitions scan करता है; `DROP PARTITION` तेज़ी से purge करता है।
- Sharding strategies: range, hash, directory।
- Consistent hashing में servers बदलने पर सिर्फ़ ~1/N keys move होती हैं।
- Sharding की मुश्किलें: cross-shard joins, rebalancing, hotspots।
- संबंधित: [Database scaling](01-database-scaling.md), [Indexes](../08_Database_Objects/02-indexes.md), [CAP theorem](04-cap-theorem.md)।
