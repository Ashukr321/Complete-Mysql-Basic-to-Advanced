# Scaling और Distributed Databases

जानिए MySQL एक server से आगे कैसे बढ़ता है: scale up और out, replication, partitioning, sharding और CAP theorem।

## आप क्या सीखेंगे

College project के लिए एक MySQL server काफ़ी है, पर Flipkart, Swiggy या Paytm जैसी apps लाखों users को सेवा देती हैं। यह section समझाता है कि databases उस growth को कैसे संभालते हैं, और data को कई machines पर फैलाने के साथ कौन-से trade-offs आते हैं। ये topics backend और system design interviews में अक्सर पूछे जाते हैं।

## इस section के topics

| # | Topic | क्या शामिल है |
|---|---|---|
| 1 | [Database scaling](01-database-scaling.md) | Vertical बनाम horizontal scaling, read replicas, caching, connection pooling, कब क्या scale करें |
| 2 | [Replication](02-replication.md) | Source–replica architecture, binlog/relay log, async बनाम semi-sync बनाम sync, lag, InnoDB Cluster |
| 3 | [Partitioning and sharding](03-partitioning-and-sharding.md) | MySQL RANGE/LIST/HASH/KEY partitions, sharding strategies, consistent hashing |
| 4 | [CAP theorem](04-cap-theorem.md) | Consistency, availability, partition tolerance, CP बनाम AP, PACELC, BASE बनाम ACID |

## शुरू करने से पहले

[Indexes](../08_Database_Objects/02-indexes.md), [ACID properties](../10_Transactions_and_Concurrency/01-acid-properties.md) और [Query optimization](../11_Performance_and_Security/01-query-optimization.md) अच्छी तरह आने चाहिए। हमेशा पहले optimize करें, फिर scale करें।
