---
title: MySQL 条件查询：WHERE 与条件表达式
icon: database
---

# MySQL 条件查询：WHERE 与条件表达式

## 为什么需要条件查询？

上一章用 `SELECT * FROM employees` 读取全部员工。实际页面往往只需要“杭州的员工”“月薪不低于 13000 的员工”或“邮箱尚未填写的员工”。如果先将所有记录传到应用再筛选，会读取和传输不需要的数据，也难以充分利用数据库的索引。

WHERE 用于描述记录必须满足的条件，让数据库只返回符合业务要求的结果。它不仅用于 SELECT，也用于 UPDATE 和 DELETE；理解条件是否正确，比单纯记住关键字更重要。

本章沿用 [SELECT 查询基础](./mysql-select.md)的 `devtrail_select_lab.employees`，请先完成该章的初始化。本章基础语法适用于 MySQL 8.0 与 8.4，涉及 8.0 新增能力时单独标注版本。标题不使用序号。

## 案例数据与运行约定

```sql
USE devtrail_select_lab;
SELECT VERSION();
SELECT * FROM employees ORDER BY id;
```

核心测试数据如下；未初始化时，应回到上一章执行完整建库、建表和 INSERT 脚本。

| id | name | department | city | monthly_salary | bonus | email | hired_on |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 张三 | 研发部 | 杭州 | 12000.00 | 2000.00 | zhangsan@example.com | 2024-03-15 |
| 2 | 李四 | 研发部 | 上海 | 15000.00 | NULL | lisi@example.com | 2023-07-01 |
| 3 | 王五 | 产品部 | 杭州 | 13000.00 | 0.00 | NULL | 2025-01-10 |
| 4 | 赵六 | 市场部 | 北京 | 10000.00 | 1000.00 | 空字符串 | 2024-09-20 |
| 5 | 钱七 | 研发部 | 杭州 | 12000.00 | NULL | NULL | 2025-06-01 |
| 6 | 孙八 | 产品部 | 上海 | 13000.00 | 1500.00 | sunba@example.com | 2023-11-08 |

下文给出的员工 ID 均基于这些原始数据。多数查询使用 `ORDER BY id` 固定展示顺序；WHERE 本身不负责排序。

## WHERE 的基本语法与执行逻辑

```sql
SELECT id, name, city
FROM employees
WHERE city = '杭州'
ORDER BY id;
```

| id | name | city |
| --- | --- | --- |
| 1 | 张三 | 杭州 |
| 3 | 王五 | 杭州 |
| 5 | 钱七 | 杭州 |

可以按“确定数据来源 → 判断条件 → 组织输出 → 排序与限制数量”理解本章单表查询的逻辑。**一行只有在 WHERE 条件为 TRUE 时才被保留，FALSE 和 UNKNOWN 都会被过滤。** UNKNOWN 通常以 NULL 表示，后文会专门展开。

这是理解查询含义的逻辑顺序，不代表优化器实际逐条、逐行按文本顺序执行；数据库可能使用索引定位、重排条件或进行其他等价优化。

SELECT 中没有输出 city，也可以按 city 筛选：

```sql
SELECT id, name
FROM employees
WHERE city = '杭州'
ORDER BY id;
```

不写 WHERE 就不进行这一层行条件筛选。不要把 SELECT 的输出字段列表和 WHERE 的筛选字段混为一谈。

## 比较运算符

| 运算符 | 含义 | 示例 |
| --- | --- | --- |
| `=` | 等于 | `city = '杭州'` |
| `<>` | 不等于，标准 SQL 写法 | `department <> '研发部'` |
| `!=` | 不等于，MySQL 支持 | `department != '研发部'` |
| `>` | 大于，不含边界 | `monthly_salary > 13000` |
| `<` | 小于，不含边界 | `monthly_salary < 13000` |
| `>=` | 大于或等于 | `monthly_salary >= 13000` |
| `<=` | 小于或等于 | `monthly_salary <= 13000` |

```sql
SELECT id, name, monthly_salary
FROM employees
WHERE monthly_salary >= 13000
ORDER BY id;
```

