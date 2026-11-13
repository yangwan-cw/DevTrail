---
title: MySQL 子查询：从嵌套查询到复杂数据筛选
icon: database
---

# MySQL 子查询：从嵌套查询到复杂数据筛选

## 为什么需要子查询？它与 JOIN 有什么关系？

查询员工时，有些条件不是预先知道的常量，而是另一次查询的结果：谁的薪资超过公司均薪？哪些员工有已支付订单？哪些部门没有员工？每个部门中，谁比本部门平均薪资高？

子查询就是嵌入另一条 SQL 中的查询。它可以提供一个数值、一组候选值、一行多个值，或一份可继续查询的结果表，让复杂需求在同一条 SQL 中表达。

JOIN 擅长把有关联的记录组合起来；子查询还可以表达“作为条件”“计算一个指标”“判断存在”“先汇总再筛选”。两者有时能互相改写，但需要先保证结果列、重复行、NULL 和无匹配记录的含义一致，不能只凭“能执行”就认为等价。

本章适用于 MySQL 8.0 / 8.4，沿用 [JOIN 章节](./mysql-join.md)的 `devtrail_join_lab`。没有新增业务表，先完成上一章建表与测试数据初始化。标题不带序号。

## 案例数据与阅读约定

```sql
USE devtrail_join_lab;
SELECT id, name, department_id, manager_id, monthly_salary
FROM employees ORDER BY id;
SELECT id, employee_id, amount, status FROM orders ORDER BY id;
```

| employee_id | name | department_id | manager_id | monthly_salary |
| --- | --- | --- | --- | --- |
| 1 | 张三 | 10 | NULL | 12000.00 |
| 2 | 李四 | 10 | 1 | 15000.00 |
| 3 | 王五 | 20 | 1 | 13000.00 |
| 4 | 赵六 | NULL | NULL | 10000.00 |
| 5 | 钱七 | 99 | 1 | 12000.00 |

| order_id | employee_id | amount | status |
| --- | --- | --- | --- |
| 101 | 1 | 100.00 | paid |
| 102 | 1 | 200.00 | unpaid |
| 103 | 2 | 150.00 | paid |
| 104 | 3 | 80.00 | paid |

部门为 10 研发部、20 产品部、30 市场部。99 是练习保留的失效引用，市场部没有员工。五人总薪资 62000，公司均薪为 12400。下文结果均基于这套原始数据，不要混用前面 SELECT 章节的六人案例。

## 子查询基本语法：内层与外层

找出薪资超过公司平均值的员工：

```sql
SELECT e.id, e.name, e.monthly_salary
FROM employees AS e
WHERE e.monthly_salary > (
  SELECT AVG(x.monthly_salary)
  FROM employees AS x
)
ORDER BY e.id;
```

| id | name | monthly_salary |
| --- | --- | --- |
| 2 | 李四 | 15000.00 |
| 3 | 王五 | 13000.00 |

内层查询给出公司均薪 12400，外层用它作为比较值。括号标识嵌套查询，内层末尾不单独写分号，完整语句最后才结束。

可以先单独运行非相关的内层查询检查结果，再组合外层条件。这是调试方法，不表示数据库必须先完整执行内层再顺序执行外层；优化器可能重写、合并或采用其他等价执行方式。

## 子查询分类：返回形状与相关性

| 类型 | 结果形状 | 常见使用方式 |
| --- | --- | --- |
| 标量子查询 | 一列、最多一行；无行时作为 NULL | `salary > (SELECT AVG(...))` |
| 行子查询 | 一行、多个列；行数必须符合使用位置 | `(a, b) = (SELECT x, y ...)` |
| 列子查询 | 一列、可能多行 | `id IN (SELECT employee_id ...)` |
| 表子查询 | 多列、可能多行 | `FROM (SELECT ...) AS t` |

这是便于学习的形状分类，不是四种独立的 SELECT 关键字。还可以按是否引用外层列，分为相关与非相关子查询；返回形状和相关性是两个不同维度。

## WHERE 中的子查询

### 比较另一次查询得到的单值

```sql
SELECT e.id, e.name, e.monthly_salary
FROM employees AS e
WHERE e.monthly_salary >= (
  SELECT x.monthly_salary FROM employees AS x WHERE x.id = 3
)
ORDER BY e.id;
```

