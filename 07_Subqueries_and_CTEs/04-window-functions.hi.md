# Window Functions समझें

Window functions संबंधित rows के समूह पर value निकालते हैं और हर row को बनाए रखते हैं। OVER, PARTITION BY, ranking, LAG/LEAD, running totals और frames सीखें।

## Window function क्या है और क्यों इस्तेमाल करें?

स्कूल का result board सोचिए। आपको एक ही पंक्ति में हर छात्र के अंक **और** कक्षा में उसकी rank **और** कक्षा का औसत चाहिए। `GROUP BY` यह नहीं कर सकता, क्योंकि वह कई rows को एक में समेट देता है। Window function मौजूदा row के आस-पास की rows की "window" देखता है, कुछ गणना करता है, और **हर row को बनाए रखता है**।

| | GROUP BY aggregate | Window function |
|---|---|---|
| Output में rows | हर group की एक | input जितनी ही |
| Aggregate के साथ row details दिखा सकते हैं | नहीं | हाँ |
| Syntax | `SUM(x) ... GROUP BY g` | `SUM(x) OVER (PARTITION BY g)` |

Window functions **MySQL 8.0** में आए।

### Sample data

`employees`

| emp_id | name  | dept_id | salary |
|--------|-------|---------|--------|
| 1      | Asha  | 1       | 90000  |
| 2      | Ravi  | 1       | 60000  |
| 3      | Neha  | 2       | 75000  |
| 4      | Karan | 2       | 50000  |
| 5      | Priya | 3       | 65000  |
| 6      | Arjun | 3       | 65000  |

## OVER() clause

```
function_name(expr) OVER (
    [PARTITION BY col]     -- rows को groups (windows) में बाँटें
    [ORDER BY col]         -- हर window के अंदर rows का क्रम
    [frame]                -- मौजूदा row के आस-पास कौन सी rows इस्तेमाल हों
)
```

- `OVER ()` खाली: window पूरा result है।
- `PARTITION BY`: GROUP BY जैसा, लेकिन rows समेटी नहीं जातीं।
- OVER के अंदर `ORDER BY`: ranking, LAG/LEAD और running totals के लिए ज़रूरी।

### Aggregates को window function की तरह

```sql
SELECT name, dept_id, salary,
       AVG(salary) OVER (PARTITION BY dept_id) AS dept_avg,
       SUM(salary) OVER ()                     AS total_salary
FROM employees
ORDER BY dept_id, emp_id;
```

| name  | dept_id | salary | dept_avg   | total_salary |
|-------|---------|--------|------------|--------------|
| Asha  | 1       | 90000  | 75000.0000 | 405000       |
| Ravi  | 1       | 60000  | 75000.0000 | 405000       |
| Neha  | 2       | 75000  | 62500.0000 | 405000       |
| Karan | 2       | 50000  | 62500.0000 | 405000       |
| Priya | 3       | 65000  | 65000.0000 | 405000       |
| Arjun | 3       | 65000  | 65000.0000 | 405000       |

## Ranking functions: ROW_NUMBER, RANK, DENSE_RANK

```sql
SELECT name, salary,
       ROW_NUMBER() OVER (ORDER BY salary DESC, emp_id) AS row_num,
       RANK()       OVER (ORDER BY salary DESC)         AS rnk,
       DENSE_RANK() OVER (ORDER BY salary DESC)         AS dense_rnk
FROM employees
ORDER BY salary DESC, emp_id;
```

| name  | salary | row_num | rnk | dense_rnk |
|-------|--------|---------|-----|-----------|
| Asha  | 90000  | 1       | 1   | 1         |
| Neha  | 75000  | 2       | 2   | 2         |
| Priya | 65000  | 3       | 3   | 3         |
| Arjun | 65000  | 4       | 3   | 3         |
| Ravi  | 60000  | 5       | 5   | 4         |
| Karan | 50000  | 6       | 6   | 5         |

| Function | बराबरी (ties) पर | Ties के बाद gap | कब इस्तेमाल करें |
|---|---|---|---|
| `ROW_NUMBER()` | अलग-अलग numbers | नहीं | हर स्थान पर ठीक एक row चाहिए (dedupe, pagination) |
| `RANK()` | एक ही number | हाँ (1, 2, 3, 3, 5) | खेल जैसी ranking |
| `DENSE_RANK()` | एक ही number | नहीं (1, 2, 3, 3, 4) | "Nth highest distinct value" |

> **Interview tip:** अंकों से याद रखें: दो छात्र तीसरे स्थान पर बराबर हैं। RANK कहता है अगला 5वाँ (gap)। DENSE_RANK कहता है अगला 4था (gap नहीं)। ROW_NUMBER बस 1, 2, 3, 4... गिनता है।

### PARTITION BY से groups के अंदर ranking

```sql
SELECT name, dept_id, salary,
       RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS dept_rank
FROM employees
ORDER BY dept_id, dept_rank;
```

| name  | dept_id | salary | dept_rank |
|-------|---------|--------|-----------|
| Asha  | 1       | 90000  | 1         |
| Ravi  | 1       | 60000  | 2         |
| Neha  | 2       | 75000  | 1         |
| Karan | 2       | 50000  | 2         |
| Priya | 3       | 65000  | 1         |
| Arjun | 3       | 65000  | 1         |

