# ACID Properties ko samjho

Transaction SQL statements ka group hai jo saath mein succeed ya fail hote hain. ACID (Atomicity, Consistency, Isolation, Durability) ise safe banata hai.

## Transaction kya hai?

Aap UPI par dost ko Rs 1000 bhejte ho. Peeche bank do steps chalata hai:

1. Aapke account se Rs 1000 debit.
2. Dost ke account mein Rs 1000 credit.

Agar server step 1 ke baad aur step 2 se pehle crash ho jaaye, toh Rs 1000 gayab. **Transaction** dono steps ko ek logical unit mein wrap karta hai: ya toh dono honge ya koi nahi.

Is chapter mein use hone wala sample table:

| acc_id | holder | balance |
|---|---|---|
| 1 | Aman | 5000 |
| 2 | Riya | 2000 |

```sql
CREATE TABLE accounts (
  acc_id  INT PRIMARY KEY,
  holder  VARCHAR(50),
  balance DECIMAL(10,2) CHECK (balance >= 0)
) ENGINE = InnoDB;

INSERT INTO accounts VALUES (1, 'Aman', 5000), (2, 'Riya', 2000);

START TRANSACTION;
UPDATE accounts SET balance = balance - 1000 WHERE acc_id = 1;
UPDATE accounts SET balance = balance + 1000 WHERE acc_id = 2;
COMMIT;

SELECT * FROM accounts;
```

| acc_id | holder | balance |
|---|---|---|
| 1 | Aman | 4000.00 |
| 2 | Riya | 3000.00 |

> **Note:** MySQL mein sirf **InnoDB** (default) jaise transactional engines ACID support karte hain. MyISAM `ROLLBACK` ko ignore karta hai.

Commands khud [TCL commands](02-tcl-commands.md) mein cover hain.

## Chaaron properties ek nazar mein

| Property | Ek line mein matlab | InnoDB mechanism |
|---|---|---|
| Atomicity | Sab ya kuch nahi | Undo log |
| Consistency | Valid state se valid state | Constraints, FKs, triggers + baaki teen |
| Isolation | Concurrent transactions ek doosre ka adha kaam nahi dekhte | Locks + MVCC |
| Durability | Committed data crash ke baad bhi bachta hai | Redo log, fsync, doublewrite buffer |

Mnemonic: **"All Correct, In Disk"**.

## Atomicity

**Matlab:** transaction indivisible hai. Agar koi bhi statement fail ho, toh ab tak ke saare changes undo ho jaate hain.

**Iske bina kya tootega:** Aman debit ho gaya, server crash, Riya ko credit kabhi nahi mila. Paisa gayab.

```sql
START TRANSACTION;
UPDATE accounts SET balance = balance - 1000 WHERE acc_id = 1;
-- yahan kuch galat hota hai (app error, crash, constraint failure)
ROLLBACK;

SELECT balance FROM accounts WHERE acc_id = 1;
```

| balance |
|---|
| 4000.00 |

**InnoDB kaise ensure karta hai:** row change karne se pehle InnoDB **purana version** **undo log** mein likhta hai. `ROLLBACK` par (ya crash recovery mein uncommitted transactions ke liye) wo undo records replay karke purani values wapas laata hai.

## Consistency

**Matlab:** transaction database ko ek valid state se doosri valid state mein le jaata hai. Saare rules (PRIMARY KEY, FOREIGN KEY, CHECK, NOT NULL, business rules) pehle aur baad mein hold karte hain.

**Iske bina kya tootega:** transfer negative balance chhod sakta hai, ya bank ka total paisa badal sakta hai (pehle Rs 7000, baad mein Rs 6000).

```sql
START TRANSACTION;
UPDATE accounts SET balance = balance - 9000 WHERE acc_id = 1;
```

```
ERROR 3819 (HY000): Check constraint 'accounts_chk_1' is violated.
```

Statement reject ho jaata hai, isliye invariant `balance >= 0` true rehta hai. Invariant check:

```sql
SELECT SUM(balance) AS total FROM accounts;
```

| total |
|---|
| 7000.00 |

**Kaise ensure hota hai:** kuch database se ([constraints](../04_Constraints_and_Keys/01-constraints.md), FKs, triggers) aur kuch developer ke sahi transaction logic likhne se. Atomicity, isolation aur durability milkar ise protect karte hain.

> **Interview tip:** Consistency hi akeli ACID property hai jo DBMS aur application ki shared responsibility hai.

## Isolation

