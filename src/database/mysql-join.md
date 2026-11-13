---
title: MySQL 连接查询：JOIN 与多表关联
icon: database
---

# MySQL 连接查询：JOIN 与多表关联

## 为什么需要连接查询？

单表可以保存员工姓名、部门名称和每笔订单，但把所有信息反复塞进同一张表，会重复保存部门资料。部门改名要修改很多行，员工没有订单时又难以自然表示。实际建模通常将不同实体拆表：员工表保存员工，部门表保存部门，订单表保存订单，再用业务键描述关系。

JOIN 根据连接条件组合来自不同表的记录，让应用可以展示“员工及部门”“员工购买记录”“部门订单统计”等结果。**连接的核心不是将两张表上下拼起来，而是找到符合条件的行对，再横向组织字段。** 上下追加结果通常使用 UNION，本章实现全外连接时会用到。

本章适用于 MySQL 8.0 / 8.4，使用独立练习库。全篇以行匹配图解释结果，避免只用集合圆圈图：SQL 通常保留重复行，一对多关系会生成多条匹配结果，仅看集合交集容易误解行数。图中结果按讲解需要排列，实际查询顺序由 ORDER BY 决定。

![员工通过部门编号关联部门资料，包含正常引用、未分配和失效引用](/images/database/mysql-join/data-model.svg)

## 准备案例数据库与测试数据

本章员工与前面六人案例是不同数据集，请先切换到这里的独立练习库。初始化需要相应建库建表和写入权限。

```sql
CREATE DATABASE devtrail_join_lab
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE devtrail_join_lab;

CREATE TABLE departments (
  id INT NOT NULL PRIMARY KEY,
  name VARCHAR(50) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE employees (
  id INT NOT NULL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  department_id INT NULL,
  manager_id INT NULL,
  monthly_salary DECIMAL(10,2) NOT NULL,
  KEY idx_employees_department (department_id),
  KEY idx_employees_manager (manager_id)
) ENGINE=InnoDB;

CREATE TABLE employee_profiles (
  employee_id INT NOT NULL PRIMARY KEY,
  email VARCHAR(254) NULL
) ENGINE=InnoDB;

CREATE TABLE orders (
  id INT NOT NULL PRIMARY KEY,
  employee_id INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  status VARCHAR(10) NOT NULL,
  KEY idx_orders_employee_status (employee_id, status)
) ENGINE=InnoDB;

CREATE TABLE order_items (
  order_id INT NOT NULL,
  line_no INT NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (order_id, line_no)
) ENGINE=InnoDB;

CREATE TABLE projects (
  id INT NOT NULL PRIMARY KEY,
  name VARCHAR(100) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE employee_projects (
  employee_id INT NOT NULL,
  project_id INT NOT NULL,
  PRIMARY KEY (employee_id, project_id),
  KEY idx_employee_projects_project (project_id)
) ENGINE=InnoDB;

INSERT INTO departments VALUES (10, '研发部'), (20, '产品部'), (30, '市场部');
INSERT INTO employees VALUES
  (1, '张三', 10, NULL, 12000.00),
  (2, '李四', 10, 1, 15000.00),
  (3, '王五', 20, 1, 13000.00),
  (4, '赵六', NULL, NULL, 10000.00),
  (5, '钱七', 99, 1, 12000.00);
INSERT INTO employee_profiles VALUES
  (1, 'zhangsan@example.com'), (2, 'lisi@example.com');
INSERT INTO orders VALUES
  (101, 1, 100.00, 'paid'),
  (102, 1, 200.00, 'unpaid'),
  (103, 2, 150.00, 'paid'),
  (104, 3, 80.00, 'paid');
INSERT INTO order_items VALUES
  (101, 1, 1, 60.00), (101, 2, 2, 20.00),
  (102, 1, 1, 200.00), (103, 1, 1, 150.00), (104, 1, 1, 80.00);
INSERT INTO projects VALUES (201, '官网'), (202, '数据平台');
INSERT INTO employee_projects VALUES (1, 201), (1, 202), (2, 201), (3, 202);
```

这里的订单表示员工购买记录，amount 是订单总额。张三有两单、参与两个项目；市场部没有员工；赵六未分配部门；钱七引用不存在的部门 99。这些边界用来观察连接行为。