हर department के लिए rank फिर से 1 से शुरू होती है।

### NTILE(n): buckets में बाँटना

`NTILE(3)` rows को 3 लगभग बराबर groups में बाँटता है (quartiles, top/middle/bottom bands के लिए उपयोगी)।

```sql
SELECT name, salary,
       NTILE(3) OVER (ORDER BY salary DESC, emp_id) AS band
FROM employees;
```

| name  | salary | band |
|-------|--------|------|
| Asha  | 90000  | 1    |
| Neha  | 75000  | 1    |
| Priya | 65000  | 2    |
| Arjun | 65000  | 2    |
| Ravi  | 60000  | 3    |
| Karan | 50000  | 3    |

## LAG और LEAD: पिछली / अगली rows देखना

`monthly_sales`

| sale_month | revenue |
|------------|---------|
| 2024-01    | 1000    |
| 2024-02    | 1500    |
| 2024-03    | 1200    |
| 2024-04    | 1800    |
| 2024-05    | 2100    |

```sql
SELECT sale_month, revenue,
       LAG(revenue)  OVER (ORDER BY sale_month) AS prev_month,
       LEAD(revenue) OVER (ORDER BY sale_month) AS next_month,
       revenue - LAG(revenue) OVER (ORDER BY sale_month) AS change_amt
FROM monthly_sales;
```

| sale_month | revenue | prev_month | next_month | change_amt |
|------------|---------|------------|------------|------------|
| 2024-01    | 1000    | NULL       | 1500       | NULL       |
| 2024-02    | 1500    | 1000       | 1200       | 500        |
| 2024-03    | 1200    | 1500       | 1800       | -300       |
| 2024-04    | 1800    | 1200       | 2100       | 600        |
| 2024-05    | 2100    | 1800       | NULL       | 300        |

`LAG(col, n, default)` n rows पीछे देखता है (default 1); जैसे `LAG(revenue, 1, 0)` NULL की जगह 0 देता है।

## FIRST_VALUE और LAST_VALUE

हर department के सबसे ज़्यादा कमाने वाले का नाम, हर row पर:

```sql
SELECT name, dept_id, salary,
       FIRST_VALUE(name) OVER (PARTITION BY dept_id
                               ORDER BY salary DESC, emp_id) AS top_earner
FROM employees
ORDER BY dept_id, salary DESC;
```

| name  | dept_id | salary | top_earner |
|-------|---------|--------|------------|
| Asha  | 1       | 90000  | Asha       |
| Ravi  | 1       | 60000  | Asha       |
| Neha  | 2       | 75000  | Neha       |
| Karan | 2       | 50000  | Neha       |
| Priya | 3       | 65000  | Priya      |
| Arjun | 3       | 65000  | Priya      |

> **Note:** `LAST_VALUE` कई लोगों को चौंकाता है। `ORDER BY` के साथ default frame **मौजूदा row** पर खत्म होता है, इसलिए LAST_VALUE मौजूदा row ही लौटाता है। असली आखिरी value के लिए `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING` लगाएँ।

## Running totals, moving averages और frames

**Frame** बताता है कि मौजूदा row के आस-पास कौन सी rows इस्तेमाल होंगी।

| Frame keyword | मतलब |
|---|---|
| `UNBOUNDED PRECEDING` | partition की पहली row |
| `n PRECEDING` | मौजूदा से n rows पहले |
| `CURRENT ROW` | मौजूदा row |
| `n FOLLOWING` | मौजूदा से n rows बाद |
| `UNBOUNDED FOLLOWING` | partition की आखिरी row |

```sql
SELECT sale_month, revenue,
       SUM(revenue) OVER (ORDER BY sale_month
                          ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_total,
       AVG(revenue) OVER (ORDER BY sale_month
                          ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS moving_avg_3
FROM monthly_sales;
```

| sale_month | revenue | running_total | moving_avg_3 |
|------------|---------|---------------|--------------|
| 2024-01    | 1000    | 1000          | 1000.0000    |
| 2024-02    | 1500    | 2500          | 1250.0000    |
| 2024-03    | 1200    | 3700          | 1233.3333    |
| 2024-04    | 1800    | 5500          | 1500.0000    |
| 2024-05    | 2100    | 7600          | 1700.0000    |

| | ROWS | RANGE |
|---|---|---|
| किस आधार पर गिनता है | भौतिक rows | ORDER BY column की values |
| Ties (बराबर values) | अलग rows मानी जाती हैं | एक group (peers) मानी जाती हैं |
| ORDER BY होने पर default | नहीं | हाँ: `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` |

> **Tip:** Default RANGE frame में एक ही ORDER BY value वाली rows को **एक जैसा** running total मिलता है। सख्त row-दर-row total चाहिए तो `ROWS ...` साफ़ लिखें।

## Classic interview problems

### 1. Nth highest salary

DENSE_RANK से तीसरी सबसे बड़ी distinct salary:

```sql
WITH ranked AS (
    SELECT name, salary,
           DENSE_RANK() OVER (ORDER BY salary DESC) AS dr
    FROM employees
)
SELECT name, salary FROM ranked WHERE dr = 3;
```

| name  | salary |
|-------|--------|
| Priya | 65000  |
| Arjun | 65000  |

बिना window functions के:

```sql
SELECT DISTINCT salary FROM employees
ORDER BY salary DESC
LIMIT 1 OFFSET 2;
```

| salary |
|--------|
| 65000  |

### 2. Top-N per group

हर department के सबसे ज़्यादा कमाने वाले (ties सहित):

```sql
SELECT name, dept_id, salary
FROM (SELECT name, dept_id, salary,
             DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS dr
      FROM employees) t
WHERE dr = 1
ORDER BY dept_id;
```

| name  | dept_id | salary |
|-------|---------|--------|
| Asha  | 1       | 90000  |
| Neha  | 2       | 75000  |
| Priya | 3       | 65000  |
| Arjun | 3       | 65000  |

हर department की ठीक एक row चाहिए तो `ROW_NUMBER()` इस्तेमाल करें, और top N के लिए `dr <= N`।

### 3. Duplicates हटाना

`student_emails`

| id | email   |
|----|---------|
| 1  | a@x.com |
| 2  | b@x.com |
| 3  | a@x.com |
| 4  | c@x.com |
| 5  | b@x.com |

Duplicates खोजें (सबसे छोटा id रखना है):

```sql
SELECT id, email
FROM (SELECT id, email,
             ROW_NUMBER() OVER (PARTITION BY email ORDER BY id) AS rn
      FROM student_emails) t
WHERE rn > 1;
```

| id | email   |
|----|---------|
| 3  | a@x.com |
| 5  | b@x.com |

उन्हें delete करें:

```sql
DELETE s
FROM student_emails s
JOIN (SELECT id,
             ROW_NUMBER() OVER (PARTITION BY email ORDER BY id) AS rn
      FROM student_emails) d ON d.id = s.id
WHERE d.rn > 1;

SELECT * FROM student_emails;
```

| id | email   |
|----|---------|
| 1  | a@x.com |
| 2  | b@x.com |
| 4  | c@x.com |

## Common mistakes

- `WHERE` या `HAVING` में window function इस्तेमाल करना (अनुमति नहीं)। Subquery या CTE में गणना करें, फिर बाहर filter करें।
- ROW_NUMBER, RANK, LAG, LEAD के लिए OVER के अंदर `ORDER BY` भूल जाना।
- "Nth highest distinct salary" पूछा हो और RANK इस्तेमाल करना (DENSE_RANK लें)।
- Default frame के साथ LAST_VALUE से partition की आखिरी row की उम्मीद करना।
- Ties होने पर बिना tie-breaker column के ROW_NUMBER पर भरोसा करना, जिससे अनिश्चित results आते हैं।
- बाहर वाला `ORDER BY` भूल जाना; window का ORDER BY अंतिम output को sort नहीं करता।

## Interview questions

**Q1. ROW_NUMBER, RANK और DENSE_RANK में क्या अंतर है?**
ROW_NUMBER unique numbers देता है; RANK बराबरी वालों को एक ही number देता है और gap छोड़ता है; DENSE_RANK बराबरी वालों को एक ही number देता है बिना gap के।

**Q2. GROUP BY vs PARTITION BY?**
GROUP BY rows को हर group की एक row में समेटता है; PARTITION BY window गणना के लिए rows को group करता है लेकिन हर row रखता है।

**Q3. दूसरी सबसे बड़ी salary कैसे निकालेंगे?**
CTE में `DENSE_RANK() OVER (ORDER BY salary DESC)` और `= 2` filter, या `SELECT DISTINCT salary ... ORDER BY salary DESC LIMIT 1 OFFSET 1`।

**Q4. LAG और LEAD क्या करते हैं?**
Window में पिछली (LAG) या अगली (LEAD) row की value देते हैं, महीने-दर-महीने बदलाव के लिए उपयोगी।

**Q5. Running total कैसे निकालेंगे?**
`SUM(amount) OVER (ORDER BY date ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)`।

**Q6. क्या window functions WHERE में इस्तेमाल हो सकते हैं?**
नहीं। ये WHERE, GROUP BY और HAVING के बाद evaluate होते हैं; query को लपेटकर बाहर filter करें।

## Quick recap

- Window functions संबंधित rows पर गणना करते हैं लेकिन हर row रखते हैं (MySQL 8+)।
- `OVER (PARTITION BY ... ORDER BY ... frame)` window तय करता है।
- ROW_NUMBER = unique, RANK = gap के साथ ties, DENSE_RANK = बिना gap के ties।
- NTILE buckets बनाता है; LAG/LEAD पीछे/आगे देखते हैं; FIRST_VALUE window की पहली value देता है।
- Frames (`ROWS BETWEEN ...`) running totals और moving averages बनाते हैं।
- आम उपयोग: Nth highest salary, top-N per group, duplicates हटाना।
- Window results पर filter सिर्फ़ outer query या CTE में करें।
