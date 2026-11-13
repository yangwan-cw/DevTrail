---
title: MySQL 分组查询与聚合统计
icon: database
---

# MySQL 分组查询与聚合统计

## 为什么需要分组查询？

员工明细展示“每个人的月薪”，部门报表需要“每个部门有多少人、总薪资多少、平均薪资多少”。电商也有类似问题：每天多少订单、每个城市的销售额、哪些商品销量达标。

如果逐条读取后在应用中累计，需要传输大量明细，还要重复实现分组和统计逻辑。GROUP BY 把记录按业务维度组织成组，聚合函数再将每组多行汇总为统计指标，直接返回业务需要的报表结果。

本章适用于 MySQL 8.0 / 8.4，沿用 [SELECT 章节](./mysql-select.md)的独立案例库和六名员工。标题不加序号；查询结果根据原始测试数据推导，实际小数显示位数以客户端为准。

## 案例数据与统计口径

```sql
USE devtrail_select_lab;
SELECT id, name, department, city, monthly_salary, bonus
FROM employees
ORDER BY id;
```

| id | name | department | city | monthly_salary | bonus |
| --- | --- | --- | --- | --- | --- |
| 1 | 张三 | 研发部 | 杭州 | 12000.00 | 2000.00 |
| 2 | 李四 | 研发部 | 上海 | 15000.00 | NULL |
| 3 | 王五 | 产品部 | 杭州 | 13000.00 | 0.00 |
| 4 | 赵六 | 市场部 | 北京 | 10000.00 | 1000.00 |
| 5 | 钱七 | 研发部 | 杭州 | 12000.00 | NULL |
| 6 | 孙八 | 产品部 | 上海 | 13000.00 | 1500.00 |

先明确统计单位：这里一行代表一名员工，因此行数等于员工人数。奖金 NULL 表示尚未录入，0 表示确认没有奖金。若将来关联多张表导致一名员工出现多行，COUNT(*) 就未必还是人数，不能脱离数据粒度解释统计结果。

## GROUP BY 基本语法

```sql
SELECT department, COUNT(*) AS employee_count
FROM employees
GROUP BY department
ORDER BY department;
```

GROUP BY 的字段决定分组依据，相同部门的记录进入同一组。COUNT(*) 对每组统计行数，最后每个部门输出一行，而不是每位员工输出一行。

| department | employee_count |
| --- | --- |
| 产品部 | 2 |
| 市场部 | 1 |
| 研发部 | 3 |

表中顺序用于阅读，实际字符串排序按列的排序规则决定。**GROUP BY 不保证输出顺序**，需要排序时明确写 ORDER BY。

理解分组查询时可以先问两个问题：一行结果代表什么？每个指标在这一组内怎么算？本例答案是“一行一个部门，该部门的员工记录有几条”。

## 聚合函数详解

| 函数 | 作用 | NULL 处理 |
| --- | --- | --- |
| `COUNT(*)` | 统计行数 | 包含列值为 NULL 的行 |
| `COUNT(字段)` | 统计字段非 NULL 的行数 | 忽略该字段的 NULL |
| `SUM(字段)` | 求和 | 忽略 NULL，无非 NULL 输入时返回 NULL |
| `AVG(字段)` | 求平均值 | 忽略 NULL，分母是非 NULL 值的数量 |
| `MAX(字段)` | 最大值 | 忽略 NULL，无非 NULL 输入时返回 NULL |
| `MIN(字段)` | 最小值 | 忽略 NULL，无非 NULL 输入时返回 NULL |

### 不写 GROUP BY：把输入整体作为一组

```sql
SELECT COUNT(*) AS employee_count,
       SUM(monthly_salary) AS total_salary,
       AVG(monthly_salary) AS average_salary,
       MAX(monthly_salary) AS highest_salary,
       MIN(monthly_salary) AS lowest_salary
FROM employees;
```

