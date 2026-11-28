# Transactions aur Concurrency

Seekho MySQL data ko kaise sahi rakhta hai jab bahut saare users ek saath read aur write karte hain, transactions, logs, isolation levels aur locks ke saath.

## Aap kya seekhoge

- Transaction kya hai aur ACID bank transfer ko kaise safe rakhta hai.
- COMMIT, ROLLBACK aur SAVEPOINT se transactions kaise control karein.
- Logs, checkpoints aur shadow copies crash ke baad database ko kaise recover karne dete hain.
- Har isolation level kaunsi concurrency problems rokta hai, aur locks kaise kaam karte hain.
- Deadlocks kyun hote hain aur unhe kaise rokein aur handle karein.

## Ye kyun important hai

Har payment, booking aur order system transactions par depend karta hai. Interviewers ko ACID, isolation levels aur deadlocks bahut pasand hain kyunki ye queries likhne walon ko reliable backends banane walon se alag karte hain.

## Topics

1. [ACID Properties](01-acid-properties.md) — atomicity, consistency, isolation, durability aur InnoDB har ek ko kaise enforce karta hai.
2. [TCL Commands](02-tcl-commands.md) — START TRANSACTION, COMMIT, ROLLBACK, SAVEPOINT, autocommit aur implicit commits.
3. [Transaction States and Logs](03-transaction-states-and-log.md) — state diagram, write-ahead logging, undo/redo, checkpoints, recovery, shadow paging.
4. [Isolation Levels and Locking](04-isolation-levels.md) — dirty/non-repeatable/phantom reads, chaar levels, MVCC, locking reads, row vs table locks.
5. [Deadlocks](05-deadlocks.md) — Coffman conditions, InnoDB detection, error 1213, prevention aur lock wait timeouts.
