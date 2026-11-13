---
title: MySQL 排序与分页查询：ORDER BY 和 LIMIT
icon: database
---

# MySQL 排序与分页查询：ORDER BY 和 LIMIT

## 排序查询为什么存在？

员工列表要按薪资高低展示，动态列表要按发布时间展示，后台表格要分成若干页。WHERE 解决“哪些记录符合条件”，ORDER BY 解决“按什么顺序展示”，LIMIT 解决“本次最多返回多少行、跳过多少行”。

**没有 ORDER BY 的查询不保证结果顺序。** 即使某次执行恰好按主键或插入顺序返回，换一个索引、执行计划或增加 LIMIT，都可能改变顺序。不能将这次观察到的顺序作为接口约定，GROUP BY 也不能代替显式排序。

本章基础语法适用于 MySQL 8.0 / 8.4，窗口函数、降序索引等使用 MySQL 8.0 及以上能力。继续使用 [SELECT 章节](./mysql-select.md)初始化的六名员工；练习输出基于原始数据，标题不加序号。

## 案例数据与准备

```sql
USE devtrail_select_lab;
SELECT id, name, monthly_salary, bonus, hired_on
FROM employees
ORDER BY id;
```

| id | name | monthly_salary | bonus | hired_on |
| --- | --- | --- | --- | --- |
| 1 | 张三 | 12000.00 | 2000.00 | 2024-03-15 |
| 2 | 李四 | 15000.00 | NULL | 2023-07-01 |
| 3 | 王五 | 13000.00 | 0.00 | 2025-01-10 |
| 4 | 赵六 | 10000.00 | 1000.00 | 2024-09-20 |
| 5 | 钱七 | 12000.00 | NULL | 2025-06-01 |
| 6 | 孙八 | 13000.00 | 1500.00 | 2023-11-08 |

本表故意存在相同月薪和 NULL 奖金，便于观察并列排序与空值。未初始化时先回到 SELECT 章节执行建表和测试数据脚本，不要直接操作其他业务库。

## ORDER BY 基本语法：ASC 与 DESC

```sql
SELECT id, name, monthly_salary
FROM employees
ORDER BY monthly_salary ASC;
```

ASC 表示升序，数值从小到大、日期从早到晚；DESC 表示降序，方向相反。不写方向时默认为 ASC。

```sql
SELECT id, name, monthly_salary
FROM employees
ORDER BY monthly_salary DESC;
```

这会先返回月薪 15000 的李四，再返回月薪 13000、12000、10000 的员工。但单独按月薪排序时，王五与孙八的相对顺序尚未确定，张三与钱七也是如此。

字符串按字段的排序规则排序，不一定是用户直觉中的拼音或原始字节顺序。数字若错误地存成字符串，也可能按字符规则排出 `'10'` 在 `'2'` 前面的结果，应从类型设计解决，而非盲目在查询中转换。

ORDER BY 位于 WHERE 之后、LIMIT 之前：

```sql
SELECT id, name, monthly_salary
FROM employees
WHERE city = '杭州'
ORDER BY monthly_salary DESC, id ASC
LIMIT 3;
```

字段别名可以用于 ORDER BY，例如 `ORDER BY annual_salary DESC`；单引号 `'annual_salary'` 是字符串常量，不能作为这个别名的引用。不要用 `ORDER BY 2` 依赖输出列位置，调整 SELECT 列表后含义容易改变。

## 多字段排序：第一字段相同时再比较第二字段

```sql
SELECT id, name, monthly_salary
FROM employees
ORDER BY monthly_salary DESC, id ASC;
```

| id | name | monthly_salary |
| --- | --- | --- |
| 2 | 李四 | 15000.00 |
| 3 | 王五 | 13000.00 |
| 6 | 孙八 | 13000.00 |
| 1 | 张三 | 12000.00 |
| 5 | 钱七 | 12000.00 |
| 4 | 赵六 | 10000.00 |

先按月薪降序，月薪相同再按 id 升序。第二字段不会把第一字段排好的分组重新全部打乱，只用于比较并列行。

每个字段的方向单独指定。`ORDER BY monthly_salary, id DESC` 表示月薪默认升序、id 降序，不是两个字段都降序。

**分页通常需要一个完整、唯一的排序组合。** 本例 id 是主键，加入后，相同数据集合中的相对顺序就确定了。若排序列表仍可能全部相同，则并列行的相对顺序依然不受保证。

## NULL 值的排序规则

MySQL 默认把 NULL 排在非 NULL 值之前，因此 ASC 时 NULL 在前，DESC 时 NULL 在后。