返回李四、王五、孙八，即 ID 2、3、6。若改成 `> 13000`，只返回李四。

比较时应让值的类型与字段语义一致：数字与数字比较，日期使用可识别的日期值，字符串使用字符串。不要把字符串编号与数字直接比较，否则隐式类型转换可能得到意外结果，还可能影响索引访问。

字符串是否区分大小写、重音等受排序规则影响，并非 `=` 天生区分大小写。普通比较运算遇到 NULL 通常返回 UNKNOWN；`bonus <> 0` 不会自动包含 bonus 为 NULL 的员工。比较规则见 [MySQL 比较运算符文档](https://dev.mysql.com/doc/refman/8.0/en/comparison-operators.html)。

## 逻辑运算符与组合条件

### AND：所有条件都满足

```sql
SELECT id, name, department, city
FROM employees
WHERE department = '研发部'
  AND city = '杭州'
ORDER BY id;
```

返回张三和钱七，即 ID 1、5。

### OR：至少一个条件满足

```sql
SELECT id, name, city
FROM employees
WHERE city = '杭州' OR city = '北京'
ORDER BY id;
```

返回 ID 1、3、4、5。一条记录即使同时符合多个分支，也不会因为 OR 在同一次筛选中自动变成两行。

### NOT：对条件取反

```sql
SELECT id, name, department
FROM employees
WHERE NOT (department = '研发部')
ORDER BY id;
```

本案例 department 不允许 NULL，因此返回其他部门的 ID 3、4、6。若字段可空，NOT 不会把 UNKNOWN 变成 TRUE，不能直接推断“取反一定返回剩下的所有行”。

### 括号和优先级

在本节常见布尔组合中，NOT 优先于 AND，AND 优先于 OR。比较、BETWEEN 等表达式与 NOT 组合时应直接用括号表达意图，避免依赖复杂的完整优先级表及 SQL 模式差异。

```sql
-- 研发部，或者“在杭州的产品部”
SELECT id, name FROM employees
WHERE department = '研发部'
   OR department = '产品部' AND city = '杭州'
ORDER BY id;
```

返回 ID 1、2、3、5，上海研发部的李四也被选中。

```sql
-- 在杭州，并且属于研发部或产品部
SELECT id, name FROM employees
WHERE (department = '研发部' OR department = '产品部')
  AND city = '杭州'
ORDER BY id;
```

返回 ID 1、3、5。业务条件混用 AND、OR 时，建议主动加括号。不要用 `city = '杭州' OR '上海'` 代替完整比较；SQL 不会自动把 city 与每个字符串都比较。

## 范围查询：BETWEEN ... AND ...

```sql
SELECT id, name, monthly_salary
FROM employees
WHERE monthly_salary BETWEEN 12000 AND 13000
ORDER BY id;
```

返回 ID 1、3、5、6。BETWEEN **包含两端边界**，本例等价于：

```sql
WHERE monthly_salary >= 12000 AND monthly_salary <= 13000
```

上面是条件片段，不是可独立执行的完整 SQL。`NOT BETWEEN` 表示不在此闭区间内；普通非 NULL 数值下相当于小于下界或大于上界。上下界不会自动交换，写成 `BETWEEN 13000 AND 12000` 不能表示同一个区间。

### 日期区间与时间边界

本表 hired_on 是 DATE，下面返回 2024 年入职的张三、赵六：

```sql
SELECT id, name, hired_on
FROM employees
WHERE hired_on >= '2024-01-01'
  AND hired_on < '2025-01-01'
ORDER BY id;
```

这种“左闭右开”写法也便于迁移到 DATETIME。若字段带时分秒，写 `BETWEEN '2024-01-01' AND '2024-12-31'`，上界通常仅到 12 月 31 日零点，会漏掉当天稍晚的记录；强行补成 `23:59:59` 又可能漏掉小数秒。用下一周期起点作为排除上界更稳妥。

## 集合查询：IN 与 NOT IN

```sql
SELECT id, name, city
FROM employees
WHERE city IN ('杭州', '上海')
ORDER BY id;
```

返回 ID 1、2、3、5、6，相当于 `city = '杭州' OR city = '上海'`。IN 表示值属于一个集合，不是字符串包含关系，也不是要求同时等于所有值。

```sql
SELECT id, name, city
FROM employees
WHERE city NOT IN ('杭州', '上海')
ORDER BY id;
```

返回北京的赵六。不要把逗号拼成一个字符串：`IN ('杭州,上海')` 只包含一个值。动态列表应为每个元素绑定参数；空列表由应用明确处理，不生成非法的 `IN ()`。

### NOT IN 与 NULL 的陷阱

```sql
SELECT id, name
FROM employees
WHERE id NOT IN (1, 2, NULL)
ORDER BY id;
```

**本例一行也不返回。** 对 id 为 3 的行，可以理解为：

<figure class="devtrail-structure-diagram" aria-label="结构示意"><pre v-pre>3 &lt;&gt; 1 AND 3 &lt;&gt; 2 AND 3 &lt;&gt; NULL&#10;TRUE   AND TRUE   AND UNKNOWN → UNKNOWN</pre></figure>

id 为 1、2 时条件为 FALSE，其他值为 UNKNOWN，都不会保留。不能把 NULL 当成“忽略这个候选值”。IN 的行为也应逐项理解：`1 IN (1, NULL)` 为 TRUE，`3 IN (1, NULL)` 为 UNKNOWN，并非集合含 NULL 就必然全部无结果。

NOT IN 的左侧字段若为 NULL，同样不会被普通非空候选集自动选中。子查询版本也要检查右侧是否可能产生 NULL；后续多表查询可根据实际业务考虑 NOT EXISTS，而不是机械替换。

## 模糊查询：LIKE 与 NOT LIKE

| 模式 | 含义 | 本案例示例 |
| --- | --- | --- |
| `'张%'` | 以“张”开头，后面可以没有字符或有任意多个字符 | 张三 |
| `'%三'` | 以“三”结尾 | 张三 |
| `'%example%'` | 任意位置出现 example | 四个非空示例邮箱 |
| `'张_'` | “张”后面恰好一个字符 | 张三 |
| `'__'` | 恰好两个字符 | 本案例六名员工姓名 |

`%` 匹配零个或多个字符，`_` 匹配恰好一个字符，不是一个字节。LIKE 模式匹配整个字符串：要表达“中间包含”，通常两侧都要加 `%`。组合字形的可见长度仍不一定等于数据库的字符数。

```sql
SELECT id, name FROM employees WHERE name LIKE '张%' ORDER BY id;

SELECT id, name, email
FROM employees
WHERE email NOT LIKE '%@example.com'
ORDER BY id;
```

第二条只返回 ID 4 的空字符串邮箱；NULL 邮箱不会被 NOT LIKE 保留，因为比较结果仍是 UNKNOWN。LIKE 不是正则表达式，`[0-9]` 在普通 LIKE 模式中也不表示数字范围。

### 查询字面量百分号、下划线与转义字符

如果数据里确实包含 `%` 或 `_`，需要区分它们是内容还是通配符。使用显式 ESCAPE 可以避免初学时混淆 SQL 字符串和反斜杠的多层转义：

```sql
SELECT
  '完成100%' LIKE '%!%%' ESCAPE '!' AS has_percent,
  'user_name' LIKE '%!_%' ESCAPE '!' AS has_underscore,
  'Hello!' LIKE '%!!' ESCAPE '!' AS ends_with_exclamation;
```

三列均返回 1。`!%` 表示字面量 `%`，`!_` 表示字面量 `_`，`!!` 表示字面量 `!`；未转义的 `%` 仍然是通配符。

SQL 的字符串转义、LIKE 的模式转义和应用语言自身的字符串转义是不同层次。默认反斜杠行为还受 `NO_BACKSLASH_ESCAPES` 影响，因此示例明确指定 `ESCAPE '!'`。参数化 SQL 可以防止输入被当成 SQL 语法，但不会自动把用户输入里的 `%`、`_` 变成普通字符；构造“字面量包含”模式时，应先处理转义字符自身，再处理这两个通配符。详见 [MySQL 字符串匹配说明](https://dev.mysql.com/doc/refman/8.0/en/string-comparison-functions.html)。

## NULL 的特殊性：SQL 三值逻辑

NULL 表示缺失或未知，不是一个可以按普通规则比较的具体值。两个人的奖金都没录入，不能据此判断他们奖金相同；因此普通比较 `NULL = NULL` 不返回 TRUE，而返回 UNKNOWN。

```sql
SELECT NULL = NULL AS ordinary_equal,
       NULL <> NULL AS ordinary_not_equal,
       NOT (NULL = NULL) AS negated_equal;
```

三列均显示 NULL。SQL 条件逻辑有 TRUE、FALSE、UNKNOWN 三种状态。MySQL 常用 1、0、NULL 显示它们：

| A | B | A AND B | A OR B |
| --- | --- | --- | --- |
| TRUE | TRUE | TRUE | TRUE |
| TRUE | FALSE | FALSE | TRUE |
| TRUE | UNKNOWN | UNKNOWN | TRUE |
| FALSE | FALSE | FALSE | FALSE |
| FALSE | UNKNOWN | FALSE | UNKNOWN |
| UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |

AND 和 OR 在这里具有交换性，表中省略了左右交换的重复行。NOT TRUE 为 FALSE，NOT FALSE 为 TRUE，**NOT UNKNOWN 仍为 UNKNOWN**。

因此，`bonus > 0` 和 `NOT (bonus > 0)` 不会把全部员工分成两组：奖金为 NULL 的李四、钱七，两边都不满足。若业务要求“已确认不大于 0，或尚未录入”，需明确写出 NULL 分支。

```sql
SELECT id, name, bonus
FROM employees
WHERE bonus <= 0 OR bonus IS NULL
ORDER BY id;
```

返回 ID 2、3、5。基础概念参见 [MySQL NULL 教程](https://dev.mysql.com/doc/refman/8.0/en/working-with-null.html)。

## NULL 判断与安全等于

### IS NULL 与 IS NOT NULL

```sql
SELECT id, name FROM employees WHERE email IS NULL ORDER BY id;
SELECT id, name FROM employees WHERE email IS NOT NULL ORDER BY id;
```

第一条返回 ID 3、5；第二条返回 ID 1、2、4、6。ID 4 的空字符串不是 NULL，所以属于第二组。

如果业务需要“邮箱已填写且不是空字符串”，应写：

```sql
SELECT id, name, email
FROM employees
WHERE email IS NOT NULL AND email <> ''
ORDER BY id;
```

返回 ID 1、2、6。只含空格的邮箱需额外规范化或校验，不能靠这条条件覆盖所有格式问题。

### NULL 安全等于：<=>

```sql
SELECT
  NULL <=> NULL AS both_missing,
  1 <=> NULL AS one_missing,
  1 <=> 1 AS same_value,
  1 <=> 2 AS different_value;
```

结果为 1、0、1、0。MySQL 的 `<=>` 在两侧都为 NULL 时返回 TRUE，一侧为 NULL 时返回 FALSE，双方非 NULL 时进行相等比较。

```sql
SELECT id, name, bonus
FROM employees
WHERE bonus <=> NULL
ORDER BY id;
```

返回 ID 2、5。判断某列是否为空时，IS NULL 通常更直观；比较两个可能为空的字段或参数时，`<=>` 更方便。

应用可以使用 `WHERE bonus <=> ?` 绑定奖金参数：参数为 NULL 时查缺失值，参数为 0 时查零奖金。这里 `?` 是驱动预处理模板的占位符，不能直接作为完整 SQL 粘贴到普通 mysql 会话执行。NULL 安全不意味着“忽略此条件”，其含义是明确比较缺失值。

## 综合条件查询

### 查询杭州或上海、薪资达标且奖金已确认的员工

```sql
SELECT id, name, city, monthly_salary, bonus
FROM employees
WHERE city IN ('杭州', '上海')
  AND monthly_salary BETWEEN 12000 AND 15000
  AND bonus IS NOT NULL
ORDER BY id;
```

返回 ID 1、3、6。王五奖金为 0，但已经确认，符合 IS NOT NULL；李四虽月薪较高，奖金缺失，仍被过滤。

### 同时处理空字符串与 NULL

```sql
SELECT id, name, email
FROM employees
WHERE (department = '研发部' OR department = '产品部')
  AND monthly_salary >= 12000
  AND (email IS NULL OR email = '')
ORDER BY id;
```

返回 ID 3、5。括号明确了“部门二选一”和“缺失形式二选一”，避免 OR 把不满足其他条件的行带入结果。

### 没填奖金与奖金为零是否一起处理？

```sql
SELECT id, name, bonus
FROM employees
WHERE COALESCE(bonus, 0) = 0
ORDER BY id;
```

返回 ID 2、3、5，与本案例的 `bonus = 0 OR bonus IS NULL` 结果一致。这样写主动合并了“未录入”和“确认零奖金”的业务区别，而且对列包函数可能影响普通索引访问。语法简短并不自动意味着含义或性能更合适。

## 条件查询与索引：入门

索引可以帮助数据库缩小查找范围，但“有 WHERE”不代表“会用索引”，用了索引也不代表一定更快。字段类型、条件、索引列顺序、数据分布及成本估算都会影响计划。

下面是可选的练习索引，首次执行时创建即可：

```sql
CREATE INDEX idx_employees_city_salary
  ON employees (city, monthly_salary);
CREATE INDEX idx_employees_hired_on
  ON employees (hired_on);
CREATE INDEX idx_employees_name
  ON employees (name);
```

| 条件写法 | 对普通 B-tree 索引的常见影响 |
| --- | --- |
| `city = '杭州' AND monthly_salary >= 12000` | 可按联合索引开头的 city 再限定薪资范围 |
| `monthly_salary >= 12000` | 不满足上述联合索引的常规最左前缀访问方式；是否采用跳跃扫描等由优化器评估 |
| `hired_on >= '2024-01-01' AND hired_on < '2025-01-01'` | 有利于直接在日期索引上定位范围 |
| `YEAR(hired_on) = 2024` | 对列应用函数，通常不能直接按原日期索引做同样的范围定位 |
| `name LIKE '张%'` | 前缀可确定，具备范围访问的可能 |
| `name LIKE '%三%'` | 前导通配符通常无法形成普通 B-tree 的选择性前缀范围，仍可能全索引扫描 |
| 字符串列与数字比较 | 隐式转换可能影响语义及索引定位 |
| `bonus IS NULL` | NULL 本身可以进入 InnoDB 索引；不是“出现 NULL 就不能用索引” |

NOT IN、NOT LIKE、`<>` 等也不能一概判定为“索引一定失效”，要结合选择性和实际计划。AND 条件的文本先后次序也不等于执行先后，不能保证“把某条件写前面就一定先过滤”。

```sql
EXPLAIN
SELECT id, name
FROM employees
WHERE city = '杭州' AND monthly_salary >= 12000;
```

先观察 `possible_keys`、`key`、`type`、`rows` 和 `Extra`：候选索引不等于实际采用索引，rows 通常是估算值。这张表只有六行，优化器可能认为全表扫描更便宜，不能据此判断索引无效，也不要为让演示“走索引”就盲目强制计划。

## MySQL 8.0 的相关用法

WHERE、IN、LIKE 和 `<=>` 并不是 8.0 才出现的语法。这里补充 8.0 可用、并能服务条件查询学习的能力；8.4 也支持这些示例，具体仍需确认小版本。

### REGEXP_LIKE：更复杂的模式匹配

MySQL 8.0 提供基于 ICU 的正则表达式函数，包括 REGEXP_LIKE。需要多种前缀、字符类别等规则时，可以在 LIKE 之外选择它：

```sql
SELECT id, name
FROM employees
WHERE REGEXP_LIKE(name, '^(张|李)', 'c')
ORDER BY id;
```

返回张三、李四。`^` 表示开头，括号与 `|` 表示候选分支，`'c'` 指定区分大小写；大小写在这个中文案例中不改变结果。它和 LIKE 的 `%`、`_` 是不同语法体系。正则并不天然比 LIKE 更快，NULL 输入也不会自动匹配。详见 [MySQL 8.0 正则表达式文档](https://dev.mysql.com/doc/refman/8.0/en/regexp.html)。

### CTE：先命名计算结果，再按结果过滤

8.0 支持公用表表达式（CTE），可以为一个查询结果命名：

```sql
WITH employee_income AS (
  SELECT id, name, monthly_salary * 12 AS annual_salary
  FROM employees
)
SELECT id, name, annual_salary
FROM employee_income
WHERE annual_salary >= 156000
ORDER BY id;
```

返回 ID 2、3、6。内层 annual_salary 已成为外层可引用的列，因此外层 WHERE 可以使用它；这与同层 SELECT 别名通常不能直接用于 WHERE 不矛盾。CTE 用于组织查询，不代表必然生成永久表或保证执行更快。语法见 [MySQL 8.0 WITH 文档](https://dev.mysql.com/doc/refman/8.0/en/with.html)。

### EXPLAIN ANALYZE：观察实际执行情况

MySQL **8.0.18 起**提供 EXPLAIN ANALYZE：

```sql
EXPLAIN ANALYZE
SELECT id, name
FROM employees
WHERE city = '杭州' AND monthly_salary >= 12000;
```

它会实际执行查询，并给出实际行数、循环和耗时等信息，与普通 EXPLAIN 的计划估算不同。先在适当环境观察 SELECT，不要把它当成完全不运行查询的展示命令。支持范围和输出以版本为准，见 [EXPLAIN 官方文档](https://dev.mysql.com/doc/refman/8.0/en/explain.html)。

8.0.13 起还支持函数索引键部分，在特定场景可以为表达式设计索引；但这不意味着任何包函数的条件都能自动利用现有普通索引。相关设计适合在索引专题结合表达式、类型和限制进一步学习，参见 [函数索引键部分说明](https://dev.mysql.com/doc/refman/8.0/en/create-index.html)。

## 练习与经典面试题

### 基础题：查询研发部且月薪至少 12000 的员工

```sql
SELECT id, name FROM employees
WHERE department = '研发部' AND monthly_salary >= 12000
ORDER BY id;
```

答案为 ID 1、2、5。再尝试将门槛改成严格大于 12000，结果只剩 ID 2，体会边界差异。

### 基础题：查询月薪在 12000 到 13000 之外的员工

```sql
SELECT id, name FROM employees
WHERE monthly_salary NOT BETWEEN 12000 AND 13000
ORDER BY id;
```

答案为 ID 2、4。两端边界属于原范围，因此 12000、13000 都不会出现在本结果中。

### 进阶题：查询 2024 年入职、邮箱未填写或为空的员工

```sql
SELECT id, name FROM employees
WHERE hired_on >= '2024-01-01'
  AND hired_on < '2025-01-01'
  AND (email IS NULL OR email = '')
ORDER BY id;
```

答案为 ID 4。缺少最后一组括号时，OR 可能让其他年份的空邮箱记录也进入结果。

### 结果预测：奖金不等于零，能否查出所有“非零或未填”记录？

```sql
SELECT id FROM employees WHERE bonus <> 0 ORDER BY id;
```

答案为 ID 1、4、6，NULL 奖金被过滤。若还要包括未填，需写 `bonus <> 0 OR bonus IS NULL`，结果增加 ID 2、5。

### 结果预测：NOT IN 中含 NULL 会怎样？

```sql
SELECT 3 IN (1, NULL) AS a,
       3 NOT IN (1, NULL) AS b,
       1 IN (1, NULL) AS c;
```

结果是 NULL、NULL、1。NOT 不会把 UNKNOWN 变成 TRUE；IN 有明确匹配项时则可以为 TRUE。

### 结果预测：UNKNOWN 与逻辑运算

```sql
SELECT TRUE OR NULL AS a,
       FALSE AND NULL AS b,
       NOT NULL AS c,
       NULL <=> NULL AS d;
```

结果为 1、0、NULL、1。不要把 SQL 的 UNKNOWN 直接类比成所有编程语言里的 false。

### 结果预测：NOT LIKE 能找到邮箱为 NULL 的人吗？

```sql
SELECT id FROM employees
WHERE email NOT LIKE '%@example.com'
ORDER BY id;
```

答案只有 ID 4。需要把未填也选中时，可以按业务写 `email NOT LIKE '%@example.com' OR email IS NULL`。这只是匹配示例，不是完整邮箱合法性校验。

### 面试题：写在前面的 AND 条件一定先执行吗？

不一定。优化器可以调整等价条件的处理方式，不能依赖短路顺序规避危险表达式。例如除数可能为零时，可以用 `金额 / NULLIF(除数, 0)` 明确处理，而不要单纯依赖把“除数不为零”写在前面；NULL 的业务后续处理仍需另定。

### 面试题：把日期列套 YEAR，结果正确就够了吗？

`YEAR(hired_on) = 2024` 对本表能表达目标年份，但普通日期索引的范围定位通常不如直接比较日期边界。先写清业务边界，再通过 EXPLAIN 和真实数据验证计划，不要把“结果一致”误认为“访问代价一致”。

## LeetCode MySQL 实战题

下面选取与本章直接相关的六道题，建议先打开官方题面自己写，再对照解法。表结构、测试数据及判题要求以官方题面为准，以下题意为简述，SQL 为本教程提供的参考解法，可用于 MySQL 8.0 / 8.4。

**这些题使用各自独立的表，不是前面的 employees 表。** 在 LeetCode 选择 MySQL 后提交查询即可；本地练习时应在独立练习库按题面创建对应表和数据。

| 官方题目 | 对应知识点 | 建议检查的边界 |
| --- | --- | --- |
| [1757：可回收且低脂的产品](https://leetcode.com/problems/recyclable-and-low-fat-products/) | `=`、AND | 两个条件是否同时成立 |
| [595：大的国家](https://leetcode.com/problems/big-countries/) | OR、`>=` | 恰好达到阈值是否保留 |
| [584：寻找用户推荐人](https://leetcode.com/problems/find-customer-referee/) | `<>`、IS NULL、OR | 没有推荐人的用户 |
| [1148：文章浏览 I](https://leetcode.com/problems/article-views-i/) | 列与列比较、DISTINCT、AS | 同一作者多次浏览自己文章 |
| [1683：无效的推文](https://leetcode.com/problems/invalid-tweets/) | 字符串函数、严格大于 | 长度恰好为 15 |
| [1527：患某种疾病的患者](https://leetcode.com/problems/patients-with-a-condition/) | LIKE、模式边界、正则 | 代码前缀出现在错误位置 |

### 可回收且低脂的产品：同时满足两个条件

`Products` 的相关列为 product_id、low_fats 和 recyclable，后两列使用 Y / N 表示是否符合条件。需要找出同时低脂且可回收的商品编号。

```sql
SELECT product_id
FROM Products
WHERE low_fats = 'Y'
  AND recyclable = 'Y';
```

关键是 AND。只满足一个条件的商品不能返回，写 OR 会放宽筛选。product_id 是主键，本题不需要为掩盖错误结果而额外加 DISTINCT。

### 大的国家：满足任一条件，并保留边界

`World` 包含 name、area、population 等列。筛选面积至少 3000000 或人口至少 25000000 的国家，返回名称、人口和面积。

```sql
SELECT name, population, area
FROM World
WHERE area >= 3000000
   OR population >= 25000000;
```

“至少”对应 `>=`，“或”对应 OR。面积恰好为 3000000 的记录应保留，即使人口未达到门槛。

可自行构造四类记录检查：只有面积达标、只有人口达标、两者都达标、两者都不达标。前三类均应返回，两者都达标也只返回一行。

### 寻找用户推荐人：不等于不包含 NULL

`Customer` 包含 id、name、referee_id。需要返回推荐人不是 2 的用户，以及没有推荐人的用户。

```sql
SELECT name
FROM Customer
WHERE referee_id <> 2
   OR referee_id IS NULL;
```

只写 `referee_id <> 2` 会漏掉 NULL；写 `referee_id NOT IN (2)` 也一样。业务要求明确包含“没有推荐人”，所以应显式增加 IS NULL。

MySQL 还可以写成 NULL 安全比较的取反：

```sql
SELECT name
FROM Customer
WHERE NOT (referee_id <=> 2);
```

referee_id 为 NULL 时，`NULL <=> 2` 为 FALSE，取反为 TRUE。初学时优先掌握第一种写法，更容易直接对应业务含义。

### 文章浏览 I：列之间比较，再对作者去重

`Views` 的相关列为 article_id、author_id、viewer_id、view_date，表中允许重复记录。查询至少看过自己一篇文章的作者，输出列名为 id，按 id 升序排列。

```sql
SELECT DISTINCT author_id AS id
FROM Views
WHERE author_id = viewer_id
ORDER BY id;
```

这里比较的是同一行中的两个字段，不是和固定用户编号比较。作者可能多次浏览自己的文章，因此需要对最终输出的 author_id 去重。

如果 SELECT 中额外包含 article_id 或 view_date，DISTINCT 就变成对多列组合去重，可能再次出现同一作者多行；返回字段应严格符合题目要求。

### 无效的推文：按字符数判断，注意严格大于

`Tweets` 包含 tweet_id、content。内容超过 15 个字符才算无效，等于 15 仍然有效。

```sql
SELECT tweet_id
FROM Tweets
WHERE CHAR_LENGTH(content) > 15;
```

本题输入字符限制使 LENGTH 与 CHAR_LENGTH 在给定字符范围内可能得到相同结果，但“字符数量”的意图用 CHAR_LENGTH 更清楚。不要将这个结论直接推广到中文、emoji 等多字节输入。

本地可以额外检查 14、15、16 个字符三种输入，只有最后一种应返回。这个边界检查比只看题面的长短两个样例更能发现 `>= 15` 的错误。

### 患某种疾病的患者：匹配代码前缀，而不是任意子串

`Patients` 包含 patient_id、patient_name、conditions。conditions 由空格分隔的疾病代码组成，目标是找出至少有一个代码以 DIAB1 开头的患者。

```sql
SELECT patient_id, patient_name, conditions
FROM Patients
WHERE conditions LIKE 'DIAB1%'
   OR conditions LIKE '% DIAB1%';
```

代码可以位于字符串开头，也可以出现在某个空格后。不能只写 `LIKE '%DIAB1%'`，否则 `XDIAB100` 这种内部含有相同子串、代码本身却不以 DIAB1 开头的情况也会被选中。

MySQL 8.0 / 8.4 可以用正则把“开头或空格之后”写得更集中：

```sql
SELECT patient_id, patient_name, conditions
FROM Patients
WHERE REGEXP_LIKE(conditions, '(^| )DIAB1');
```

这里故意不在 DIAB1 后要求字符串结束，因为题目要求的是**代码前缀**：DIAB100 也需要匹配。该写法根据题目“空格分隔”的规则设计；如果实际业务允许制表符等其他分隔符，需要重新定义匹配规则。

| 自拟边界数据 | 应否选中 | 原因 |
| --- | --- | --- |
| `DIAB100 MYOP` | 是 | 首个代码前缀符合 |
| `ACNE DIAB100` | 是 | 空格后的代码前缀符合 |
| `XDIAB100` | 否 | 只是代码内部出现子串 |
| `DIAB201` | 否 | 前缀不同 |
| 空字符串 | 否 | 没有符合的代码 |

### 做题时先检查什么？

先确定返回列及列名，再把题意拆成明确条件；随后检查重复、NULL、等于边界和模式位置，最后确认是否要求排序。需要 ORDER BY 时明确写出，允许任意顺序时不要依赖当前样例的展示顺序。

可以按本节顺序完成六道题，再回到员工案例把条件改写一遍：商品双条件对应“研发部且在杭州”；推荐人缺失对应“奖金不为零或尚未录入”；疾病代码边界对应“按明确格式匹配标识”。这样更容易将刷题经验迁移到实际开发。


上一章：[SELECT：查询基础](./mysql-select.md)。

下一章：[排序与分页：ORDER BY 和 LIMIT](./mysql-order-pagination.md)。