| employee_count | total_salary | average_salary | highest_salary | lowest_salary |
| --- | --- | --- | --- | --- |
| 6 | 75000.00 | 12500.00 | 15000.00 | 10000.00 |

普通聚合会把多行汇成统计行；不能同时随意选择一个 name，因为整组包含多个员工，不存在一个自然对应的姓名。

### COUNT DISTINCT：统计不同的非空值

```sql
SELECT COUNT(DISTINCT department) AS department_count,
       COUNT(DISTINCT city) AS city_count
FROM employees;
```

结果均为 3。COUNT(DISTINCT city) 统计不同且非 NULL 的城市数量，不等同于 COUNT(city)，也不会把 NULL 当成额外一个城市。

SUM(DISTINCT monthly_salary) 是按金额值去重后求和，不是按员工去重。两名员工月薪相同也都应该计入薪资总额，因此不能为了处理关联重复就随手加 SUM DISTINCT。

### 类型与舍入

MySQL 对精确数值输入的 SUM、AVG 通常返回 DECIMAL 结果，对近似数值输入则使用近似数值结果。金额字段应选合适的精确类型，再确定展示时的 ROUND 规则；不要仅把最终结果保留两位就以为中间计算没有误差。完整规则见 [聚合函数官方说明](https://dev.mysql.com/doc/refman/8.0/en/aggregate-functions.html)。

## 单字段分组：按部门统计员工数量与薪资

```sql
SELECT department,
       COUNT(*) AS employee_count,
       SUM(monthly_salary) AS total_salary,
       ROUND(AVG(monthly_salary), 2) AS average_salary,
       MAX(monthly_salary) AS highest_salary,
       MIN(monthly_salary) AS lowest_salary
FROM employees
GROUP BY department
ORDER BY total_salary DESC, department ASC;
```

| department | employee_count | total_salary | average_salary | highest_salary | lowest_salary |
| --- | --- | --- | --- | --- | --- |
| 研发部 | 3 | 39000.00 | 13000.00 | 15000.00 | 12000.00 |
| 产品部 | 2 | 26000.00 | 13000.00 | 13000.00 | 13000.00 |
| 市场部 | 1 | 10000.00 | 10000.00 | 10000.00 | 10000.00 |

结果中的平均值是组内平均，不是全公司平均。分组键决定“分母覆盖哪些记录”，WHERE 还会进一步改变参与统计的范围。

## 多字段分组：按部门、城市组合统计

```sql
SELECT department, city,
       COUNT(*) AS employee_count,
       SUM(monthly_salary) AS total_salary
FROM employees
GROUP BY department, city
ORDER BY department, city;
```

组合不同就是不同分组，本案例有五组：

| department | city | employee_count | total_salary |
| --- | --- | --- | --- |
| 研发部 | 杭州 | 2 | 24000.00 |
| 研发部 | 上海 | 1 | 15000.00 |
| 产品部 | 杭州 | 1 | 13000.00 |
| 产品部 | 上海 | 1 | 13000.00 |
| 市场部 | 北京 | 1 | 10000.00 |

表中按业务分块展示，运行顺序以实际排序规则为准。`GROUP BY department, city` 不是分别生成一份部门报表和一份城市报表，而是生成“部门 + 城市”维度的一份报表。

## 分组前筛选：WHERE

只统计月薪达到 13000 的员工，再按部门汇总：

```sql
SELECT department, COUNT(*) AS employee_count,
       SUM(monthly_salary) AS total_salary
FROM employees
WHERE monthly_salary >= 13000
GROUP BY department
ORDER BY total_salary DESC, department;
```

参与分组的只有李四、王五和孙八。研发部得到人数 1、总薪资 15000；产品部得到人数 2、总薪资 26000；市场部没有输入记录，不会自动输出一行人数为 0 的分组。

WHERE 过滤的是原始记录，不能在同层直接写 `WHERE COUNT(*) >= 2` 或 `WHERE AVG(monthly_salary) >= 13000`，因为这一层的组内聚合结果尚未形成。

## 分组后筛选：HAVING

筛选员工人数至少为两人的部门：

```sql
SELECT department, COUNT(*) AS employee_count
FROM employees
GROUP BY department
HAVING COUNT(*) >= 2
ORDER BY employee_count DESC, department;
```

返回研发部 3 人、产品部 2 人。MySQL 也支持 HAVING 引用聚合结果别名，例如 `HAVING employee_count >= 2`；写完整聚合表达式通常更便于跨数据库迁移。

HAVING 不会先删除不满足条件的某个员工，而是判断整个部门的统计结果是否保留。

## WHERE 与 HAVING 的区别

| 对比点 | WHERE | HAVING |
| --- | --- | --- |
| 作用对象 | 原始记录 | 聚合后的组或整体聚合结果 |
| 逻辑阶段 | 分组之前 | 分组之后 |
| 同层普通聚合函数 | 不能直接用来判断组内 COUNT / AVG | 可以用于聚合筛选 |
| 常见条件 | 日期、城市、订单状态 | 人数、总额、平均值阈值 |
| 建议 | 适合筛原始行的条件尽量写这里 | 表达确实依赖分组结果的条件 |

“杭州员工所在部门的平均薪资达标”与“全体员工组成的部门平均薪资达标”是不同统计范围。不能为了性能把任意 HAVING 条件直接改成 WHERE。

```sql
SELECT department, COUNT(*) AS employee_count,
       AVG(monthly_salary) AS average_salary
FROM employees
WHERE city = '杭州'
GROUP BY department
HAVING AVG(monthly_salary) >= 12500
ORDER BY department;
```

只考虑杭州员工后，研发部平均 12000 不达标，产品部平均 13000 达标，最终只返回产品部。这里并没有统计李四和孙八的上海记录。

优化器有时可以将只依赖分组键的 HAVING 条件下推，但不要把这种优化当成 WHERE、HAVING 在业务语义上无差别的依据。

## 分组后的排序：ORDER BY

```sql
SELECT department, COUNT(*) AS employee_count
FROM employees
GROUP BY department
ORDER BY employee_count DESC, department ASC;
```

可以按聚合表达式或其输出别名排序。排序方向属于每个项目，人数降序不代表后面的 department 也自动降序。若结合 LIMIT 选取 Top N，应按业务要求增加确定的并列规则。

“人数最多的两个部门”可以 LIMIT 2；“所有并列第一的部门”则不等价于 LIMIT 1，需要比较最大统计值或使用排名等查询。

## SQL 多子句协作

```sql
SELECT department,
       COUNT(*) AS employee_count,
       SUM(monthly_salary) AS total_salary,
       ROUND(AVG(monthly_salary), 2) AS average_salary
FROM employees
WHERE hired_on >= '2023-01-01'
  AND hired_on < '2026-01-01'
GROUP BY department
HAVING COUNT(*) >= 2
   AND AVG(monthly_salary) >= 12500
ORDER BY total_salary DESC, department ASC
LIMIT 2;
```

本例返回研发部和产品部，指标与前面的部门统计一致，因为六名员工都在给定入职日期范围内。

可以按下面的逻辑理解它：

```text
FROM 确定输入
  → WHERE 筛选记录
  → GROUP BY 按部门形成组
  → HAVING 筛选满足人数和均薪阈值的组
  → SELECT 组织输出指标
  → ORDER BY 按统计结果排序
  → LIMIT 限制返回的组数
```

这是帮助理解的逻辑模型，不是优化器必须严格逐阶段执行的物理计划。MySQL 允许 HAVING 使用 SELECT 别名，是语法支持，不能因此推断所有别名在任意子句中都可用。

## NULL 与聚合函数的特殊行为

### COUNT(*) 和 COUNT(字段) 的区别

```sql
SELECT COUNT(*) AS employee_count,
       COUNT(bonus) AS known_bonus_count,
       COUNT(*) - COUNT(bonus) AS missing_bonus_count,
       COUNT(DISTINCT bonus) AS distinct_known_bonus_count
FROM employees;
```

结果为 **6、4、2、4**。COUNT(bonus) 包含奖金为 0 的王五，但不包含奖金为 NULL 的李四、钱七。空字符串同样是一个非 NULL 值，COUNT(email) 会统计它，本案例为 4。

COUNT(1) 对每条输入行计算一个非 NULL 常量，也用于计行；COUNT(NULL) 的参数始终为空，所以返回 0。不要把 COUNT(0) 误读为“只数值为 0 的行”。

### AVG 是否应该把缺失值算成零？

```sql
SELECT SUM(bonus) AS known_bonus_total,
       AVG(bonus) AS average_known_bonus,
       AVG(COALESCE(bonus, 0)) AS average_if_missing_is_zero
FROM employees;
```

结果为 **4500、1125、750**。AVG(bonus) 的分母为四个已知奖金值；将 NULL 替换为 0 后，分母变为六人。两者都是可表达的统计口径，应由业务决定，不能为了减少 NULL 随意替换。

### 全 NULL 输入与没有记录

```sql
SELECT COUNT(*) AS employee_count,
       COUNT(bonus) AS known_bonus_count,
       SUM(bonus) AS bonus_total,
       AVG(bonus) AS average_bonus,
       MAX(bonus) AS max_bonus,
       MIN(bonus) AS min_bonus
FROM employees
WHERE id IN (2, 5);
```

结果是 **2、0、NULL、NULL、NULL、NULL**。有两行，不代表 SUM 就会得到 0。

```sql
SELECT COUNT(*) AS employee_count, SUM(bonus) AS bonus_total
FROM employees
WHERE id < 0;
```

不带 GROUP BY 的整体聚合仍返回一行：COUNT 为 0，SUM 为 NULL。若加上 `GROUP BY department`，没有输入就没有部门组，通常返回零行。

`COALESCE(SUM(bonus), 0)` 可以让整体汇总缺失时显示 0，但不能凭空生成一个不存在的部门结果行。需要展示“零员工部门”时，应从部门维度表出发结合外连接，属于后续多表查询内容。

### NULL 作为分组键

```sql
SELECT bonus, COUNT(*) AS employee_count
FROM employees
GROUP BY bonus
ORDER BY bonus;
```

两名奖金缺失员工归入同一个 NULL 组，人数为 2；0、1000、1500、2000 各一组。这是分组对缺失值的处理规则，不表示普通的 `NULL = NULL` 比较会得到 TRUE。

## MySQL 分组查询常见的坑

### ONLY_FULL_GROUP_BY 与非分组字段

```sql
SELECT @@session.sql_mode;
```

MySQL 8.0 / 8.4 默认 SQL 模式包含 ONLY_FULL_GROUP_BY，实际环境可能被修改。它会检查分组结果中非聚合表达式是否具有明确含义。

下面对本表来说是不正确的写法，启用相应模式时会被拒绝：

```sql
SELECT department, name, MAX(monthly_salary)
FROM employees
GROUP BY department;
```

一个部门中可能有多个 name，数据库无法把它自然解释为“最高薪员工姓名”。不要为了让这句能执行就关闭 ONLY_FULL_GROUP_BY。关闭后也不能保证 name 来自最高薪那一行，最后加 ORDER BY 不能修复已经选错的组内字段。

初学时优先遵循“输出分组键与聚合指标”。更准确地说，MySQL 也能识别部分函数依赖，例如按主键 id 分组时，其他同一员工字段可由 id 唯一确定；还存在被 WHERE 限定为单值等规则。因此不是所有没写在 GROUP BY 里的非聚合字段都必然非法。详见 [MySQL 分组处理规则](https://dev.mysql.com/doc/refman/8.0/en/group-by-handling.html)。

ANY_VALUE 可以声明对某表达式值的选择不作确定性要求，但不代表取第一条、最高薪或最早记录，不应当作求组内 Top 1 的快捷方式。

### 组内最高薪不等于只写 MAX

要同时取最高薪及对应员工，可以用 MySQL 8.0 窗口函数：

```sql
WITH ranked_employees AS (
  SELECT id, name, department, monthly_salary,
         DENSE_RANK() OVER (
           PARTITION BY department ORDER BY monthly_salary DESC
         ) AS salary_rank
  FROM employees
)
SELECT id, name, department, monthly_salary
FROM ranked_employees
WHERE salary_rank = 1
ORDER BY department, id;
```

返回李四、王五、孙八、赵六，即各部门最高薪员工并保留并列。若业务只要一个代表，应使用带确定并列规则的 ROW_NUMBER；不要在 DENSE_RANK 的排名键中添加唯一 id 后还期待并列保持同名次。

### 不要把聚合嵌套在同一层

`AVG(SUM(monthly_salary))` 不能直接表达“先算每部门总薪资，再求这些总薪资的平均”。需要分两层：

```sql
WITH department_totals AS (
  SELECT department, SUM(monthly_salary) AS total_salary
  FROM employees
  GROUP BY department
)
SELECT AVG(total_salary) AS average_department_total
FROM department_totals;
```

结果是 25000。它不是员工平均薪资 12500，也不是对部门平均薪资再次简单平均后的结果。

### 条件计数别误用 COUNT

```sql
SELECT COUNT(*) AS employee_count,
       SUM(CASE WHEN city = '杭州' THEN 1 ELSE 0 END) AS hangzhou_count,
       COUNT(CASE WHEN bonus IS NULL THEN 1 END) AS missing_bonus_count
FROM employees;
```

结果为 **6、3、2**。`COUNT(city = '杭州')` 会把 TRUE 的 1 和 FALSE 的 0 都算入，因此本表会得到 6，而非杭州人数。`COUNT(CASE ... ELSE 0 END)` 也有同样陷阱，因为 0 不是 NULL。

字符串分组遵循排序规则，不一定按原始字节区分大小写。关联后重复计数、不同统计粒度混用、误将 LIMIT 当成分组前采样，也都是常见问题。

## 综合案例与性能分析

### 按部门统计已知奖金与缺失率

```sql
SELECT department,
       COUNT(*) AS employee_count,
       COUNT(bonus) AS known_bonus_count,
       COALESCE(SUM(bonus), 0) AS known_bonus_total,
       ROUND(100.0 * (COUNT(*) - COUNT(bonus)) / COUNT(*), 2)
         AS missing_bonus_percent
FROM employees
GROUP BY department
ORDER BY missing_bonus_percent DESC, department;
```

研发部 3 人，已知奖金 1 人、金额 2000，缺失率约 66.67%；产品部金额 1500、市场部金额 1000，两者缺失率为 0。这里的金额是已知奖金合计，不代表缺失奖金已经确认等于 0。

### 一次分组计算多个条件指标

```sql
SELECT department,
       COUNT(*) AS employee_count,
       SUM(CASE WHEN monthly_salary >= 13000 THEN 1 ELSE 0 END)
         AS high_salary_count,
       SUM(CASE WHEN bonus IS NULL THEN 1 ELSE 0 END)
         AS missing_bonus_count
FROM employees
GROUP BY department
HAVING COUNT(*) >= 2
ORDER BY employee_count DESC, department;
```

研发部返回人数 3、高薪人数 1、缺失奖金人数 2；产品部返回 2、2、0。条件聚合保留了其他成员参与组内统计，不能简单将条件移到 WHERE，否则总人数等指标也会变化。

### 索引与统计成本

可以使用已有索引或选择性创建与查询匹配的索引，先 `SHOW INDEX FROM employees` 避免重复。本例可评估：

```sql
CREATE INDEX idx_employees_city_department_salary
  ON employees (city, department, monthly_salary);

EXPLAIN
SELECT department, COUNT(*) AS employee_count,
       SUM(monthly_salary) AS total_salary
FROM employees
WHERE city = '杭州'
GROUP BY department;
```

city 等值过滤后，索引的后续 department 有助于分组访问；所需的月薪也在索引中，存在覆盖访问的可能，但具体采用什么计划由成本决定。六行表不足以推导生产环境的性能收益。

性能分析时看输入行数、过滤选择性、索引覆盖、临时表与额外排序；有合适索引不等于 SUM、COUNT 就能跳过所有记录直接得出结果。按 `SUM(monthly_salary)` 排序也不等于可直接用原始 salary 索引提供总额顺序。

COUNT(*) 在 InnoDB 中通常需要根据当前事务可见记录统计，不是读取一个对所有事务永远正确的常数；COUNT(1) 也不应被当成固定更快的优化口诀。频繁的大范围报表可按需求评估增量汇总表、缓存或分析系统，同时定义更新延迟和统计一致性。

MySQL 8.0.18 起可以用 EXPLAIN ANALYZE 观察实际执行，但它会真正运行查询。性能评估应使用接近实际规模和分布的数据，不能依据本页小表宣称大数据量下一定耗时多少。

## 经典面试题与练习

| 问题 | 答案要点 |
| --- | --- |
| COUNT(*) 会跳过含 NULL 的行吗？ | 不会；COUNT(某列) 才忽略该列为 NULL 的记录 |
| AVG(bonus) 是否等于 SUM(bonus) / COUNT(*)？ | 通常不等，奖金缺失时分母不同 |
| WHERE 能写 COUNT(*) > 1 吗？ | 同层组内聚合筛选应使用 HAVING |
| 关闭 ONLY_FULL_GROUP_BY 能拿到最高薪员工姓名吗？ | 不能保证，须明确组内记录选择规则 |
| GROUP BY 后是否自动排序？ | 不保证，明确写 ORDER BY |
| HAVING 和 WHERE 能任意互换吗？ | 不能，分别改变输入行与输出组 |
| 每部门均薪再求平均，等于全员均薪吗？ | 人数不等时通常不等，需要按人数加权 |
| COUNT(DISTINCT a, b) 包含部分为空的组合吗？ | MySQL 不计入其中任一表达式为 NULL 的组合，需先定义统计口径 |

### 找出至少两人、且最高薪大于最低薪的部门

```sql
SELECT department, COUNT(*) AS employee_count,
       MAX(monthly_salary) - MIN(monthly_salary) AS salary_gap
FROM employees
GROUP BY department
HAVING COUNT(*) >= 2
   AND MAX(monthly_salary) > MIN(monthly_salary)
ORDER BY salary_gap DESC, department;
```

只返回研发部，人数 3、薪资差 3000。产品部虽有两人，但薪资相同，不满足最后的 HAVING 条件。

### 预测空输入的结果

```sql
SELECT COUNT(*), SUM(monthly_salary), AVG(monthly_salary)
FROM employees WHERE id < 0;
```

一行结果：0、NULL、NULL。再为它加上 `GROUP BY department`，结果变为零行。能区分这两种情况，才不会在应用中将“没有组”误当成“一组计数为零”。

## LeetCode MySQL 实战题

以下使用各自题面表结构，与 employees 无关。官方链接用于查看完整题意和测试数据，SQL 是本教程的参考解法，适用于 MySQL 8.0 / 8.4。

| 官方题目 | 主要考点 |
| --- | --- |
| [596：超过 5 名学生的课](https://leetcode.com/problems/classes-with-at-least-5-students/) | GROUP BY、HAVING、包含五人的边界 |
| [182：查找重复的电子邮箱](https://leetcode.com/problems/duplicate-emails/) | 按值分组、重复计数 |
| [1693：每天的领导和合伙人](https://leetcode.com/problems/daily-leads-and-partners/) | 多字段分组、分别 COUNT DISTINCT |
| [1193：每月交易 I](https://leetcode.com/problems/monthly-transactions-i/) | 年月维度、条件计数、条件求和 |

### 超过 5 名学生的课：实际判断至少五人

Courses 表包含 student、class，题面规定两列组合为主键。同一学生不会在同一门课里重复，因此该分组内行数就是选课人数：

```sql
SELECT class
FROM Courses
GROUP BY class
HAVING COUNT(*) >= 5;
```

题目要求“至少五人”，恰好五人的课程也要返回，不能被中文标题误导为 `> 5`。如果实际业务表允许同一学生同一课程出现多行，则需要按业务身份去重计数，不能照搬本题的行数口径。

### 查找重复的电子邮箱：统计次数，不是只去重

Person 表含 id、email，题面保证 email 不为 NULL：

```sql
SELECT email AS Email
FROM Person
GROUP BY email
HAVING COUNT(*) > 1;
```

DISTINCT 只保留不同值，无法单独判定哪些邮箱重复；GROUP BY 加 HAVING 才筛出出现次数超过一次的邮箱。若迁移到允许 NULL 的真实表，要先决定是否将缺失邮箱视为需要报告的“重复”。

### 每天的领导和合伙人：两个指标分别去重

DailySales 包含 date_id、make_name、lead_id、partner_id，允许重复记录。需要按日期和产品名称分别统计不同 lead、partner 数量：

```sql
SELECT date_id, make_name,
       COUNT(DISTINCT lead_id) AS unique_leads,
       COUNT(DISTINCT partner_id) AS unique_partners
FROM DailySales
GROUP BY date_id, make_name;
```

不能将 `COUNT(DISTINCT lead_id, partner_id)` 同时作为两个指标：它统计的是组合数，不是两个字段各自的不同值数量。同一 lead 与多个 partner 组合时，差异尤其明显。

### 每月交易 I：一个分组中统计全部与通过两类指标

Transactions 包含 id、country、state、amount、trans_date，需要按年月和国家汇总交易总数、通过数、总金额和通过金额：

```sql
SELECT DATE_FORMAT(trans_date, '%Y-%m') AS month,
       country,
       COUNT(*) AS trans_count,
       SUM(CASE WHEN state = 'approved' THEN 1 ELSE 0 END)
         AS approved_count,
       SUM(amount) AS trans_total_amount,
       SUM(CASE WHEN state = 'approved' THEN amount ELSE 0 END)
         AS approved_total_amount
FROM Transactions
GROUP BY DATE_FORMAT(trans_date, '%Y-%m'), country;
```

不能先用 WHERE 只保留 approved 再计算全部指标，否则拒绝的交易不会进入 trans_count 与 trans_total_amount。CASE 的 ELSE 0 保证已有分组即便没有通过记录，也能得到通过数和通过金额为 0 的结果。

月份要包含年份，否则不同年份的同一个月份会混在一起。country 若为 NULL，仍按分组规则形成一组，不应擅自过滤。题目展示格式不等于隐含排序要求，需要排序时再明确加 ORDER BY。

### 做题后检查哪些边界？

至少检查恰好达到阈值、重复明细、全 NULL 指标、某类条件完全不出现、不同年份同月这几种情况。先确定一行代表什么、COUNT 在数什么，再判断 WHERE 是否改变了统计范围；这样更容易把题解迁移到业务报表。

上一章：[排序与分页：ORDER BY 和 LIMIT](./mysql-order-pagination.md)。

下一章：[MySQL 常见函数：数据处理与内置函数](./mysql-functions.md)。