```sql
SELECT id, name, bonus
FROM employees
ORDER BY bonus ASC, id ASC;
```

ID 顺序为 **2、5、3、4、6、1**：先是两条 NULL，再是 0、1000、1500、2000。改成 `ORDER BY bonus DESC, id ASC`，顺序为 **1、6、4、3、2、5**。

### 升序，但把 NULL 放最后

MySQL 8.0 / 8.4 不使用某些数据库提供的 `NULLS LAST` 语法，可以明确增加排序表达式：

```sql
SELECT id, name, bonus
FROM employees
ORDER BY (bonus IS NULL) ASC, bonus ASC, id ASC;
```

`bonus IS NULL` 对普通值返回 0，对 NULL 返回 1。先排这个表达式，非 NULL 就排在前面；随后再按奖金和 id 排序。最终 ID 为 **3、4、6、1、2、5**。

不要简单用 `COALESCE(bonus, 0)` 代替这个需求：它会在排序时把 NULL 和实际的零奖金合并成同一组。表达式排序也可能需要额外排序，是否值得为它设计专门索引，应结合真实查询频率评估。NULL 规则见 [MySQL NULL 教程](https://dev.mysql.com/doc/refman/8.0/en/working-with-null.html)。

## LIMIT 基本语法：限制返回记录数量

```sql
SELECT id, name, monthly_salary
FROM employees
ORDER BY monthly_salary DESC, id ASC
LIMIT 3;
```

返回李四、王五、孙八，ID 为 2、3、6。LIMIT 只限制行数，不限制列数；没有足够记录时返回现有行，不会补齐。LIMIT 0 返回零行。

“最高薪的三名员工”和“最高三个不同薪资档位”不是同一个问题：

```sql
SELECT DISTINCT monthly_salary
FROM employees
ORDER BY monthly_salary DESC
LIMIT 3;
```

后者返回 15000、13000、12000，不能把两个查询互换。多个并列员工是否全部保留，应先由业务定义，LIMIT 3 本身不会自动扩展并列人数。

## LIMIT 与 OFFSET：偏移量与分页计算

```sql
SELECT id, name
FROM employees
ORDER BY id ASC
LIMIT 2 OFFSET 2;
```

跳过前两行，再最多取两行，返回 ID 3、4。MySQL 另一种写法是：

```sql
SELECT id, name
FROM employees
ORDER BY id ASC
LIMIT 2, 2;
```

| 写法 | 第一个数字 | 第二个数字 |
| --- | --- | --- |
| `LIMIT 行数 OFFSET 偏移量` | 取多少行 | 跳过多少行 |
| `LIMIT 偏移量, 行数` | 跳过多少行 | 取多少行 |

页码从 1 开始时，应用计算 `offset = (page - 1) × page_size`。例如每页两条：第一页偏移 0，第二页偏移 2，第三页偏移 4。不要把中文公式或任意算术表达式直接写进普通 LIMIT 参数；先在应用算好，再通过驱动绑定整数。

接口应检查页码至少为 1、每页条数是允许范围内的正整数，并设置项目自己的最大 page_size。动态排序字段和方向从允许列表选择，不能把用户输入直接拼接进 ORDER BY；列名、ASC 和 DESC 通常不能用值参数占位符直接替代。

## LIMIT 常见的坑

| 写法或场景 | 问题 | 处理方式 |
| --- | --- | --- |
| 只写 LIMIT，不写 ORDER BY | 不知道本次会拿到哪几行 | 明确排序规则 |
| 只按可能重复的月薪排序 | 分页边界可能切在并列行中 | 加唯一 id 打破并列 |
| 误读两个数字 | 跳过数量和返回数量颠倒 | 统一团队写法，校验页码计算 |
| offset 大于或等于结果总行数 | 返回空结果，不是自动回到最后一页 | 接口明确返回空页或按约定处理 |
| page_size 为 0 | 返回空结果 | 在应用校验参数 |
| 误以为 LIMIT 10 只处理 10 行 | 筛选、排序、偏移可能处理更多行 | 看执行计划与实际耗时 |

即使当前测试一直返回同样的并列顺序，也不说明不唯一的排序具有保证。LIMIT 还可能使优化器选择不同计划，相关行为见 [MySQL LIMIT 优化说明](https://dev.mysql.com/doc/refman/8.0/en/limit-optimization.html)。

## 分页查询的坑：深分页、重复与遗漏

### 深分页为什么慢？

```sql
SELECT id, name, monthly_salary
FROM employees
ORDER BY monthly_salary DESC, id ASC
LIMIT 20 OFFSET 1000000;
```

本案例只有六行，这条语句返回空结果，用于说明写法；不能把它当成百万级性能实验。

在真实大表中，即使有合适的有序索引，偏移查询也通常需要遍历并丢弃前面的很多匹配记录，而不是瞬间跳到“第 1000001 条结果”。如果还需要排序或频繁回表，代价会更高。

OFFSET 对应的是**当前条件和排序结果中的位置**，不是主键值。不能把 `OFFSET 1000000` 直接改成 `WHERE id > 1000000` 就宣称结果完全等价：ID 可能有空缺，也可能先经过其他条件筛选。

### 唯一排序也挡不住跨请求的数据变化

假设按 id 升序，每页两条，第一次取到 `[1, 2]`。如果第二次请求前 id 为 1 的记录被删除，当前列表变成 `[2, 3, 4, 5, 6]`。第二页跳过两条后返回 `[4, 5]`，id 为 3 的记录被漏掉。

倒序信息流若在顶部插入新记录，下一次 OFFSET 请求可能再次碰到上页末尾的记录，产生重复。排序字段变化也可能使记录从一页移到另一页。

因此要区分：**唯一排序解决相同数据集合下的并列不确定性；数据快照或游标策略处理跨请求的数据变化问题。** 它们不是同一个保证。

### 游标分页：从上一页末尾继续

按主键升序读取时，第一页：

```sql
SELECT id, name FROM employees
ORDER BY id ASC
LIMIT 2;
```

取到 ID 1、2 后，下次携带最后一个 id：

```sql
SELECT id, name FROM employees
WHERE id > 2
ORDER BY id ASC
LIMIT 2;
```

返回 ID 3、4。这里的 2 是上一页实际得到的末尾 ID，不是拿页码计算出来的阈值。适用于“下一页”“加载更多”和分批扫描，不能直接支持任意跳转到第几页。

### 多字段游标要带上完整排序键

按“月薪降序、id 升序”，第一页取两条得到 ID 2、3，最后一行的排序键为 `(13000, 3)`。下一页应写：

```sql
SELECT id, name, monthly_salary
FROM employees
WHERE monthly_salary < 13000
   OR (monthly_salary = 13000 AND id > 3)
ORDER BY monthly_salary DESC, id ASC
LIMIT 2;
```

返回 ID 6、1。只写 `monthly_salary < 13000` 会漏掉同薪的 ID 6；只写 `id > 3` 也不符合整个薪资排序。

如果还有部门等条件，需要把游标的 OR 组合括起来后再与业务条件 AND。排序列包含 NULL 时，游标条件还需匹配自定义 NULL 排序规则，不能直接照抄这个非空月薪示例。

游标分页减少对前面位置变化的依赖，但不自动提供固定快照。若已有记录的薪资在翻页中改变，它仍可能移动到游标另一侧。严格一致的报表或导出可根据需求采用同一事务的一致性快照、固定结果集等方案；长事务也会带来资源成本，不宜为普通网页无限期保持。

## 排序与分页的性能：索引、Filesort 与回表

### 有序索引如何提供帮助？

可选练习索引如下，重复练习时先用 SHOW INDEX 检查是否已存在：

```sql
CREATE INDEX idx_employees_salary_id
  ON employees (monthly_salary DESC, id ASC);

CREATE INDEX idx_employees_department_salary_id
  ON employees (department, monthly_salary DESC, id ASC);
```

MySQL 8.0 的 InnoDB 支持真正的降序索引。索引方向和列顺序与查询匹配时，可以让引擎按所需顺序访问结果，减少额外排序的机会；全部方向反转时也可能反向扫描。混合升降序需要特别关注索引方向，不能假定任何组合都能由同一个索引满足。

```sql
EXPLAIN
SELECT id, monthly_salary
FROM employees
WHERE department = '研发部'
ORDER BY monthly_salary DESC, id ASC
LIMIT 2;
```

department 为等值条件时，第二个索引中该部门的后续键可按月薪及 id 有序访问。是否实际采用仍由优化器按成本判断，六行小表可能选全表扫描；不要把某次计划当成所有数据规模的固定输出。

### Filesort 不等于一定写磁盘

当无法或未选择直接通过索引满足排序时，MySQL 可能执行额外排序，EXPLAIN 中常显示 `Using filesort`。它是排序算法路径的名称，可能在内存完成，也可能因数据量和内存预算使用临时磁盘文件。

`Using filesort` 不是看到就必须消灭的错误：小结果集排序可能比为了排序而扫描大量索引记录更便宜。反过来，没有 filesort 也不意味着扫描量很小。优化时同时看筛选量、排序量、回表量和实际耗时。详见 [ORDER BY 优化文档](https://dev.mysql.com/doc/refman/8.0/en/order-by-optimization.html)。

### 回表与覆盖索引

InnoDB 普通二级索引记录包含索引键和主键。如果查询所需字段不全在索引中，通常还要按主键读取聚簇索引中的完整记录，这就是常说的回表。

例如 salary_id 索引可以覆盖只取 id、monthly_salary 的某些查询；如果还要 name、email，就可能需要额外读取。`Using index` 通常表示覆盖索引访问，不能与 `Using index condition`（索引条件下推）混为一谈。

不要为覆盖任意 SELECT * 而把所有列塞入索引，索引会增加存储和写入成本。深分页也不能仅靠“加一个索引”保证低延迟。

### 延迟关联：先确定本页 ID，再读取详情

必须支持较大偏移量时，可以评估先从较窄的覆盖索引取目标行，再关联详情：

```sql
SELECT e.id, e.name, e.monthly_salary, e.email
FROM employees AS e
JOIN (
  SELECT id, monthly_salary
  FROM employees
  ORDER BY monthly_salary DESC, id ASC
  LIMIT 20 OFFSET 1000000
) AS page ON page.id = e.id
ORDER BY page.monthly_salary DESC, page.id ASC;
```

这条查询在本案例仍返回空结果。它的目的在于让前面的跳过阶段尽量少读宽行，**不是消除百万行的偏移扫描**。内层排序不会自动保证外层结果顺序，因此外层仍显式 ORDER BY。收益需看实际计划和数据规模。

### 百万级分页该怎样评估？

| 需求 | 可以先评估的方案 | 主要限制 |
| --- | --- | --- |
| 小规模后台、需要跳页 | 有唯一排序的 OFFSET 分页 | 页数大时扫描成本增长 |
| 加载更多、连续浏览 | 联合排序键游标分页 | 不能直接随意跳页 |
| 大偏移且必须跳页 | 覆盖索引取 ID 后延迟关联，必要时设业务跳页上限 | 偏移遍历仍在 |
| 批量导出 | 按稳定键分批，明确快照或截止范围 | 跨批变化与一致性要单独设计 |
| 每页同时显示总数 | 使用与列表一致条件的 COUNT 查询并评估缓存策略 | 精确统计本身有成本，跨请求结果可能变化 |

使用接近真实分布的数据，对不同偏移量和游标位置进行 EXPLAIN；MySQL 8.0.18 起可用 EXPLAIN ANALYZE 观察实际执行，它会真正运行查询。不要给出“百万数据一定几毫秒”的无环境结论，也不要在本章六行数据上推导生产性能。

## 综合案例与经典面试题

### 研发部薪资榜，第二页每页两条

```sql
SELECT id, name, monthly_salary
FROM employees
WHERE department = '研发部'
ORDER BY monthly_salary DESC, id ASC
LIMIT 2 OFFSET 2;
```

研发部排序 ID 为 2、1、5，所以第二页只返回钱七。最后一页不必凑够 page_size，也不应该为了补齐而重复前页记录。

### 为什么 ORDER BY salary DESC LIMIT 1 OFFSET 1 不是完整的第二高薪解法？

它取的是第二行，不是第二个不同薪资。如果最高薪并列，第二行仍可能是最高薪；还需要考虑不同薪资不足两种时应返回什么。LeetCode 部分会给出完整写法。

### 给排序加了唯一 ID，分页就不会重复了吗？

它解决固定集合下的顺序歧义，不保证跨请求数据不变。OFFSET 受到前面记录增删影响，游标也可能受到排序字段变更影响，严格快照需要另外设计。

### 为什么一个索引不能满足所有排序？

索引有固定的键顺序和方向，WHERE 的等值与范围条件也会影响可用顺序。`WHERE department = ... ORDER BY salary` 与“不限定部门的全局薪资排序”不应默认由 `(department, salary)` 同样高效满足。

### LIMIT 1000000, 20 能直接定位到第百万条吗？

一般不能。偏移是结果位置，通常仍需处理前面的匹配记录；稳定游标从已知排序键继续访问，才可能减少这部分浪费。两种接口能力不同，不应在不改变产品分页方式的情况下强行互换。

## LeetCode MySQL 实战题

以下为官方题目链接与本教程的参考解法，使用各自题目表结构，不是本章 employees 表。先按题意明确“第几行”和“第几个不同值”的区别，再对照代码；表结构与判题要求以官方页面为准。

| 官方题目 | 主要考点 |
| --- | --- |
| [176：第二高的薪水](https://leetcode.com/problems/second-highest-salary/) | DISTINCT、降序、OFFSET、无结果时返回 NULL |
| [177：第 N 高的薪水](https://leetcode.com/problems/nth-highest-salary/) | 动态偏移量、去重、函数参数 |
| [178：分数排名](https://leetcode.com/problems/rank-scores/) | DENSE_RANK、窗口排序与输出排序 |
| [626：换座位](https://leetcode.com/problems/exchange-seats/) | CASE 计算新编号、按结果别名排序、奇数边界 |

这些题适合练习排序与排名，但不能代替真实大表的分页压测。

### 第二高的薪水：没有第二档也要返回一行 NULL

Employee 表包含 id 和 salary，需要返回第二个不同薪资：

```sql
SELECT (
  SELECT DISTINCT salary
  FROM Employee
  WHERE salary IS NOT NULL
  ORDER BY salary DESC
  LIMIT 1 OFFSET 1
) AS SecondHighestSalary;
```

内层去重后跳过最高一档，再取一行；外层将其作为标量子查询，无行时得到 NULL。直接返回内层查询会在不足两档时得到零行，不满足题目要求。

自拟测试可用 `[300, 300, 200]`，应返回 200；`[100, 100]` 应返回 NULL。DISTINCT 只选择 salary，不要加唯一 id，否则会破坏按薪资去重。

### 第 N 高的薪水：先计算偏移再传给 LIMIT

题目使用 `getNthHighestSalary(N)` 函数模板，可填入：

```sql
CREATE FUNCTION getNthHighestSalary(N INT) RETURNS INT
BEGIN
  DECLARE offset_rows INT;
  IF N IS NULL OR N < 1 THEN
    RETURN NULL;
  END IF;
  SET offset_rows = N - 1;
  RETURN (
    SELECT DISTINCT salary
    FROM Employee
    WHERE salary IS NOT NULL
    ORDER BY salary DESC
    LIMIT offset_rows, 1
  );
END
```

函数局部整数变量可以用于这里的 LIMIT；不要直接写 `LIMIT N - 1, 1`。N 表示第几个不同薪资，不是某位员工的行号；薪资档位不足时标量子查询返回 NULL。

这是 LeetCode 函数提交形式。若在本地 mysql 命令行创建函数，需要先切换语句分隔符，例如 `DELIMITER //`，以 `END//` 结束函数后恢复 `DELIMITER ;`；还需相应创建函数权限，客户端与服务器配置可能有其他要求。

### 分数排名：窗口中的排序不等于最终输出排序

Scores 表包含 id、score，需要相同分数同名次，后续名次不跳号：

```sql
SELECT score,
       DENSE_RANK() OVER (ORDER BY score DESC) AS `rank`
FROM Scores
ORDER BY score DESC;
```

MySQL 8.0 支持窗口函数。DENSE_RANK 对并列分数分配相同名次且不留空档；RANK 会在并列后跳号，ROW_NUMBER 为每行分配不同序号。

`OVER (ORDER BY ...)` 决定排名计算，外层 ORDER BY 决定结果展示，两者不同。也不能把唯一 id 加进 DENSE_RANK 的排序键来追求稳定，否则同分但不同 id 会被分成不同名次。本题相同分数输出的列值也相同，不要求区分它们的内部先后。

### 换座位：先计算新编号，再按新编号排序

Seat 表的 id 从 1 开始连续递增。每两人交换座位，人数为奇数时最后一人不变：

```sql
SELECT CASE
         WHEN MOD(id, 2) = 0 THEN id - 1
         WHEN id = (SELECT MAX(id) FROM Seat) THEN id
         ELSE id + 1
       END AS id,
       student
FROM Seat
ORDER BY id ASC;
```

偶数编号减 1；不是最后一位的奇数编号加 1；末尾落单的奇数编号保持不变。ORDER BY id 引用输出的新编号，使交换后的结果按新座位排序。此处 SELECT 只计算展示结果，不会实际 UPDATE Seat。

该解法依赖题目“编号从 1 开始且连续”的条件，不能直接套用于存在空号的真实座位表。自拟测试应覆盖一名学生、偶数人数、奇数人数三种情况。

上一章：[条件查询：WHERE 与条件表达式](./mysql-where.md)。

下一章：[MySQL 分组查询与聚合统计](./mysql-group-by.md)。
