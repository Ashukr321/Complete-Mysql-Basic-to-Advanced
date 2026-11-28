# CAP Theorem समझें

CAP theorem कहता है कि जब network टूट जाए, तब distributed database एक साथ consistency और availability दोनों की guarantee नहीं दे सकता।

## क्या है और क्यों ज़रूरी है

सोचिए एक bank की दो branches हैं, Delhi और Mumbai, जो एक ही account ledger को phone से sync रखती हैं। एक दिन phone line बंद हो जाती है। एक customer Mumbai branch में आकर पैसे निकालना चाहता है। Mumbai clerk के पास दो विकल्प हैं:

1. Line वापस आने तक **मना कर दो**, ताकि balance ग़लत न हो (**consistency** चुनी)।
2. आख़िरी ज्ञात balance से customer को **सेवा दे दो**, जोखिम यह है कि Delhi ने वही पैसे पहले ही दे दिए हों (**availability** चुनी)।

जब तक line बंद है, तीसरा विकल्प नहीं है। यही CAP theorem है, जिसे Eric Brewer ने 2000 में दिया और 2002 में सिद्ध हुआ।

यह तभी मायने रखता है जब आपके पास एक से ज़्यादा database nodes हों: [replication](02-replication.md), [sharding](03-partitioning-and-sharding.md), multi-region setups।

## तीन अक्षर

| अक्षर | अर्थ | Bank उदाहरण |
|---|---|---|
| **C** Consistency | हर read को नवीनतम write मिलता है (या error)। सारे nodes एक ही समय पर एक जैसा data दिखाते हैं। | दोनों branches हमेशा एक जैसा balance दिखाती हैं। |
| **A** Availability | चालू node पर हर request को non-error response मिलता है, चाहे data नवीनतम न हो। | हर branch हमेशा customers को सेवा देती है। |
| **P** Partition tolerance | Nodes के बीच network messages खो जाने या देर होने पर भी system चलता रहता है। | Phone line बंद होने पर भी branches काम करती रहती हैं। |

> **Note:** CAP में "Consistency" का अर्थ *linearizability* है (सारे nodes नवीनतम value पर सहमत हों)। यह [ACID](../10_Transactions_and_Concurrency/01-acid-properties.md) वाले "C" जैसा नहीं है, जिसका अर्थ है कि constraints कभी न टूटें।

## Partition tolerance का असली अर्थ

**Network partition** तब होता है जब nodes चालू हैं लेकिन एक-दूसरे से बात नहीं कर पाते: cable कट गई, switch ख़राब हो गया, cloud zone की connectivity चली गई।

```
   Node A  (Delhi)    X  network broken  X    Node B  (Mumbai)
   balance = 5000                              balance = 5000
   client writes: withdraw 3000                client reads: ?
```

Distributed system में partitions **होंगी ही**; आप इनसे बच नहीं सकते। इसलिए **P वैकल्पिक नहीं है**। असली चुनाव यह है:

> Partition के दौरान आप **C** छोड़ेंगे या **A**?

इसीलिए "CA" systems असल में सिर्फ़ single node पर होते हैं (जैसे एक MySQL server), जहाँ nodes के बीच कोई network ही नहीं जो टूटे।

## CP बनाम AP

| | CP (consistency + partition tolerance) | AP (availability + partition tolerance) |
|---|---|---|
| Partition के दौरान | कुछ nodes requests मना करते हैं या error देते हैं | सारे nodes जवाब देते हैं, शायद पुराने data के साथ |
| Guarantee | कोई पुराना या टकराता read नहीं | System हमेशा जवाब देता है |
| Partition ठीक होने के बाद | कुछ ठीक नहीं करना | टकराते writes को मिलाना पड़ता है |
| किसके लिए अच्छा | Banking, payments, inventory count, bookings | Social feeds, likes, product catalog, shopping cart, DNS |
| उदाहरण | MongoDB (default, सिर्फ़ primary पर writes), HBase, etcd, ZooKeeper, MySQL InnoDB Cluster | Cassandra, DynamoDB, CouchDB, Riak |

> **Interview tip:** हमेशा कहें "CAP चुनाव सिर्फ़ **partition के दौरान** मजबूर करता है"। जब network ठीक हो, अच्छा system C और A दोनों देता है।

## MySQL कहाँ आता है

- **Single MySQL server**: nodes के बीच partition नहीं, इसलिए consistent और available ("CA") है, लेकिन single point of failure है।
- **Asynchronous replicas वाला MySQL**: writes source पर जाते हैं; replicas पीछे रह सकते हैं। Replica से read करने पर पुराना data मिल सकता है, जो **reads के लिए AP** की ओर झुकता है।
- **MySQL InnoDB Cluster / Group Replication (single-primary)**: write तभी commit होता है जब बहुमत members सहमत हों। Partition का अल्पमत हिस्सा writes लेना बंद कर देता है, इसलिए यह **CP** है।

Async replica पर पुराना read, कदम दर कदम:

```sql
-- Source (primary) पर
UPDATE accounts SET balance = 2000 WHERE acc_id = 1;
COMMIT;

-- पीछे चल रहे replica पर, कुछ milliseconds बाद
SELECT acc_id, balance FROM accounts WHERE acc_id = 1;
```

| acc_id | balance |
|---|---|
| 1 | 5000 |

Replica अभी भी पुराना balance दिखा रहा है: वह *available* रहा लेकिन *consistent* नहीं। Replica पर lag जाँचें:

