# SQL kya hai

SQL ek standard language hai jisse relational database ko data store, change aur fetch karne ko bola jaata hai. MySQL ek database hai jo SQL samajhta hai.

## Kya aur kyun

Socho school office mein ek bahut bada register rakha hai. Aap khud andar jaakar pages nahi palatte. Aap clerk ko ek parchi dete ho: "Class 10 ke un sab students ke naam do jinke 90 se zyada marks hain." Clerk ko pata hai sab kahan rakha hai aur woh answer le aata hai.

- **Register** database hai.
- **Clerk** database engine (MySQL) hai.
- **Parchi** aapki SQL query hai.

SQL (Structured Query Language, bolte hain "S-Q-L" ya "sequel") usi parchi ki language hai. Yeh **declarative** hai: aap batate ho *kya* chahiye, *kaise* dhoondhna hai yeh nahi. Sabse fast tarika engine khud decide karta hai.

```sql
SELECT name, salary
FROM employees
WHERE salary > 60000;
```

| name | salary |
|---|---|
| Priya | 75000 |
| Rahul | 82000 |

Aapne MySQL ko nahi bataya ki kaunsi file kholni hai ya kaunsa loop chalana hai. Yahi SQL ki power hai.

## Chhota sa history

| Year | Event |
|---|---|
| 1970 | E. F. Codd (IBM) ne relational model publish kiya |
| 1974 | IBM ne System R project ke liye SEQUEL banaya |
| 1979 | Oracle ne pehla commercial SQL database ship kiya |
| 1986 | SQL ANSI standard bana (1987 mein ISO) |
| 1995 | MySQL pehli baar release hua (MySQL AB, Sweden) |
| 2010 | Sun Microsystems ke through Oracle ne MySQL le liya |
| 2018 | MySQL 8.0 aaya window functions, CTEs, JSON improvements ke saath |

> **Note:** Trademark issue ki wajah se naam SEQUEL se SQL kiya gaya, isliye dono pronunciations common hain.

## SQL vs MySQL

Beginners ka sabse common confusion yahi hai.

| Point | SQL | MySQL |
|---|---|---|
| Kya hai | Ek language | Ek software (RDBMS) |
| Owner | ANSI/ISO standard | Oracle Corporation (open source, GPL) |
| Kaam | Queries describe karna | Data store karna aur SQL queries chalana |
| Alternatives | Koi nahi, yahi standard hai | PostgreSQL, Oracle, SQL Server, SQLite |
| Analogy | English grammar | Ek insaan jo English bolta hai |

Har RDBMS SQL apne accent (dialect) mein bolta hai. Jaise MySQL `LIMIT 5` use karta hai, SQL Server `TOP 5`.

> **Interview tip:** Bolo "SQL language hai, MySQL ek relational database management system hai jo SQL implement karta hai." Chhota aur sahi.

## MySQL 8 aur Workbench install karna (short mein)

1. Official MySQL downloads page par jaao aur **MySQL Installer** (Windows) ya DMG (macOS) lo. Ubuntu par: `sudo apt install mysql-server`.
2. **Developer Default** chuno (Server + Workbench + Shell).
3. Strong **root password** set karo aur port **3306** rehne do.
4. **MySQL Workbench** kholo, `localhost:3306` ka connection banao, root se login karo.
5. Ya command line use karo:

```sql
-- terminal mein: mysql -u root -p
SELECT VERSION();
```

| VERSION() |
|---|
| 8.0.36 |

> **Tip:** Roz root use karne ke bajaye practice ke liye alag user banao. Dekho [Users and privileges](../11_Performance_and_Security/03-users-and-privileges.md).

## Query kaise process hoti hai

Enter dabate hi MySQL text ko seedha "run" nahi karta. Yeh stages se guzarta hai:

| Step | Stage | Kya hota hai |
|---|---|---|
| 1 | Connection | Client connect hota hai, user aur password check hote hain |
| 2 | Parser | Text tokens mein toot-ta hai aur grammar check hoti hai (syntax errors yahin aate hain) |
| 3 | Preprocessor | Check karta hai ki tables aur columns exist karte hain aur aapke paas privileges hain |
| 4 | Optimizer | Sabse sasta plan chunta hai: kaunsa index, kaunsa join order |
| 5 | Execution engine | Storage engine (InnoDB) ko call karke plan chalata hai |
| 6 | Result | Rows client ko wapas bheji jaati hain |

Optimizer ne kya chuna, yeh `EXPLAIN` se dekh sakte ho:

```sql
EXPLAIN SELECT * FROM employees WHERE emp_id = 3;
```

| id | select_type | table | type | key | rows |
|---|---|---|---|---|---|
| 1 | SIMPLE | employees | const | PRIMARY | 1 |

Iske baare mein aur [Query optimization](../11_Performance_and_Security/01-query-optimization.md) mein.

### SELECT ka logical order

Clauses aap ek order mein likhte ho, MySQL doosre order mein evaluate karta hai:

| Likhne ka order | Logical execution order |
|---|---|
| SELECT | 1. FROM / JOIN |
| FROM | 2. WHERE |
| WHERE | 3. GROUP BY |
| GROUP BY | 4. HAVING |
| HAVING | 5. SELECT |
| ORDER BY | 6. DISTINCT |
| LIMIT | 7. ORDER BY |
|  | 8. LIMIT |

> **Interview tip:** Isi order ki wajah se SELECT ka alias WHERE mein use nahi kar sakte: WHERE, SELECT se pehle chalta hai.

## Syntax rules

- Statement semicolon `;` se khatam hota hai (shell mein multiple statements chalate waqt zaroori).
- Keywords case sensitive nahi hain: `select`, `SELECT`, `SeLeCt` sab chalega. Convention: keywords UPPERCASE mein.
- Whitespace aur new lines matter nahi karte, to lambi queries ko kai lines mein todo.
- Strings single quotes mein: `'Delhi'`. Default MySQL mode mein double quotes bhi chalte hain, par single quotes standard hain.
- Space wale ya reserved word wale identifiers backticks mein: `` `order` ``, `` `first name` ``.

```sql
select name from employees where dept_id = 2;
SELECT name
FROM   employees
WHERE  dept_id = 2;   -- wahi query, zyada readable
```

## Comments

```sql
-- single-line comment (-- ke baad space zaroori)
# yeh bhi single-line comment (sirf MySQL)
/* multi-line
   comment */
SELECT name /* inline comment */ FROM employees;
```

> **Note:** MySQL mein `--` ke baad space ya tab hona chahiye. Bina space ke `--comment` comment nahi maana jaata.

## Case sensitivity

| Cheez | Case sensitive? |
|---|---|
| Keywords (SELECT, FROM) | Nahi |
| Column names, aliases | Nahi |
| Database aur table names | OS par depend: Linux par haan, Windows/macOS par nahi (`lower_case_table_names` control karta hai) |
| String comparison (`'abc' = 'ABC'`) | Default collation `utf8mb4_0900_ai_ci` mein nahi (ci = case insensitive) |

```sql
SELECT 'abc' = 'ABC' AS same;
```

| same |
|---|
| 1 |

> **Tip:** Table names hamesha lowercase mein likho. Jo code aapke Windows laptop par chalta hai woh Linux server par case mix karne se toot sakta hai.

## Common mistakes

- Bolna "mujhe MySQL language aati hai". MySQL language nahi hai; SQL hai.
- Shell mein semicolon bhool jaana aur output ka wait karte rehna (prompt `->` dikhata hai).
- Bina space ke `--comment` likhna.
- Strings ke liye double quotes; `ANSI_QUOTES` mode on ho to toot jaata hai.
- SELECT ka alias WHERE mein use karna.
- Table names mein case mix karke Linux par deploy karna.

## Interview questions

**Q1. SQL kya hai?**
Ek declarative, standard language jo relational databases mein data create, query, change aur control karne ke liye use hoti hai.

**Q2. SQL aur MySQL mein kya fark hai?**
SQL language hai; MySQL ek open-source RDBMS hai jo data store karta hai aur SQL execute karta hai.

**Q3. Kya SQL case sensitive hai?**
Keywords nahi. Table names OS par depend karte hain. String comparison collation par depend karta hai (MySQL 8 mein default case-insensitive).

**Q4. Query chalane par kya hota hai?**
Parse, objects aur privileges check, optimize karke plan, storage engine se execute, result return.

**Q5. SELECT kis order mein evaluate hota hai?**
FROM, WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, LIMIT.

## Quick recap

- SQL = language, MySQL = RDBMS jo SQL chalata hai.
- SQL declarative hai: result batao, steps nahi.
- Query flow: parser, preprocessor, optimizer, executor, result.
- Logical order FROM se shuru hota hai, SELECT se nahi.
- Statements `;` se khatam, strings single quotes mein, keywords convention se uppercase.
- Comments: `-- `, `#`, `/* */`.
- Linux par table names case sensitive ho sakte hain; lowercase rakho.