**本练习故意不为 employees.department_id 加外键，才能保留 99 这个失效引用。** JOIN 不要求先声明外键，但 JOIN 也不会替你保证引用完整性。真实系统是否使用外键，应在建模时明确；若声明了正常的部门外键，插入部门 99 应被阻止。

数据库初始化只执行一次。若已存在，先确认用途和数据状态，不能为重复练习直接删掉不明数据库。

## 连接查询基本语法

```sql
SELECT e.id AS employee_id, e.name AS employee_name,
       d.id AS department_id, d.name AS department_name
FROM employees AS e
JOIN departments AS d
  ON e.department_id = d.id
ORDER BY e.id;
```

| 组成 | 含义 |
| --- | --- |
| `employees AS e` | 为员工表起别名 e |
| `JOIN departments AS d` | 关联部门表，未写连接类型时是内连接 |
| `ON e.department_id = d.id` | 判断员工与哪个部门匹配 |
| `e.name`、`d.name` | 明确同名字段来自哪张表 |
| 输出字段别名 | 避免应用收到多个都叫 name 或 id 的结果列 |

图中每格是一对候选行。相等条件为 TRUE 才匹配，NULL 与任何值的普通相等比较为 UNKNOWN，不能匹配。

![五名员工与三个部门的匹配矩阵，三对满足部门编号相等条件](/images/database/mysql-join/match-matrix.svg)

图是逻辑解释，不表示数据库一定把所有候选行对逐个算一遍。优化器可能通过索引或哈希表直接查找匹配记录。

显式 JOIN / ON 比逗号连接后在 WHERE 混写关联条件更容易核对。USING 适合两侧有同名关联列的情况，但本案例关联的是 department_id 和 id，使用 ON 更直接。NATURAL JOIN 会按同名列隐式推导关联，表结构变化可能改变语义，日常业务通常更适合写清连接键。

## 笛卡尔积：缺少连接条件会发生什么？

```sql
SELECT e.id AS employee_id, e.name AS employee_name,
       d.id AS department_id, d.name AS department_name
FROM employees AS e
CROSS JOIN departments AS d
ORDER BY e.id, d.id;
```

五名员工分别与三个部门组合，产生 15 行。即使钱七的部门号是 99，也会与所有三个部门组合，因为这条语句没有要求部门编号相等。

![五名员工与三个部门两两组合，形成十五行笛卡尔积](/images/database/mysql-join/cartesian.svg)

若两表分别有十万行，不加限制的组合可能达到百亿个行对。MySQL 中 INNER JOIN / CROSS JOIN 的语法有互通之处，部分连接写法可以省略条件；**SQL 能执行不代表业务关联写对了**。LEFT / RIGHT 外连接则需要对应连接条件，不能把所有 JOIN 的语法要求混为一谈。