**Matlab:** concurrent transactions aise behave karein jaise ek ke baad ek chale hon. Ek transaction ko doosre ke uncommitted changes nahi dikhne chahiye.

**Iske bina kya tootega:** Aman ka balance 4000 hai. Do ATMs dono 4000 padhte hain, dono 3000 nikaalte hain, dono 1000 likhte hain. Rs 6000 nikle, sirf 3000 debit hua (**lost update**). Ya koi report transfer ke beech Riya ka balance padh leti hai (**dirty read**).

**InnoDB kaise ensure karta hai:**

- **Row locks** (shared aur exclusive) taaki do writers ek hi row ek saath modify na karein.
- **MVCC** (Multi-Version Concurrency Control): readers ko undo log versions se bana consistent snapshot milta hai, isliye reads writes ko block nahi karte.
- Configurable **isolation levels**; MySQL ka default `REPEATABLE READ` hai.

Details: [Isolation levels](04-isolation-levels.md) aur [Deadlocks](05-deadlocks.md).

## Durability

**Matlab:** jab `COMMIT` success return kar de, change permanent hai, chahe ek second baad light chali jaaye.

**Iske bina kya tootega:** app "Transfer successful" dikhata hai, server reboot hota hai, aur transfer gayab.

**InnoDB kaise ensure karta hai:**

| Mechanism | Role |
|---|---|
| Redo log (write-ahead log) | COMMIT return hone se **pehle** changes disk par redo log mein likhe jaate hain; data pages baad mein flush ho sakte hain |
| fsync | `innodb_flush_log_at_trx_commit = 1` (default) har commit par redo log ko disk par force karta hai |
| Doublewrite buffer | Pages pehle doublewrite area mein likhe jaate hain taaki adha likha (torn) page repair ho sake |
| Crash recovery | Restart par InnoDB committed kaam ke liye redo log replay karta hai aur uncommitted kaam undo se rollback karta hai |

```sql
SHOW VARIABLES LIKE 'innodb_flush_log_at_trx_commit';
```

| Variable_name | Value |
|---|---|
| innodb_flush_log_at_trx_commit | 1 |

> **Note:** Ise 0 ya 2 karna fast hai par crash par lagbhag ek second ke commits kho sakte ho. Zyada [Transaction states and log](03-transaction-states-and-log.md) mein.

## Har property ke bina kya tootta hai

| Missing | Bank example failure |
|---|---|
| Atomicity | Debit ho gaya, credit kho gaya |
| Consistency | Negative balance ya total paisa badal gaya |
| Isolation | Do ATMs ek hi 4000 se nikaalte hain aur dono succeed |
| Durability | "Success" dikha, reboot ke baad data gayab |

## Common mistakes

- MyISAM table par transactions chalana aur rollback ke kaam karne ki ummeed rakhna.
- Autocommit on chhod kar maan lena ki kai statements ek transaction hain.
- Sochna ki consistency poori automatic hai; galat application logic phir bhi data corrupt karta hai.
- Isolation ko security se confuse karna; isolation concurrent visibility ke baare mein hai.
- Financial systems par speed ke liye `innodb_flush_log_at_trx_commit=1` band kar dena.

## Interview questions

**Q1. Transaction kya hai?**
Ek ya zyada SQL statements ka logical unit of work jo poora execute hota hai ya bilkul nahi.

**Q2. ACID ko example se samjhao.**
Bank transfer: debit aur credit dono hote hain (A), totals aur constraints valid rehte hain (C), concurrent transfers interfere nahi karte (I), committed transfer crash ke baad bhi bachta hai (D).

**Q3. InnoDB atomicity aur durability kaise implement karta hai?**
Atomicity undo log se; durability commit par flush hone wale redo log aur doublewrite buffer se.

**Q4. Kaunsi ACID property ke liye developer zimmedar hai?**
Consistency, DBMS ke constraints ke saath milkar.

**Q5. MVCC kya hai?**
Row ke multiple versions rakhna taaki readers bina writers ko block kiye consistent snapshot dekhein.

## Quick recap

- Transaction = all-or-nothing unit of work, jaise bank transfer.
- Atomicity: undo log adhe kaam ko rollback karta hai.
- Consistency: constraints + sahi logic data valid rakhte hain.
- Isolation: locks aur MVCC concurrent adha kaam chhupate hain.
- Durability: redo log, commit par fsync, doublewrite buffer.
- MySQL mein sirf InnoDB (MyISAM nahi) ACID deta hai.