内层按主键定位王五，最多一行，得到 13000；外层返回李四、王五。若主键不存在，标量子查询为 NULL，普通大小比较得到 UNKNOWN，不会自动把门槛当成 0。

### 标量位置不能随意接多行

下面故意演示错误，按部门 10 查到两名员工：

```sql
-- 错误示例：内层返回两行，MySQL 报 Subquery returns more than 1 row
SELECT e.id, e.name
FROM employees AS e
WHERE e.monthly_salary > (
  SELECT x.monthly_salary FROM employees AS x WHERE x.department_id = 10
);
```

应先明确要比较的是最高薪、平均薪、任意一个薪资还是所有薪资，再选择聚合、ANY 或 ALL。不要无条件补 LIMIT 1 消除报错，那会改变业务语义；确实要取某个代表时，也要写确定的排序。

## IN 与 NOT IN 子查询

### IN：值是否属于查询结果集

```sql
SELECT e.id, e.name
FROM employees AS e
WHERE e.id IN (
  SELECT o.employee_id FROM orders AS o WHERE o.status = 'paid'
)
ORDER BY e.id;
```

返回张三、李四、王五。子查询将已支付订单的员工编号作为候选集合，外层仍按员工记录输出。一名员工有多笔已支付订单时，候选编号重复不会因此把这条外层员工复制成多行；通常无需为了 IN 语义再加 DISTINCT。

### NOT IN：候选集合含 NULL 时要特别小心

查找没有下属的员工，如果写成：

```sql
SELECT e.id, e.name
FROM employees AS e
WHERE e.id NOT IN (
  SELECT x.manager_id FROM employees AS x
)
ORDER BY e.id;
```

本案例返回零行。manager_id 中有 NULL，张三与非空候选值匹配后为 FALSE，其他员工与候选集合进行 NOT IN 比较时受到 UNKNOWN 影响，也无法通过 WHERE。

这里 e.id 是非空主键，可以先去掉右侧 NULL：

```sql
SELECT e.id, e.name
FROM employees AS e
WHERE e.id NOT IN (
  SELECT x.manager_id
  FROM employees AS x
  WHERE x.manager_id IS NOT NULL
)
ORDER BY e.id;
```

返回 ID 2、3、4、5。注意左值如果也允许 NULL，去掉右侧 NULL 并不意味着自动把左侧 NULL 纳入结果，仍需单独定义业务规则。

“没有某种关联”通常也适合 NOT EXISTS，它能更直接地围绕当前外层记录表达不存在的条件。

## 多列 IN 与行子查询

### 多列组合必须对应，不能拆成独立 IN

找出各个非空部门编号组的最高薪员工：

```sql
SELECT e.id, e.name, e.department_id, e.monthly_salary
FROM employees AS e
WHERE (e.department_id, e.monthly_salary) IN (
  SELECT x.department_id, MAX(x.monthly_salary)
  FROM employees AS x
  WHERE x.department_id IS NOT NULL
  GROUP BY x.department_id
)
ORDER BY e.id;
```

返回李四、王五、钱七，即 ID 2、3、5。这里 99 仍然是一个非空分组编号；若只统计真实部门，还需在查询中关联或检查 departments，而不是假定非空等于有效引用。

每一对必须同时属于同一条子查询结果。不能改成“department_id 在全部部门编号里 AND salary 在全部最高薪里”，那会允许部门与薪资跨行错误组合。同部门最高薪并列时，多列 IN 会保留所有对应员工。

若分组键允许 NULL，普通行相等仍受三值逻辑影响，NULL 部门不会仅因子查询里也有 NULL 就自动相等匹配。需要纳入缺失部门组时，应明确采用 NULL 安全关联等方案。

### 行子查询：一次比较多个值

```sql
SELECT e.id, e.name
FROM employees AS e
WHERE (e.department_id, e.monthly_salary) = (
  SELECT x.department_id, x.monthly_salary
  FROM employees AS x
  WHERE x.id = 2
)
ORDER BY e.id;
```