详见 [MySQL JOIN 语法](https://dev.mysql.com/doc/refman/8.4/en/join.html)。

## INNER JOIN：只保留满足条件的匹配行

```sql
SELECT e.id AS employee_id, e.name AS employee_name,
       d.name AS department_name
FROM employees AS e
INNER JOIN departments AS d ON e.department_id = d.id
ORDER BY e.id;
```

![INNER JOIN 只返回张三、李四、王五与对应部门的三条匹配结果](/images/database/mysql-join/inner.svg)

只返回张三、李四、王五。赵六未分配部门，钱七部门引用失效，均无匹配；市场部没有员工，也不单独出现。

内连接不是“左表行数不变”：如果某个左行匹配多条右记录，会输出多行。本例部门 id 是主键，一名员工最多匹配一个部门，所以正常匹配员工没有被复制。

## LEFT JOIN：保留左表所有记录

```sql
SELECT e.id AS employee_id, e.name AS employee_name,
       e.department_id AS declared_department_id,
       d.id AS matched_department_id, d.name AS department_name
FROM employees AS e
LEFT JOIN departments AS d ON e.department_id = d.id
ORDER BY e.id;
```

![LEFT JOIN 保留五名员工，没有部门匹配的赵六和钱七右侧字段为 NULL](/images/database/mysql-join/left.svg)

赵六的 declared_department_id 为 NULL，钱七为 99；两人的 matched_department_id 都为 NULL。这说明“右边补空”既可能来自原本未分配，也可能来自失效引用，不能只看一个右侧 NULL 就断定原因。

LEFT JOIN 的“保留”指连接阶段不丢失左行：匹配零条时补一行右侧 NULL，匹配 N 条时输出 N 行。后续 WHERE 仍可能过滤这些结果，并不保证最终输出行数一定等于左表行数。

### 查找没有合法部门匹配的员工

```sql
SELECT e.id, e.name, e.department_id
FROM employees AS e
LEFT JOIN departments AS d ON e.department_id = d.id
WHERE d.id IS NULL
ORDER BY e.id;
```

返回赵六和钱七。用右表明确 NOT NULL 的匹配键 `d.id` 判断未匹配，而不是用业务上本来可空的列；否则可能把“已匹配但那个字段为空”的记录误判为没匹配。

## RIGHT JOIN：保留右表所有记录

```sql
SELECT d.id AS department_id, d.name AS department_name,
       e.id AS employee_id, e.name AS employee_name
FROM employees AS e
RIGHT JOIN departments AS d ON e.department_id = d.id
ORDER BY d.id, e.id;
```

![RIGHT JOIN 保留三个部门，研发部对应两人，产品部一人，市场部补一行员工 NULL](/images/database/mysql-join/right.svg)

得到四行：研发部两名员工、产品部一名员工、市场部一行无员工记录。赵六与钱七不在结果中，因为此处保留的是右表部门，不是所有员工。

交换书写顺序可以写成更统一的 LEFT JOIN：

```sql
SELECT d.id AS department_id, d.name AS department_name,
       e.id AS employee_id, e.name AS employee_name
FROM departments AS d
LEFT JOIN employees AS e ON e.department_id = d.id
ORDER BY d.id, e.id;
```

团队可以统一使用 LEFT JOIN 降低阅读成本，但必须同步交换保留方和字段来源，不能只替换关键字。

## FULL OUTER JOIN：两侧未匹配行都保留

全外连接要返回：正常匹配的行、仅有员工没有部门匹配的行、仅有部门没有员工匹配的行。

![全外连接逻辑结果为六行，同时保留两侧未匹配行](/images/database/mysql-join/full.svg)

MySQL 8.0 / 8.4 没有原生 FULL OUTER JOIN 语法，可以用以下方式模拟：

```sql
SELECT e.id AS employee_id, e.name AS employee_name,
       d.id AS department_id, d.name AS department_name
FROM employees AS e
LEFT JOIN departments AS d ON e.department_id = d.id

UNION ALL

SELECT e.id AS employee_id, e.name AS employee_name,
       d.id AS department_id, d.name AS department_name
FROM departments AS d
LEFT JOIN employees AS e ON e.department_id = d.id
WHERE e.id IS NULL
ORDER BY department_id, employee_id;
```

第一分支取所有员工及匹配部门，第二分支只补充尚未匹配的部门。`e.id` 是非空主键，可安全用于判断第二分支是否匹配。

本例为六行。不要把完整 LEFT JOIN 与完整 RIGHT JOIN 直接 UNION ALL，否则匹配行会重复；简单改成 UNION 虽然会去重，但也可能删除业务本应保留的相同结果行。**UNION ALL 加“仅未匹配分支”保留了连接的重复行语义。** 两个分支的输出列数量、顺序和类型也要兼容。

## CROSS JOIN：主动生成所有组合

```sql
SELECT d.name AS department_name, s.status
FROM departments AS d
CROSS JOIN (
  SELECT 'paid' AS status
  UNION ALL
  SELECT 'unpaid'
) AS s
ORDER BY d.id, s.status;
```

![三个部门与两种订单状态交叉连接，产生六种报表维度组合](/images/database/mysql-join/cross.svg)

适合生成部门与状态模板、日期与类别网格，再关联已有统计补齐空白组合。CROSS JOIN 生成“可能的维度组合”，并不表示每个组合都已有订单。生成前先估算维度数量乘积，避免不必要的膨胀。

## SELF JOIN：同一张表关联自身

同一表中 manager_id 指向另一个员工 id，用两个别名分别代表员工与经理：

```sql
SELECT e.id, e.name AS employee_name,
       m.id AS manager_id, m.name AS manager_name
FROM employees AS e
LEFT JOIN employees AS m ON e.manager_id = m.id
ORDER BY e.id;
```

![同一张员工表分别扮演员工与经理，李四、王五、钱七匹配经理张三](/images/database/mysql-join/self.svg)

张三与赵六没有经理，仍在结果中；李四、王五、钱七的经理都是张三。SELF JOIN 是使用方式，不是另一个与 INNER / LEFT 平行的新关键字，仍需选择合适连接类型。

多级组织结构不能仅靠一次自连接无限展开。固定两级可继续起别名连接，任意深度可评估 MySQL 8.0 的递归 CTE，同时处理循环引用和深度边界。

## 多表连接：每一跳都要明确关系

```sql
SELECT e.id AS employee_id, e.name AS employee_name,
       d.name AS department_name,
       o.id AS order_id, o.amount, o.status
FROM employees AS e
LEFT JOIN departments AS d ON e.department_id = d.id
INNER JOIN orders AS o ON o.employee_id = e.id
ORDER BY e.id, o.id;
```

返回四行订单：张三的 101、102，李四的 103，王五的 104。这里内连接订单会排除没有订单的员工，即使前面已经 LEFT JOIN 部门也不会保住他们；需要保留所有员工时，订单这一跳也应按需求使用 LEFT JOIN。

继续关联订单明细：

```sql
SELECT e.name AS employee_name, d.name AS department_name,
       o.id AS order_id, o.amount AS order_amount,
       i.line_no, i.quantity, i.unit_price
FROM employees AS e
LEFT JOIN departments AS d ON d.id = e.department_id
INNER JOIN orders AS o ON o.employee_id = e.id
INNER JOIN order_items AS i ON i.order_id = o.id
ORDER BY o.id, i.line_no;
```

![四表连接路径：员工关联部门、员工关联订单、订单关联明细，并标明各跳的连接键](/images/database/mysql-join/multi-table.svg)

此时五行结果中，订单 101 出现两次，因为它有两条明细。一行代表一条订单明细，而不再代表一名员工或一张订单；101 的 order_amount 100 也会重复显示两次。

不要把不相干的主键都写成 `e.id = o.id = i.order_id`。同名 id 只表示各自实体的标识，并不意味着业务关联。

## ON 与 WHERE：连接匹配与结果筛选

需求是“显示所有员工，只展示已支付订单”。

```sql
SELECT e.id, e.name, o.id AS order_id, o.status
FROM employees AS e
LEFT JOIN orders AS o
  ON o.employee_id = e.id AND o.status = 'paid'
ORDER BY e.id, o.id;
```

paid 是允许匹配的右侧记录条件，员工没有这样的订单时，右侧补空，结果五行。

```sql
SELECT e.id, e.name, o.id AS order_id, o.status
FROM employees AS e
LEFT JOIN orders AS o ON o.employee_id = e.id
WHERE o.status = 'paid'
ORDER BY e.id, o.id;
```

此处先按员工匹配订单，再要求结果行的状态为 paid。赵六、钱七补出的 NULL 不满足该要求，只剩三行。

![相同 paid 条件放在 ON 保留五人，放在 WHERE 只剩三个已支付订单匹配行](/images/database/mysql-join/on-where.svg)

逻辑上可以按“先依据 ON 连接并补空，再由 WHERE 筛选”理解，物理执行由优化器决定。若 WHERE 对右表的条件拒绝补出的 NULL，外连接可被优化器简化成内连接，参见 [外连接简化](https://dev.mysql.com/doc/refman/8.4/en/outer-join-simplification.html)。

### 为什么 WHERE paid OR o.id IS NULL 也不总等价？

如果某员工只有一条 unpaid 订单，按 employee_id 连接时已经匹配到了真实订单，不会再额外补一条 NULL。随后 unpaid 不符合 paid，真实订单 id 也不为空，于是该员工被过滤。

所以“保留所有员工，只匹配 paid 订单”应将 paid 放到 ON，而不是用事后 OR NULL 补救。相反，若业务就是只查有 paid 订单的员工，WHERE 过滤或明确使用 INNER JOIN 都可能是正确表达。

对 INNER JOIN，很多普通条件放 ON 或 WHERE 可等价优化；这不意味着外连接中也可以任意移动条件。

## 一对一、一对多、多对多：行数为什么增加？

| 关系 | 本案例 | 一条左记录能匹配多少条右记录？ |
| --- | --- | --- |
| 一对一或一对零一 | employees 与 employee_profiles | 最多一条，由 profile.employee_id 主键限制 |
| 多对一 | employees 到 departments | 最多一个部门，由 department.id 唯一限制 |
| 一对多 | employees 到 orders | 一名员工可有多条订单 |
| 多对多 | employees 经 employee_projects 到 projects | 员工可参与多个项目，项目可有多名员工 |

一对一查询：

```sql
SELECT e.id, e.name, p.email
FROM employees AS e
LEFT JOIN employee_profiles AS p ON p.employee_id = e.id
ORDER BY e.id;
```

五行员工结果中，只有张三、李四有资料，其余补空。如果不对 profile.employee_id 保证唯一，所谓“资料表一对一”就可能只是口头约定，实际产生多行。

多对多查询：

```sql
SELECT e.id AS employee_id, e.name AS employee_name,
       p.id AS project_id, p.name AS project_name
FROM employees AS e
INNER JOIN employee_projects AS ep ON ep.employee_id = e.id
INNER JOIN projects AS p ON p.id = ep.project_id
ORDER BY e.id, p.id;
```

四行参与关系：张三两行、李四一行、王五一行。中间表的联合主键防止同一员工与项目重复建立相同关系。

![张三两条订单与两个项目同时连接，产生二乘二共四行](/images/database/mysql-join/fanout.svg)

对一个左行，如果分别有 M 条订单和 N 条独立项目关系，同时连接时可能产生 M × N 行。这不是数据库“随机重复”，而是每一种合法配对都出现在结果中。多个 LEFT JOIN 对无匹配分支的补空还会影响数量，不能将整个查询总行数简单一律按各表行数相乘。

## 连接查询与聚合：避免重复统计

### 错误案例：两个独立明细分支放大订单金额

```sql
SELECT e.id, e.name,
       COUNT(o.id) AS order_count,
       SUM(o.amount) AS order_total
FROM employees AS e
LEFT JOIN orders AS o ON o.employee_id = e.id
LEFT JOIN employee_projects AS ep ON ep.employee_id = e.id
GROUP BY e.id, e.name
ORDER BY e.id;
```

张三得到 order_count 4、order_total 600，而真实订单是两笔共 300。COUNT(DISTINCT o.id) 可以修正订单数量，但 `SUM(DISTINCT o.amount)` 并不可靠：若两笔合法订单金额都为 100，会错误只计一次。

### 正确方案：每个分支先按员工汇总

```sql
WITH order_stats AS (
  SELECT employee_id, COUNT(*) AS order_count, SUM(amount) AS order_total
  FROM orders
  GROUP BY employee_id
), project_stats AS (
  SELECT employee_id, COUNT(*) AS project_count
  FROM employee_projects
  GROUP BY employee_id
)
SELECT e.id, e.name,
       COALESCE(os.order_count, 0) AS order_count,
       COALESCE(os.order_total, 0) AS order_total,
       COALESCE(ps.project_count, 0) AS project_count
FROM employees AS e
LEFT JOIN order_stats AS os ON os.employee_id = e.id
LEFT JOIN project_stats AS ps ON ps.employee_id = e.id
ORDER BY e.id;
```

![订单与项目各自汇总成每员工一行，再关联员工，张三订单合计恢复为三百](/images/database/mysql-join/preaggregate.svg)

| id | name | order_count | order_total | project_count |
| --- | --- | --- | --- | --- |
| 1 | 张三 | 2 | 300.00 | 2 |
| 2 | 李四 | 1 | 150.00 | 1 |
| 3 | 王五 | 1 | 80.00 | 1 |
| 4 | 赵六 | 0 | 0.00 | 0 |
| 5 | 钱七 | 0 | 0.00 | 0 |

每份汇总中的 employee_id 唯一，连接时不会互相复制明细。这里不存在订单的金额按业务显示为 0，不是在任意场景都应将所有缺失金额补成零。

### 没有员工的部门，COUNT 应如何写？

```sql
SELECT d.id, d.name,
       COUNT(e.id) AS employee_count,
       COALESCE(SUM(e.monthly_salary), 0) AS salary_total
FROM departments AS d
LEFT JOIN employees AS e ON e.department_id = d.id
GROUP BY d.id, d.name
ORDER BY d.id;
```

研发部 2 人、薪资 27000；产品部 1 人、13000；市场部 0 人、0。市场部仍有一条连接补空行，因此 COUNT(*) 会得到 1，COUNT(e.id) 才是本题所需人数。钱七引用无效部门，不应被计入任一合法部门。

## 连接性能：索引、执行计划与算法

### 连接字段索引与输入规模

案例已为 employees.department_id、manager_id、orders.employee_id 及中间表两侧关系键提供相应索引。索引既可能帮助找匹配记录，也会增加写入和维护成本，应按真实访问方式选择。

```sql
EXPLAIN FORMAT=TREE
SELECT e.id, e.name, o.id AS order_id, o.amount
FROM employees AS e
INNER JOIN orders AS o ON o.employee_id = e.id
WHERE e.id = 1;
```

常见索引查找思路是先定位员工，再用 orders(employee_id, status) 的最左键查该员工订单；如果实际条件更多，需要结合联合索引顺序和数据分布评估。两侧字段应具有兼容的类型、符号属性和字符比较规则，避免不必要转换。

### 嵌套循环与 Hash Join

![索引嵌套循环与 Hash Join 两种物理执行方式的机制对照](/images/database/mysql-join/algorithms.svg)

索引嵌套循环可理解为从一侧取行，再按关联键查另一侧；若外侧行数很大且内侧查找昂贵，整体成本仍可能高。

MySQL 8.0.18 起引入 Hash Join，后续版本扩展了适用条件，8.0.20 起相关实现不再是旧的 Block Nested Loop 路径。不能把所有连接都描述成同一种“逐行扫右表”，也不能保证没有索引就一定用哈希。具体依连接类型、条件、成本和版本决定，参见 [Hash Join 官方说明](https://dev.mysql.com/doc/refman/8.0/en/hash-joins.html)。

MySQL 8.0.18 起还可使用 EXPLAIN ANALYZE 观察实际时间、行数和循环次数，它会真实执行查询。分析重点包括：每一跳估算与实际行数、是否意外扇出、匹配索引、过滤效果、额外排序与临时存储。

### JOIN 后分页到底在分页什么？

```sql
SELECT e.id, e.name, o.id AS order_id
FROM employees AS e
LEFT JOIN orders AS o ON o.employee_id = e.id
ORDER BY e.id, o.id
LIMIT 2;
```

本例只得到张三的两条订单，不是“两名员工”。若接口要求每页两名员工及其订单，应先按员工条件和确定排序取本页员工，再关联订单；最终返回行数可以超过两行。不要把明细结果 LIMIT 当成父实体分页。

## 常见的坑与排查顺序

| 问题 | 典型原因 | 核对方式 |
| --- | --- | --- |
| 结果突然特别多 | 漏关联条件、关联键不唯一、多个一对多分支相乘 | 每增加一跳检查行数和输出粒度 |
| LEFT JOIN 后无订单员工消失 | WHERE 对右表使用拒绝 NULL 的条件 | 依据业务考虑将匹配限制放 ON |
| 缺失关联判断错误 | 用右侧本来可空的业务列判断未匹配 | 使用右表 NOT NULL 主键或等价存在判断 |
| 空部门人数变成 1 | COUNT(*) 统计了补空行 | 对实际子记录主键计数 |
| 订单总额翻倍 | 订单与项目或明细同时扇出 | 按正确粒度分别预聚合 |
| 两个空关联键意外连在一起 | 使用 `<=>` 将两边 NULL 也当作相等 | 只有业务确需 NULL 相等时才使用 |
| 字段名歧义、接口列被覆盖 | 多表同名列且 SELECT * | 表别名限定，显式输出并命名 |
| 全外连接模拟重复或丢行 | 两个完整分支 UNION ALL 或不当 UNION 去重 | 匹配部分只输出一次，未匹配分支追加 |
| 连接后分页不完整 | LIMIT 的是配对行而非员工 | 先分页父实体再关联 |

ON 不只允许等值条件，也可根据业务使用区间匹配，但区间重叠会让一行匹配多个区间；这仍然需要通过约束或业务规则保证预期。

不要默认“数据库有外键所以不用 JOIN 条件”，外键负责数据约束，查询仍需明确关联逻辑。也不要通过无条件 DISTINCT 掩盖重复，先确认哪些重复是合法业务明细。

## 综合案例与经典面试题

### 显示所有员工的部门、经理、资料和已支付订单统计

```sql
WITH paid_order_stats AS (
  SELECT employee_id, COUNT(*) AS paid_order_count,
         SUM(amount) AS paid_order_total
  FROM orders
  WHERE status = 'paid'
  GROUP BY employee_id
)
SELECT e.id, e.name AS employee_name,
       d.name AS department_name, m.name AS manager_name,
       p.email,
       COALESCE(s.paid_order_count, 0) AS paid_order_count,
       COALESCE(s.paid_order_total, 0) AS paid_order_total
FROM employees AS e
LEFT JOIN departments AS d ON d.id = e.department_id
LEFT JOIN employees AS m ON m.id = e.manager_id
LEFT JOIN employee_profiles AS p ON p.employee_id = e.id
LEFT JOIN paid_order_stats AS s ON s.employee_id = e.id
ORDER BY e.id;
```

五名员工各一行。张三支付 1 单共 100，李四 1 单共 150，王五 1 单共 80，赵六、钱七为 0。部门、经理和邮箱按实际匹配保留 NULL，统计列按需求补零；没有强行用同一条规则处理所有缺失值。

### 只问“是否存在”时，是否必须 JOIN 再去重？

```sql
SELECT e.id, e.name
FROM employees AS e
WHERE EXISTS (
  SELECT 1 FROM orders AS o
  WHERE o.employee_id = e.id AND o.status = 'paid'
)
ORDER BY e.id;
```

返回张三、李四、王五。EXISTS 表达有至少一条相关记录，不会因订单有多条而复制外层员工。对应的 NOT EXISTS 可以找没有匹配的员工，并避免 NOT IN 子查询含 NULL 的一些语义陷阱；实际选择仍以需求和执行计划为准。

### 查找没有任何订单的员工

```sql
SELECT e.id, e.name
FROM employees AS e
LEFT JOIN orders AS o ON o.employee_id = e.id
WHERE o.id IS NULL
ORDER BY e.id;
```

返回赵六和钱七。若改成“没有已支付订单”，就应在 ON 中进一步限定 paid，再判断 `o.id IS NULL`；这会包含只有未支付订单的人。

### 面试题速查

| 问题 | 答案要点 |
| --- | --- |
| LEFT JOIN 后结果行数一定等于左表吗？ | 不一定，一对多匹配会增加，WHERE 也可能减少 |
| INNER JOIN 可随意按表中同名 id 关联吗？ | 不可以，必须依据真实业务关系键 |
| ON 与 WHERE 在外连接中能互换吗？ | 通常不能，决定匹配与过滤的阶段不同 |
| NULL 与 NULL 能用等号连接吗？ | 普通相等为 UNKNOWN；`<=>` 可匹配双 NULL，但需业务合理 |
| UNION 和 JOIN 是一回事吗？ | 不是，前者追加结果行，后者组合匹配行的列 |
| 加 DISTINCT 能修复总金额吗？ | 不一定，尤其不能用 SUM DISTINCT 代替正确数据粒度 |
| 多表 JOIN 一定比多次单表查询快吗？ | 取决于访问模式、网络往返、行数和计划，无固定结论 |
| MySQL 原生支持 FULL OUTER JOIN 吗？ | 8.0 / 8.4 不支持，可用保留重复语义的分支组合模拟 |
| 左连接 A 到 B 再内连接 B 到 C，会保住 A 吗？ | 不一定，后续内连接可能排除前面补空的记录 |

建议按图先预测 INNER、LEFT、RIGHT 和模拟 FULL 的行数，再运行 SQL；随后把 paid 从 ON 移到 WHERE，对比结果；最后刻意加入项目关联观察金额翻倍，再用预聚合恢复正确结果。每次改写都先说明“一行结果代表什么”，再核对数量与金额。

下一章：[MySQL 子查询：从嵌套查询到复杂数据筛选](./mysql-subqueries.md)。
