# CAP Theorem samjho

CAP theorem kehta hai ki jab network toot jaaye, tab distributed database ek saath consistency aur availability dono guarantee nahi kar sakta.

## Kya hai aur kyun zaroori hai

Socho ek bank ki do branches hain, Delhi aur Mumbai, jo ek hi account ledger ko phone se sync rakhti hain. Ek din phone line dead ho jaati hai. Ek customer Mumbai branch mein aakar paise nikaalna chahta hai. Mumbai clerk ke paas do options hain:

1. Line wapas aane tak **mana kar do**, taaki balance galat na ho (**consistency** chuni).
2. Last known balance se customer ko **serve kar do**, risk ye hai ki Delhi ne wahi paise pehle hi de diye hon (**availability** chuni).

Jab tak line down hai, teesra option nahi hai. Yahi CAP theorem hai, jo Eric Brewer ne 2000 mein diya aur 2002 mein prove hua.

Ye tabhi matter karta hai jab aapke paas ek se zyada database nodes hon: [replication](02-replication.md), [sharding](03-partitioning-and-sharding.md), multi-region setups.

## Teen letters

| Letter | Matlab | Bank example |
|---|---|---|
| **C** Consistency | Har read ko latest write milta hai (ya error). Saare nodes same time par same data dikhate hain. | Dono branches hamesha same balance dikhati hain. |
| **A** Availability | Working node par har request ko non-error response milta hai, chahe data latest na ho. | Har branch hamesha customers ko serve karti hai. |
| **P** Partition tolerance | Nodes ke beech network messages drop ya delay hone par bhi system chalta rehta hai. | Phone line dead hone par bhi branches kaam karti rehti hain. |

> **Note:** CAP mein "Consistency" ka matlab *linearizability* hai (saare nodes latest value par agree karein). Ye [ACID](../10_Transactions_and_Concurrency/01-acid-properties.md) wale "C" jaisa nahi hai, jiska matlab hai constraints kabhi violate na hon.

## Partition tolerance ka asli matlab

**Network partition** tab hota hai jab nodes zinda hain lekin ek dusre se baat nahi kar paate: cable kat gayi, switch fail ho gaya, cloud zone ki connectivity chali gayi.

```
   Node A  (Delhi)    X  network broken  X    Node B  (Mumbai)
   balance = 5000                              balance = 5000
   client writes: withdraw 3000                client reads: ?
```

Distributed system mein partitions **hongi hi**; aap inse bach nahi sakte. Isliye **P optional nahi hai**. Asli choice ye hai:

> Partition ke dauraan aap **C** chhodoge ya **A**?

Isiliye "CA" systems asal mein sirf single node par exist karte hain (jaise ek MySQL server), jahan nodes ke beech koi network hi nahi jo toote.

## CP vs AP

| | CP (consistency + partition tolerance) | AP (availability + partition tolerance) |
|---|---|---|
| Partition ke dauraan | Kuch nodes requests mana karte hain ya error dete hain | Saare nodes jawab dete hain, shayad stale data ke saath |
| Guarantee | Koi stale ya conflicting read nahi | System hamesha respond karta hai |
| Partition theek hone ke baad | Kuch fix nahi karna | Conflicting writes ko reconcile karna padta hai |
| Kiske liye achha | Banking, payments, inventory count, bookings | Social feeds, likes, product catalog, shopping cart, DNS |
| Examples | MongoDB (default, sirf primary par writes), HBase, etcd, ZooKeeper, MySQL InnoDB Cluster | Cassandra, DynamoDB, CouchDB, Riak |

> **Interview tip:** Hamesha bolo "CAP choice sirf **partition ke dauraan** force karta hai". Jab network healthy ho, achha system C aur A dono deta hai.

## MySQL kahan fit hota hai

- **Single MySQL server**: nodes ke beech partition nahi, isliye consistent aur available ("CA") hai, lekin single point of failure hai.
- **MySQL with asynchronous replicas**: writes source par jaate hain; replicas lag kar sakte hain. Replica se read karne par stale data mil sakta hai, jo **reads ke liye AP** ki taraf jhukta hai.
- **MySQL InnoDB Cluster / Group Replication (single-primary)**: write tabhi commit hota hai jab majority members agree karein. Partition ka minority side writes lena band kar deta hai, isliye ye **CP** hai.

Async replica par stale read, step by step:

```sql
-- Source (primary) par
UPDATE accounts SET balance = 2000 WHERE acc_id = 1;
COMMIT;

-- Lag kar rahe replica par, kuch milliseconds baad
SELECT acc_id, balance FROM accounts WHERE acc_id = 1;
```

| acc_id | balance |
|---|---|
| 1 | 5000 |

Replica abhi bhi purana balance dikha raha hai: wo *available* raha lekin *consistent* nahi. Replica par lag check karo:

```sql
SHOW REPLICA STATUS\G
```

| Field | Value |
|---|---|
| Replica_IO_Running | Yes |
| Replica_SQL_Running | Yes |
| Seconds_Behind_Source | 3 |

> **Tip:** "Read your own writes" ke liye, jo reads fresh hone chahiye (jaise payment ke turant baad balance), unhe primary par bhejo.

## Popular databases ke examples

| Database | CAP leaning | Kyun |
|---|---|---|
| MySQL / PostgreSQL (single node) | CA | Ek node; inter-node partition nahi |
| MySQL InnoDB Cluster | CP | Majority quorum; minority side writes rok deta hai |
| MongoDB | CP (default) | Sirf primary writes leta hai; election ke dauraan writes ruk jaate hain |
| Cassandra | AP (tunable) | Koi bhi replica writes leta hai; `QUORUM` reads/writes ke saath CP jaisa behave karta hai |
| DynamoDB | AP (default mein eventually consistent reads) | Strongly consistent reads optional hain |
| Redis Cluster | Lagbhag AP | Async replication failover par acknowledged writes kho sakta hai |

> **Note:** Kai modern databases **tunable** hain; CAP labels unka default behaviour batate hain, koi law nahi.

## PACELC (short mein)

CAP sirf partition wale case ki baat karta hai. PACELC normal case bhi jodta hai:

> **If P**artition: **A** ya **C** chuno. **E**lse (normal operation): **L**atency ya **C**onsistency chuno.

Partition na ho tab bhi, har replica ke write confirm karne ka wait karna (consistency) turant reply karne (low latency) se slow hai.

| System | PACELC | Matlab |
|---|---|---|
| Cassandra, DynamoDB | PA/EL | Availability aur low latency prefer |
| MySQL InnoDB Cluster, HBase | PC/EC | Hamesha consistency prefer |
| MongoDB | PC/EC (default config) | Consistent primary reads |

## BASE vs ACID

AP systems usually strict ACID ki jagah **BASE** follow karte hain.

- **B**asically **A**vailable: system hamesha respond karta hai.
- **S**oft state: naye writes na hon tab bhi data time ke saath badal sakta hai (replicas catch up kar rahe hain).
- **E**ventual consistency: writes ruk jaayein to aakhir mein saare replicas agree kar lete hain.

| Point | ACID | BASE |
|---|---|---|
| Focus | Correctness | Availability aur scale |
| Consistency | Strong, turant | Eventual |
| Typical systems | MySQL, PostgreSQL, Oracle | Cassandra, DynamoDB, CouchDB |
| Scaling style | Mostly vertical, replicas | Horizontal, kai nodes |
| Example use | Bank transfer, order payment | Likes count, news feed, analytics |

## Common mistakes

- "Teen mein se koi do chuno" bolna jaise distributed system ke liye CA real choice ho; P mandatory hai.
- CAP consistency ko ACID consistency samajh lena.
- Sochna ki CP system "kabhi available nahi"; wo sirf partition ke dauraan minority side par unavailable hota hai.
- Kisi database ko permanently CP ya AP label karna; kai per query tunable hain.
- Critical data async replicas se padhna aur stale results par hairan hona.

## Interview questions

**CAP theorem kya hai?**
Distributed system mein jab network partition ho, tab consistency (latest data ya error) aur availability (hamesha response) mein se ek chunna padta hai.

**Partition tolerance ka kya matlab hai?**
Network split ki wajah se nodes ke beech messages kho jaayein ya delay hon, tab bhi system kaam karta rahe.

**Distributed system CA kyun nahi ho sakta?**
Distributed systems mein network partitions unavoidable hain, isliye unhe tolerate karna hi padta hai; phir partition ke dauraan sirf C ya A rakh sakte ho.

**MongoDB CP hai ya AP? Cassandra?**
MongoDB default mein CP hai (writes ke liye single primary). Cassandra default mein AP hai, tunable consistency ke saath.

**PACELC kya hai?**
CAP ka extension: partition ke dauraan A ya C chuno; warna latency ya consistency chuno.

**ACID vs BASE?**
ACID transactions ke liye strong, turant consistency deta hai; BASE eventual consistency ke saath availability ko prefer karta hai.

## Quick recap

- C = har jagah latest data, A = hamesha response, P = network split ke baad bhi chalna.
- Distributed systems mein P mandatory hai, isliye asli choice partition ke dauraan C ya A hai.
- CP: banking, inventory (MongoDB, InnoDB Cluster). AP: feeds, carts (Cassandra, DynamoDB).
- CAP consistency, ACID consistency nahi hai.
- Async MySQL replicas stale reads de sakte hain; critical data primary se padho.
- PACELC bina partition ke latency vs consistency jodta hai.
- BASE = Basically Available, Soft state, Eventual consistency.