返回李四。左边两项与右边两列按位置对应；右侧若在这个单行比较位置返回多行，同样会报错。多列 IN 的右侧可以有多行，两种写法的基数要求不同。详见 [MySQL 行子查询](https://dev.mysql.com/doc/refman/8.4/en/row-subqueries.html)。

## EXISTS 与 NOT EXISTS：是否有匹配记录

### EXISTS：有至少一条符合条件的关联

```sql
SELECT e.id, e.name
FROM employees AS e
WHERE EXISTS (
  SELECT 1
  FROM orders AS o
  WHERE o.employee_id = e.id
    AND o.status = 'paid'
)
ORDER BY e.id;
```

返回 ID 1、2、3。子查询引用外层 e.id，对当前员工判断是否存在 paid 订单。EXISTS 关心是否产生行，不关心查询列展示的是 1、某个字段还是 NULL。

```sql
SELECT EXISTS(SELECT NULL) AS exists_a_row,
       EXISTS(SELECT 1 WHERE FALSE) AS exists_no_row;
```

结果为 1、0。SELECT NULL 仍然返回一行，不等于零行。

### NOT EXISTS：没有下属，或没有订单

```sql
SELECT e.id, e.name
FROM employees AS e
WHERE NOT EXISTS (
  SELECT 1 FROM employees AS x WHERE x.manager_id = e.id
)
ORDER BY e.id;
```

返回 ID 2、3、4、5。manager_id 为 NULL 的记录不会与非空 e.id 匹配，也不会像右侧含 NULL 的 NOT IN 那样让整组候选判断变成 UNKNOWN。

```sql
SELECT e.id, e.name
FROM employees AS e
WHERE NOT EXISTS (
  SELECT 1 FROM orders AS o WHERE o.employee_id = e.id
)
ORDER BY e.id;
```

返回赵六、钱七。注意相关条件不能漏写：如果子查询完全不引用 e.id，“orders 中是否有任意订单”就会变成对所有外层员工相同的判断。

### EXISTS 配合整体聚合的陷阱

```sql
SELECT EXISTS(
  SELECT COUNT(*) FROM orders WHERE employee_id = 999
) AS aggregate_still_has_a_row;
```

结果是 1，不是 0。没有 GROUP BY 的整体 COUNT 即使输入为空，也会返回一行计数 0，EXISTS 只看这行是否存在。只判断有无订单时直接 SELECT 1 并写条件即可，不要在 EXISTS 中无必要地改成 COUNT(*)。

## ANY、SOME、ALL：与一组值比较

| 写法 | 含义 |
| --- | --- |
| `x > ANY (子查询)` | 至少有一个比较为 TRUE |
| `x > SOME (子查询)` | SOME 是 ANY 的同义形式 |
| `x > ALL (子查询)` | 与全部返回值的比较都必须为 TRUE |
| `x = ANY (子查询)` | 对单列形式可表达 IN 语义 |
| `x <> ALL (子查询)` | 对单列形式可表达 NOT IN 语义 |

注意 `<> ANY` 不是 NOT IN：只要有一个候选值不同就可以为真，而 NOT IN 要求不同于全部候选值。

```sql
SELECT e.id, e.name, e.monthly_salary
FROM employees AS e
WHERE e.monthly_salary > ANY (
  SELECT x.monthly_salary FROM employees AS x WHERE x.department_id = 10
)
ORDER BY e.id;
```

研发部薪资是 12000、15000，至少高于其中一个即满足，返回李四、王五。改成 `> ALL` 时没有人超过 15000，因此无结果。

### 空集合与 NULL 的规则不能省略

下表固定左值为 13000，UNKNOWN 在 MySQL 结果中通常显示为 NULL：

| 子查询返回的值 | `13000 > ANY (...)` | `13000 > ALL (...)` |
| --- | --- | --- |
| 12000、15000 | TRUE | FALSE |
| 12000、NULL | TRUE | UNKNOWN |
| 15000、NULL | UNKNOWN | FALSE |
| 只有 NULL | UNKNOWN | UNKNOWN |
| 零行 | FALSE | TRUE |

ANY 遇到一个 TRUE 就成立；没有 TRUE、但含未知比较时为 UNKNOWN。ALL 遇到一个 FALSE 就失败；没有 FALSE、但含未知比较时为 UNKNOWN。

```sql
SELECT
  13000 > ANY (
    SELECT monthly_salary FROM employees WHERE id < 0
  ) AS any_empty,
  13000 > ALL (
    SELECT monthly_salary FROM employees WHERE id < 0
  ) AS all_empty;
```

结果为 0、1。只有在候选集合**非空且相应比较不受 NULL 干扰**等条件满足时，才可把 `> ANY` 简化理解成大于最小值、`> ALL` 理解成大于最大值。

空集合的 `> ALL` 为 TRUE，但空输入的 MAX 返回一行 NULL，`> (SELECT MAX(...))` 就是 UNKNOWN。盲目将 ALL 改成 MAX 会改变结果。参见 [ANY / SOME](https://dev.mysql.com/doc/refman/8.0/en/any-in-some-subqueries.html) 与 [ALL 官方说明](https://dev.mysql.com/doc/refman/8.4/en/all-subqueries.html)。

## 相关子查询与非相关子查询

### 非相关：子查询不引用外层记录

公司均薪示例的内层只查询 employees，不依赖当前 e，能单独运行并得到相同结果。逻辑上为所有员工提供同一个比较门槛。

### 相关：子查询引用当前外层行

查询薪资高于自己部门平均值的员工：

```sql
SELECT e.id, e.name, e.department_id, e.monthly_salary
FROM employees AS e
WHERE e.monthly_salary > (
  SELECT AVG(x.monthly_salary)
  FROM employees AS x
  WHERE x.department_id = e.department_id
)
ORDER BY e.id;
```

研发部均薪 13500，李四达标；产品部只有王五、99 组只有钱七，都等于各自均薪而不达标，最终只返回李四。赵六部门为 NULL，普通等号无法匹配 NULL 组，内层均值为 NULL，也不通过筛选。

若业务明确把所有“未分配部门”视为一组，可以在内层使用 `x.department_id <=> e.department_id`；这与把 NULL 直接当作合法部门是两个不同决定。

相关性描述 SQL 的依赖关系，不是性能结论。不能断言“每行必然重新全表执行一次子查询”；MySQL 可在适用条件下进行相关子查询转换、半连接或物化等优化。也不能反过来假定优化器必然消除全部重复计算，应检查真实计划。

## SELECT 中的子查询：生成结果列

```sql
SELECT e.id, e.name,
       (SELECT d.name FROM departments AS d
        WHERE d.id = e.department_id) AS department_name,
       (SELECT COUNT(*) FROM orders AS o
        WHERE o.employee_id = e.id) AS order_count,
       (SELECT SUM(o.amount) FROM orders AS o
        WHERE o.employee_id = e.id) AS order_total
FROM employees AS e
ORDER BY e.id;
```

| id | name | department_name | order_count | order_total |
| --- | --- | --- | --- | --- |
| 1 | 张三 | 研发部 | 2 | 300.00 |
| 2 | 李四 | 研发部 | 1 | 150.00 |
| 3 | 王五 | 产品部 | 1 | 80.00 |
| 4 | 赵六 | NULL | 0 | NULL |
| 5 | 钱七 | NULL | 0 | NULL |

部门子查询通过主键最多匹配一行；没有匹配就输出 NULL。COUNT 整体聚合返回一行 0，SUM 无输入时返回一行 NULL。需要显示为零时可以在外面包 COALESCE，但先明确金额统计口径。

同一个子查询表达式可以影响输出类型与可空性；它不是自动向表中增加一个字段。如果需要多个订单指标，预聚合后一次 JOIN 往往更便于维护，不宜无分析地为每个结果列再写一个相近相关子查询。

## FROM 中的子查询：派生表

先按员工汇总订单，再筛总额至少 150 的统计记录：

```sql
SELECT s.employee_id, s.order_count, s.order_total
FROM (
  SELECT o.employee_id,
         COUNT(*) AS order_count,
         SUM(o.amount) AS order_total
  FROM orders AS o
  GROUP BY o.employee_id
) AS s
WHERE s.order_total >= 150
ORDER BY s.employee_id;
```

返回张三对应的 `(1, 2, 300)`、李四对应的 `(2, 1, 150)`。FROM 里的子查询称为派生表，需要起表别名；AS 可选，但别名不能省掉。外层只能引用内层暴露的列，不能继续直接写已经不在当前作用域中的 o.amount。

派生表是逻辑查询结果，不是手动创建的永久表，也不保证一定物化成磁盘临时表；优化器可能合并或物化。内层排序也不自动保证外层最终顺序，应在需要顺序的最外层写 ORDER BY。

普通派生表不能随意引用同一个 FROM 中左侧表的列；MySQL 8.0.14 起的 LATERAL 为相关派生表提供特定语法与限制，不能只把 WHERE 相关子查询移动到 FROM 而保持原样。详见 [派生表](https://dev.mysql.com/doc/refman/8.0/en/derived-tables.html)与 [LATERAL](https://dev.mysql.com/doc/refman/8.0/en/lateral-derived-tables.html)。

## HAVING 中的子查询：筛选聚合后的组

找出部门编号非空、且组内均薪高于公司整体均薪的组：

```sql
SELECT e.department_id,
       COUNT(*) AS employee_count,
       AVG(e.monthly_salary) AS average_salary
FROM employees AS e
WHERE e.department_id IS NOT NULL
GROUP BY e.department_id
HAVING AVG(e.monthly_salary) > (
  SELECT AVG(x.monthly_salary) FROM employees AS x
)
ORDER BY e.department_id;
```

返回部门 10（2 人，均薪 13500）与 20（1 人，均薪 13000）。外层 WHERE 不会自动作用到子查询，右侧公司均薪仍基于五名员工，为 12400。

若需求是“非空部门员工的整体均薪”，应在内层也明确加筛选条件，不能以为同表名就会共享所有过滤规则。HAVING 比较的是组内均薪，而非用 WHERE 先删掉低薪员工再求平均。

## 子查询与 JOIN：结果语义优先

| 需求 | 常见表达 | 改写时要核对 |
| --- | --- | --- |
| 展示员工与部门列 | JOIN 或单值 SELECT 子查询 | 无匹配是否保留；右侧是否唯一 |
| 员工是否有订单 | EXISTS、IN | 是否只要存在，不需要复制订单明细 |
| 员工没有订单 | NOT EXISTS、LEFT JOIN 后判断非空键 | NULL、反向筛选语义 |
| 每员工多个统计指标 | 子查询预聚合后 JOIN、CTE | 每份结果是否一员工一行 |
| 与全局汇总值比较 | 标量子查询、CTE 后比较 | 标量基数、空输入和 NULL |

```sql
-- 每张订单形成一个配对，张三在本例出现两行
SELECT e.id, e.name
FROM employees AS e
JOIN orders AS o ON o.employee_id = e.id
ORDER BY e.id, o.id;
```

```sql
-- 每名有订单的员工最多输出一次，不受其订单条数影响
SELECT e.id, e.name
FROM employees AS e
WHERE EXISTS (
  SELECT 1 FROM orders AS o WHERE o.employee_id = e.id
)
ORDER BY e.id;
```

第一条四行，第二条三行。JOIN 后 DISTINCT 有时能表达相同的员工身份集合，但如果只输出 name，同名的不同员工可能被合并；要围绕真实身份而非展示文本去重。

如果单值子查询没有部门匹配时保留员工及 NULL，直接改 INNER JOIN 会丢失这名员工，应评估 LEFT JOIN。右表非唯一时，LEFT JOIN 又会增加明细行，而原标量子查询可能应报多行错误，仍不是无条件等价。

性能没有“JOIN 永远快”或“EXISTS 永远快”的结论。MySQL 可以把符合条件的 IN / EXISTS 转换为半连接策略，NOT EXISTS 等也可能进行反连接转换；涉及 NULL、聚合、LIMIT 等时有具体适用限制。参考 [半连接与反连接优化](https://dev.mysql.com/doc/refman/8.4/en/semijoins-antijoins.html)。

## CTE：使用 WITH 组织复杂查询

MySQL 8.0 支持公共表表达式（Common Table Expression）。它为一份查询结果命名，在同一条语句内可被后续部分引用，能减少重复嵌套并让统计步骤更清楚。

```sql
WITH company_stats AS (
  SELECT AVG(monthly_salary) AS average_salary FROM employees
), paid_order_stats AS (
  SELECT employee_id, COUNT(*) AS paid_order_count,
         SUM(amount) AS paid_order_total
  FROM orders
  WHERE status = 'paid'
  GROUP BY employee_id
)
SELECT e.id, e.name, e.monthly_salary,
       p.paid_order_count, p.paid_order_total
FROM employees AS e
JOIN paid_order_stats AS p ON p.employee_id = e.id
CROSS JOIN company_stats AS c
WHERE e.monthly_salary > c.average_salary
ORDER BY p.paid_order_total DESC, e.id;
```

返回李四（1 单、150）、王五（1 单、80）。company_stats 是整体平均的一行结果，因此 CROSS JOIN 在这里用于向每名候选员工附加同一个门槛，不是失控的明细笛卡尔积。

CTE 只对当前语句有效，不是会话变量或永久临时表；同条语句中的后续 CTE 可以引用前面已定义的 CTE。是否物化、是否合并由规则和优化器决定，写 WITH 本身不承诺提速。

### 递归 CTE：沿经理关系展开层级

```sql
WITH RECURSIVE employee_tree AS (
  SELECT id, name, manager_id, 0 AS depth
  FROM employees
  WHERE manager_id IS NULL

  UNION ALL

  SELECT e.id, e.name, e.manager_id, t.depth + 1
  FROM employees AS e
  JOIN employee_tree AS t ON e.manager_id = t.id
  WHERE t.depth < 10
)
SELECT id, name, manager_id, depth
FROM employee_tree
ORDER BY depth, id;
```

根节点为张三与赵六（depth 0），李四、王五、钱七为 depth 1。depth 上限是本例的显式保护，不等于完整的循环引用检测；真实组织结构还要处理脏数据、缺失根节点和循环，MySQL 也有递归深度限制。

递归 CTE 不是解决普通存在判断的必要工具。先掌握非递归 WITH，再根据层级、日期序列等需求扩展。语法与限制见 [WITH 官方文档](https://dev.mysql.com/doc/refman/8.0/en/with.html)。

## 子查询常见的坑

| 问题 | 典型后果 | 处理思路 |
| --- | --- | --- |
| 标量子查询返回多行 | 执行报错 | 明确唯一约束、聚合含义或改用集合比较 |
| 标量子查询返回零行 | 得到 NULL，普通比较不通过 | 按业务决定是否补值，不能默认零 |
| NOT IN 的结果含 NULL | 原本想保留的候选也被过滤 | 明确两侧空值口径，考虑 NOT EXISTS |
| EXISTS 中无分组 COUNT | COUNT 返回一行，存在判断恒为真 | 直接 SELECT 1 加匹配条件 |
| 多列 IN 被拆成两个独立 IN | 组合关系丢失，错误纳入记录 | 按同一行的多列组合比较 |
| 漏写相关条件 | 对所有员工使用同一个“是否存在”结果 | 内外层别名明确、逐项核对关联 |
| 混淆内外层筛选 | 公司均薪、部门均薪口径改变 | 明确每个查询块的输入范围 |
| JOIN 改写引入扇出 | 员工复制、总额翻倍 | 明确粒度，按身份存在判断或预聚合 |
| 任意 LIMIT 1 | 报错消失但取值不符合需求 | 写明确的代表选择规则和唯一排序 |
| 假定嵌套就是多次全表扫描 | 依据外观而非计划优化 | 使用 EXPLAIN 核对实际转换与访问方式 |

MySQL 对某些子查询形态有语法限制，例如 IN / ALL / ANY / SOME 直接结合 LIMIT 的特定形式不能照搬其他数据库写法。需要 Top N 候选集时可评估派生表或 CTE 的合法表达，但仍应确认结果语义与实际版本。

UPDATE / DELETE 读取正在修改的目标表也有特定限制与允许的改写方式，不能从 SELECT 示例直接推断所有写语句都能原样嵌套。不要只为绕过限制就叠一层派生表并假定一定安全，合并与物化行为也需要核对。参见 [子查询限制](https://dev.mysql.com/doc/refman/8.4/en/subquery-restrictions.html)。

## 综合案例与性能分析

### 找出合法部门中高于本部门均薪、且有已支付订单的员工

```sql
SELECT e.id, e.name, e.department_id, e.monthly_salary
FROM employees AS e
WHERE EXISTS (
  SELECT 1 FROM departments AS d WHERE d.id = e.department_id
)
AND e.monthly_salary > (
  SELECT AVG(x.monthly_salary)
  FROM employees AS x
  WHERE x.department_id = e.department_id
)
AND EXISTS (
  SELECT 1 FROM orders AS o
  WHERE o.employee_id = e.id AND o.status = 'paid'
)
ORDER BY e.id;
```

最终只返回李四。三个条件分别说明“部门有效”“相对同部门达标”“存在已支付订单”，没有在明细 JOIN 后额外制造重复员工。

### 用预聚合改写部门均薪门槛

```sql
WITH department_stats AS (
  SELECT department_id, AVG(monthly_salary) AS average_salary
  FROM employees
  GROUP BY department_id
)
SELECT e.id, e.name, e.monthly_salary
FROM employees AS e
JOIN departments AS d ON d.id = e.department_id
JOIN department_stats AS s ON s.department_id = e.department_id
WHERE e.monthly_salary > s.average_salary
  AND EXISTS (
    SELECT 1 FROM orders AS o
    WHERE o.employee_id = e.id AND o.status = 'paid'
  )
ORDER BY e.id;
```

本例与上一条结果一致。每个部门统计一次的表达更直观，但不是保证实际性能必然优于优化后的相关子查询。改写时还要核对 NULL 部门的匹配规则与统计输入范围，本例用有效部门 INNER JOIN 排除了无效或未分配情况。

### 执行计划应该看什么？

```sql
EXPLAIN FORMAT=TREE
SELECT e.id, e.name
FROM employees AS e
WHERE EXISTS (
  SELECT 1 FROM orders AS o
  WHERE o.employee_id = e.id AND o.status = 'paid'
);
```

重点看相关匹配能否利用 orders(employee_id, status) 这样的索引、输入行数、重复循环和是否使用半连接或物化。不要根据“子查询写在括号里”就认定执行顺序，也不要因六行以内的小表选扫描就判断索引没有作用。

MySQL 8.0.18 起可用 EXPLAIN ANALYZE 观察实际执行，但会真实运行查询；8.0.24 起一些相关标量子查询具备特定的派生表转换能力，受优化开关和适用规则限制，并不表示任意相关 SQL 都会转换。总体参考 [子查询优化](https://dev.mysql.com/doc/refman/8.4/en/subquery-optimization.html)。

## 经典面试题与练习

### EXISTS 的 SELECT 1 比 SELECT * 一定更快吗？

普通存在判断重点是有没有行，不是输出列表的文本。SELECT 1 常用于明确意图，但不能只凭 1 或星号宣布固定性能差异。包含聚合、HAVING 等结构时仍需单独理解是否会产生行。

### NOT EXISTS 与 NOT IN 一定等价吗？

不一定，尤其当候选列或外层值含 NULL 时。先比较真值语义，再看能否改写。右侧去除 NULL 也不能自动解决所有左侧 NULL 的业务要求。

### 子查询为空和返回 NULL 是一回事吗？

标量使用位置会把零行表示成 NULL，但集合运算仍区分空集合与含一个 NULL 的集合。例如 `> ALL (空集合)` 为 TRUE，`> ALL (只有 NULL)` 为 UNKNOWN。

### 怎样查询“参与了所有项目”的员工？

```sql
SELECT e.id, e.name
FROM employees AS e
WHERE NOT EXISTS (
  SELECT 1
  FROM projects AS p
  WHERE NOT EXISTS (
    SELECT 1 FROM employee_projects AS ep
    WHERE ep.employee_id = e.id AND ep.project_id = p.id
  )
)
ORDER BY e.id;
```

含义是“不存在一个该员工没有参与的项目”。本例只有张三同时参与官网与数据平台，结果为 ID 1。

若 projects 为空，双层 NOT EXISTS 对所有员工成立，这是“所有项目”在空集合上的逻辑结果。若业务要求至少存在一个项目，还应额外判断项目集合非空，不能把边界留给猜测。

### 查询金额高于本人订单均值的订单

```sql
SELECT o.id, o.employee_id, o.amount
FROM orders AS o
WHERE o.amount > (
  SELECT AVG(x.amount)
  FROM orders AS x
  WHERE x.employee_id = o.employee_id
)
ORDER BY o.id;
```

只有订单 102：张三两单平均为 150，200 大于该均值；其他员工各只有一单，与均值相同，不通过严格大于条件。

### 预测 ANY / ALL 的结果

```sql
SELECT 13000 <> ANY (
  SELECT monthly_salary FROM employees WHERE department_id = 10
) AS differs_from_at_least_one,
13000 <> ALL (
  SELECT monthly_salary FROM employees WHERE department_id = 10
) AS differs_from_every_value;
```

本例两列均为 1。若左值改成 12000，第一列仍为 1，因为存在 15000 与它不同；第二列变成 0，因为存在 12000 与它相同。由此可见 `<> ANY` 不能充当 NOT IN。

建议练习时分别检查：内层零行、一行、多行、重复值、NULL 和并列最高值。对每一次 JOIN / 子查询改写，至少核对外层身份集合、重复行数量和缺失值处理，不要只看某一份样例结果“差不多”。

上一章：[MySQL 连接查询：JOIN 与多表关联](./mysql-join.md)。

下一章：[MySQL 事务：ACID、并发问题与事务隔离机制](./mysql-transactions.md)。
