# Transactions और Concurrency

सीखें कि MySQL data को कैसे सही रखता है जब बहुत सारे users एक साथ read और write करते हैं, transactions, logs, isolation levels और locks के साथ।

## आप क्या सीखेंगे

- Transaction क्या है और ACID bank transfer को कैसे सुरक्षित रखता है।
- COMMIT, ROLLBACK और SAVEPOINT से transactions कैसे नियंत्रित करें।
- Logs, checkpoints और shadow copies crash के बाद database को कैसे recover करने देते हैं।
- हर isolation level कौन-सी concurrency समस्याएँ रोकता है, और locks कैसे काम करते हैं।
- Deadlocks क्यों होते हैं और उन्हें कैसे रोकें और संभालें।

## यह क्यों ज़रूरी है

हर payment, booking और order system transactions पर निर्भर है। Interviewers को ACID, isolation levels और deadlocks बहुत पसंद हैं क्योंकि ये queries लिखने वालों को भरोसेमंद backends बनाने वालों से अलग करते हैं।

## Topics

1. [ACID Properties](01-acid-properties.md) — atomicity, consistency, isolation, durability और InnoDB हर एक को कैसे लागू करता है।
2. [TCL Commands](02-tcl-commands.md) — START TRANSACTION, COMMIT, ROLLBACK, SAVEPOINT, autocommit और implicit commits।
3. [Transaction States and Logs](03-transaction-states-and-log.md) — state diagram, write-ahead logging, undo/redo, checkpoints, recovery, shadow paging।
4. [Isolation Levels and Locking](04-isolation-levels.md) — dirty/non-repeatable/phantom reads, चार levels, MVCC, locking reads, row बनाम table locks।
5. [Deadlocks](05-deadlocks.md) — Coffman conditions, InnoDB detection, error 1213, बचाव और lock wait timeouts।