```sql
SHOW REPLICA STATUS\G
```

| Field | Value |
|---|---|
| Replica_IO_Running | Yes |
| Replica_SQL_Running | Yes |
| Seconds_Behind_Source | 3 |

> **Tip:** "Read your own writes" के लिए, जो reads ताज़ा होने चाहिए (जैसे payment के तुरंत बाद balance), उन्हें primary पर भेजें।

## लोकप्रिय databases के उदाहरण

| Database | CAP झुकाव | क्यों |
|---|---|---|
| MySQL / PostgreSQL (single node) | CA | एक node; nodes के बीच partition नहीं |
| MySQL InnoDB Cluster | CP | बहुमत quorum; अल्पमत हिस्सा writes रोक देता है |
| MongoDB | CP (default) | सिर्फ़ primary writes लेता है; election के दौरान writes रुक जाते हैं |
| Cassandra | AP (tunable) | कोई भी replica writes लेता है; `QUORUM` reads/writes के साथ CP जैसा व्यवहार |
| DynamoDB | AP (default में eventually consistent reads) | Strongly consistent reads वैकल्पिक हैं |
| Redis Cluster | लगभग AP | Async replication failover पर acknowledged writes खो सकता है |

> **Note:** कई आधुनिक databases **tunable** हैं; CAP labels उनका default व्यवहार बताते हैं, कोई नियम नहीं।

## PACELC (संक्षेप में)

CAP सिर्फ़ partition वाली स्थिति की बात करता है। PACELC सामान्य स्थिति भी जोड़ता है:

> **If P**artition: **A** या **C** चुनें। **E**lse (सामान्य संचालन): **L**atency या **C**onsistency चुनें।

Partition न हो तब भी, हर replica के write की पुष्टि का इंतज़ार करना (consistency) तुरंत जवाब देने (low latency) से धीमा है।

| System | PACELC | अर्थ |
|---|---|---|
| Cassandra, DynamoDB | PA/EL | Availability और low latency को प्राथमिकता |
| MySQL InnoDB Cluster, HBase | PC/EC | हमेशा consistency को प्राथमिकता |
| MongoDB | PC/EC (default config) | Consistent primary reads |

## BASE बनाम ACID

AP systems आमतौर पर सख़्त ACID की जगह **BASE** अपनाते हैं।

- **B**asically **A**vailable: system हमेशा जवाब देता है।
- **S**oft state: नए writes न हों तब भी data समय के साथ बदल सकता है (replicas बराबरी पर आ रहे हैं)।
- **E**ventual consistency: writes रुक जाएँ तो आख़िरकार सारे replicas सहमत हो जाते हैं।

| बिंदु | ACID | BASE |
|---|---|---|
| ध्यान | सटीकता | Availability और scale |
| Consistency | मज़बूत, तुरंत | Eventual |
| सामान्य systems | MySQL, PostgreSQL, Oracle | Cassandra, DynamoDB, CouchDB |
| Scaling का तरीका | ज़्यादातर vertical, replicas | Horizontal, कई nodes |
| उदाहरण उपयोग | Bank transfer, order payment | Likes count, news feed, analytics |

## Common mistakes

- "तीन में से कोई दो चुनो" कहना जैसे distributed system के लिए CA असली विकल्प हो; P अनिवार्य है।
- CAP consistency को ACID consistency समझ लेना।
- यह सोचना कि CP system "कभी available नहीं"; वह सिर्फ़ partition के दौरान अल्पमत हिस्से पर unavailable होता है।
- किसी database को स्थायी रूप से CP या AP label करना; कई per query tunable हैं।
- ज़रूरी data async replicas से पढ़ना और पुराने results पर हैरान होना।

## Interview questions

**CAP theorem क्या है?**
Distributed system में जब network partition हो, तब consistency (नवीनतम data या error) और availability (हमेशा जवाब) में से एक चुनना पड़ता है।

**Partition tolerance का क्या अर्थ है?**
Network split के कारण nodes के बीच messages खो जाएँ या देर हों, तब भी system काम करता रहे।

**Distributed system CA क्यों नहीं हो सकता?**
Distributed systems में network partitions अटल हैं, इसलिए उन्हें सहना ही पड़ता है; फिर partition के दौरान सिर्फ़ C या A रख सकते हैं।

**MongoDB CP है या AP? Cassandra?**
MongoDB default में CP है (writes के लिए single primary)। Cassandra default में AP है, tunable consistency के साथ।

**PACELC क्या है?**
CAP का विस्तार: partition के दौरान A या C चुनें; वरना latency या consistency चुनें।

**ACID बनाम BASE?**
ACID transactions के लिए मज़बूत, तुरंत consistency देता है; BASE eventual consistency के साथ availability को प्राथमिकता देता है।

## Quick recap

- C = हर जगह नवीनतम data, A = हमेशा जवाब, P = network split के बाद भी चलना।
- Distributed systems में P अनिवार्य है, इसलिए असली चुनाव partition के दौरान C या A है।
- CP: banking, inventory (MongoDB, InnoDB Cluster)। AP: feeds, carts (Cassandra, DynamoDB)।
- CAP consistency, ACID consistency नहीं है।
- Async MySQL replicas पुराना data दे सकते हैं; ज़रूरी data primary से पढ़ें।
- PACELC बिना partition के latency बनाम consistency जोड़ता है।
- BASE = Basically Available, Soft state, Eventual consistency।
