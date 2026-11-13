---
title: SELECT：查询基础
icon: database
---

# SELECT：查询基础

## 为什么需要 SELECT？它解决什么问题？

数据写入表以后，应用还需要把它读出来：员工列表要展示姓名和部门，工资页面要计算年薪，下拉框要列出不重复的部门，列表分页只需要返回其中几行。SELECT 将“表中存了什么”转换为“这次业务需要看到什么”。

它既能读取字段，也能计算表达式、调用函数、重命名结果列、去重和限制返回数量。普通 SELECT 生成查询结果，不会把计算值自动写回原表。本章先学习单表查询的输出方式，复杂筛选、分组和关联可以在后续继续展开。

本章以 MySQL 8.4 为基准。以下代码按小节顺序执行；除初始化建库、建表和写入测试数据外，其余示例用于读取结果。文中的结果均由本章固定测试数据推导，实际列宽和小数显示格式可能因客户端而异。

## 准备案例数据库与测试数据

### 建立独立练习环境

初始化需要具备建库、建表和写入权限的账号；只执行后续查询时，使用具备对应 SELECT 权限的账号即可。

```sql
CREATE DATABASE devtrail_select_lab
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE devtrail_select_lab;

CREATE TABLE employees (
  id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  department VARCHAR(50) NOT NULL,
  city VARCHAR(50) NOT NULL,
  monthly_salary DECIMAL(10,2) NOT NULL,
  bonus DECIMAL(10,2) NULL,
  email VARCHAR(254) NULL,
  hired_on DATE NOT NULL
) ENGINE=InnoDB;

INSERT INTO employees
  (id, name, department, city, monthly_salary, bonus, email, hired_on)
VALUES
  (1, '张三', '研发部', '杭州', 12000.00, 2000.00, 'zhangsan@example.com', '2024-03-15'),
  (2, '李四', '研发部', '上海', 15000.00, NULL, 'lisi@example.com', '2023-07-01'),
  (3, '王五', '产品部', '杭州', 13000.00, 0.00, NULL, '2025-01-10'),
  (4, '赵六', '市场部', '北京', 10000.00, 1000.00, '', '2024-09-20'),
  (5, '钱七', '研发部', '杭州', 12000.00, NULL, NULL, '2025-06-01'),
  (6, '孙八', '产品部', '上海', 13000.00, 1500.00, 'sunba@example.com', '2023-11-08');
```

如果数据库已存在，先确认是否是之前的练习环境，再选择 `USE devtrail_select_lab` 查看数据；不要重复运行 INSERT，也不要为了重新练习直接删除不明用途的数据库。

### 案例数据与字段含义

| id | name | department | city | monthly_salary | bonus | email | hired_on |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 张三 | 研发部 | 杭州 | 12000.00 | 2000.00 | zhangsan@example.com | 2024-03-15 |
| 2 | 李四 | 研发部 | 上海 | 15000.00 | NULL | lisi@example.com | 2023-07-01 |
| 3 | 王五 | 产品部 | 杭州 | 13000.00 | 0.00 | NULL | 2025-01-10 |
| 4 | 赵六 | 市场部 | 北京 | 10000.00 | 1000.00 | 空字符串 | 2024-09-20 |
| 5 | 钱七 | 研发部 | 杭州 | 12000.00 | NULL | NULL | 2025-06-01 |
| 6 | 孙八 | 产品部 | 上海 | 13000.00 | 1500.00 | sunba@example.com | 2023-11-08 |

`monthly_salary` 是月薪，`bonus` 是本次奖金，`hired_on` 是入职日期。测试数据故意保留了重复部门、重复月薪、NULL 奖金、零奖金和空邮箱，方便观察它们在查询中的区别。这里约定 NULL 奖金表示尚未录入，0 表示已确认没有奖金，两者含义不同。

## SELECT 的基本语法与执行结果

从一张表读取数据的基本写法是：

```sql
SELECT 列或表达式, 列或表达式
FROM 表名;
```

实际示例：

```sql
SELECT id, name, department
FROM employees
ORDER BY id;
```

| id | name | department |
| --- | --- | --- |
| 1 | 张三 | 研发部 |
| 2 | 李四 | 研发部 |
| 3 | 王五 | 产品部 |
| 4 | 赵六 | 市场部 |
| 5 | 钱七 | 研发部 |
| 6 | 孙八 | 产品部 |

SELECT 后面的列表决定“返回哪些列”；FROM 指定“从哪里读取”。多个项目用英文逗号分隔，最后一个项目后面不加逗号；一条语句通常以分号结束，换行只用于排版。

查询结果可以理解为一张临时展示的表，包含列名和若干结果行，不会因此创建一张永久业务表。即使表中有数据，筛选后也可能返回零行；零行和返回一行 NULL 不是同一件事。

本章经常使用 `ORDER BY id`，只是为了让案例输出顺序稳定。**没有 ORDER BY 时，不能依赖返回顺序，也不能假定默认按主键排序。** SQL 关键字通常不区分大小写，统一大写只是为了阅读方便。

## 查询常量

常量是直接写在 SQL 中的固定值，不需要来自某张表。

```sql
SELECT 100 AS amount, 'Hello MySQL' AS message, NULL AS unknown_value;
```

| amount | message | unknown_value |
| --- | --- | --- |
| 100 | Hello MySQL | NULL |

MySQL 允许省略 FROM，这条语句直接产生一行结果。数字通常不加引号，字符串使用单引号。AS 用于给结果列命名，稍后单独解释。

常量也可以与字段一起查询：

```sql
SELECT id, name, '在职员工' AS record_type
FROM employees
ORDER BY id;
```

这里每个员工结果行都会附带相同的 `record_type`。它只是本次输出的标签，没有向 employees 新增字段或写入该值。

## 查询表达式

表达式由字段、常量和运算符组成，数据库可以在读取时直接计算。

```sql
SELECT id, name, monthly_salary,
       monthly_salary * 12 AS annual_salary,
       monthly_salary + bonus AS salary_with_bonus
FROM employees
ORDER BY id;
```

| id | name | monthly_salary | annual_salary | salary_with_bonus |
| --- | --- | --- | --- | --- |
| 1 | 张三 | 12000.00 | 144000.00 | 14000.00 |
| 2 | 李四 | 15000.00 | 180000.00 | NULL |
| 3 | 王五 | 13000.00 | 156000.00 | 13000.00 |
| 4 | 赵六 | 10000.00 | 120000.00 | 11000.00 |
| 5 | 钱七 | 12000.00 | 144000.00 | NULL |
| 6 | 孙八 | 13000.00 | 156000.00 | 14500.00 |

年薪示例仅为月薪乘 12，不包含奖金或其他薪酬规则。`monthly_salary + bonus` 遇到 NULL 奖金时也为 NULL，数据库不会自动把未知值当成 0。

```sql
SELECT 10 + 3 AS sum_value,
       10 / 4 AS quotient,
       10 DIV 4 AS integer_quotient,
       10 % 4 AS remainder,
       (10 + 3) * 2 AS grouped_value;
```

结果分别是 13、2.5、2、2、26，具体小数位显示以客户端为准。`/` 是除法，`DIV` 是整数除法，`%` 是取余。复杂运算加括号明确意图；字符串拼接使用 CONCAT，不要把 `+` 当作拼接符，否则可能发生数值转换。

## 查询函数

函数用于执行已有的计算规则，可以处理常量，也可以逐行处理字段。

| 函数 | 用途 | 示例 |
| --- | --- | --- |
| `CONCAT(...)` | 拼接字符串 | `CONCAT(name, ' / ', department)` |
| `CHAR_LENGTH(...)` | 字符数 | `CHAR_LENGTH(name)` |
| `LENGTH(...)` | 编码字节数 | `LENGTH(name)` |
| `ROUND(数值, 小数位)` | 四舍五入，细节与数值类型有关 | `ROUND(monthly_salary / 30, 2)` |
| `COALESCE(a, b, ...)` | 返回第一个非 NULL 值 | `COALESCE(email, '未填写')` |
| `DATE_FORMAT(日期, 格式)` | 按格式输出日期字符串 | `DATE_FORMAT(hired_on, '%Y-%m')` |
| `NOW()` | 当前会话时区下的日期时间 | `NOW()` |
| `VERSION()` | 服务端版本 | `VERSION()` |

```sql
SELECT id,
       CONCAT(name, ' / ', department) AS employee_label,
       CHAR_LENGTH(name) AS name_chars,
       DATE_FORMAT(hired_on, '%Y-%m') AS hired_month
FROM employees
ORDER BY id
LIMIT 2;
```

| id | employee_label | name_chars | hired_month |
| --- | --- | --- | --- |
| 1 | 张三 / 研发部 | 2 | 2024-03 |
| 2 | 李四 / 研发部 | 2 | 2023-07 |

`DATE_FORMAT` 改变这次输出的形式，不会把原来的 DATE 列改成字符串列。NOW、VERSION 等结果取决于执行环境，不应期待每次与文档完全一致。

```sql
SELECT COUNT(*) AS employee_count,
       COUNT(bonus) AS known_bonus_count
FROM employees;
```

结果为 6 和 4。COUNT 是聚合函数，将一组行汇总成一个结果：COUNT(*) 统计行数，COUNT(bonus) 忽略 bonus 为 NULL 的行，但会计入奖金为 0 的行。这里先认识差异，分组统计后续再展开。

## 查询所有字段：SELECT *

```sql
SELECT *
FROM employees
ORDER BY id;
```

在本章表结构中，`*` 展开为全部八个普通可见字段，结果对应前面的案例数据表。它不表示只返回一行，而是返回所有选中列；行数由查询条件、LIMIT 等共同决定。

临时查看数据时很方便，固定接口中通常应列出需要的字段，以免表结构变化影响结果、读取不需要的大字段或把不应展示的信息带到应用中。MySQL 的不可见列等特殊机制也意味着星号不能简单理解为无条件包含所有物理列。

## 查询指定字段：SELECT column

```sql
SELECT name
FROM employees
ORDER BY id;
```

结果只有 name 一列，依次为张三、李四、王五、赵六、钱七、孙八。查询一个字段只是减少列数，并不会把六名员工合成一条记录。

```sql
SELECT 'name' AS literal_name
FROM employees
ORDER BY id;
```

这里会返回六行固定字符串 `name`，因为单引号表示字符串常量。要读取字段，直接写 `name`，或使用标识符引用 `` `name` ``。

## 查询多个字段

```sql
SELECT name, department, monthly_salary
FROM employees
ORDER BY id;
```

SELECT 列表控制输出列的顺序，即使表定义中 monthly_salary 排在更后面，也可以把它放到第一个查询项目：

```sql
SELECT monthly_salary, name, department
FROM employees
ORDER BY id;
```

列之间必须有逗号。字段、常量、表达式和函数可以混在同一个 SELECT 列表中，不需要拆成多次查询。

## 字段别名：AS

别名为本次查询的输出列起一个名称，不会永久修改字段名。

```sql
SELECT name AS employee_name,
       department AS department_name,
       monthly_salary * 12 AS annual_salary
FROM employees
ORDER BY id;
```

结果列名为 employee_name、department_name 和 annual_salary。对计算表达式尤其建议命名，方便应用按清晰的字段名读取，而不是依赖 `monthly_salary * 12` 这样的原始表达式文本。

中文展示别名可以使用反引号：

```sql
SELECT name AS `员工姓名`, monthly_salary AS `月薪`
FROM employees
ORDER BY id;
```

AS 通常可以省略，但建议保留。比如 `SELECT name department FROM employees;` 并不是查询两个字段，而是给 name 起别名 department，漏写逗号可能让错误悄悄变成合法语句。

别名可以用于 ORDER BY：

```sql
SELECT id, name, monthly_salary * 12 AS annual_salary
FROM employees
ORDER BY annual_salary DESC, id;
```

但通常不能在同层 WHERE 中引用 SELECT 别名，也不能直接在同一个 SELECT 列表的另一个表达式里把它当作已经存在的字段。需要时重复表达式或使用子查询，不要将 SQL 文本从左到右的排列误认为逐项赋值执行。

注意引用方式：`ORDER BY annual_salary` 或反引号引用的是结果列，`ORDER BY 'annual_salary'` 则是按同一个字符串常量排序，不能达到按年薪排序的目的。详见 [MySQL 列别名说明](https://dev.mysql.com/doc/refman/8.4/en/problems-with-alias.html)。

## 表别名：table AS alias

```sql
SELECT e.id, e.name, e.department
FROM employees AS e
ORDER BY e.id;
```

e 是 employees 在本条语句中的简短名称，`e.name` 表示从这个表读取 name 字段。查询结果与不用表别名时一致，数据库里也不会多出一张 e 表。

表别名可以减少重复书写，在多表查询时还可以区分相同字段名的来源。为表指定别名后，本查询块中应统一使用别名限定字段，不要再混写 `employees.name`。`e.*` 表示读取 e 的全部可见字段。

字段别名命名“输出列”，表别名命名“数据来源”，两者作用不同。单表可以不写表别名，多表时通常更有价值。

## 查询结果去重：DISTINCT

### 对单个字段去重

```sql
SELECT DISTINCT department
FROM employees
ORDER BY department;
```

结果只有产品部、市场部、研发部这三个不同值，具体字符串排序遵循列的排序规则。多名员工都属于研发部，但结果只保留一次。

DISTINCT 只对本次结果去重，不会删除表内记录，employees 依然有六行。

### 对多个字段组成的组合去重

```sql
SELECT DISTINCT department, city
FROM employees
ORDER BY department, city;
```

本案例返回五种组合：产品部与杭州、产品部与上海、市场部与北京、研发部与杭州、研发部与上海，具体顺序由排序规则决定。张三和钱七的“研发部 + 杭州”相同，因此合并为一条结果。

**DISTINCT 作用于完整的 SELECT 结果列组合，不是只对紧跟其后的一个字段去重。** 如果加上唯一 id：

```sql
SELECT DISTINCT id, department
FROM employees
ORDER BY id;
```

仍返回六行，因为每个 id 都不同。去重还受字符串排序规则影响，不能简单理解为只比较原始字节。NULL 在 DISTINCT 中可以合并为一个结果值，但这不表示普通的 `NULL = NULL` 会返回真。

## 限制返回行数：LIMIT

### 返回固定数量的行

```sql
SELECT id, name, monthly_salary
FROM employees
ORDER BY id
LIMIT 3;
```

| id | name | monthly_salary |
| --- | --- | --- |
| 1 | 张三 | 12000.00 |
| 2 | 李四 | 15000.00 |
| 3 | 王五 | 13000.00 |

LIMIT 3 表示最多返回三行，不足三行时返回实际可用的行，不会补齐。LIMIT 0 返回零行；`SELECT * ... LIMIT 3` 仍是全部可见字段，只限制结果行数。

### 跳过部分记录，实现基础分页

```sql
SELECT id, name
FROM employees
ORDER BY id
LIMIT 3 OFFSET 3;
```

跳过三行后取三行，返回 id 为 4、5、6 的员工。MySQL 还支持：

```sql
SELECT id, name
FROM employees
ORDER BY id
LIMIT 3, 3;
```

逗号写法为 `LIMIT 偏移量, 行数`，OFFSET 写法为 `LIMIT 行数 OFFSET 偏移量`，两者顺序容易混淆。页码从 1 开始时，`偏移量 = (页码 - 1) × 每页条数`；这是应用侧计算公式，不能把中文公式原样写进 SQL。

### LIMIT 应当配合确定的排序

```sql
SELECT id, name, monthly_salary
FROM employees
ORDER BY monthly_salary DESC, id ASC
LIMIT 3;
```

返回李四、王五、孙八。月薪并列时再用唯一 id 排序，避免只有月薪排序时并列记录顺序不确定。

LIMIT 限制输出数量，不保证数据库只扫描同样数量的记录。偏移很大时仍可能处理大量前序记录，实际业务需结合索引和游标分页评估。即便排序确定，多次分页查询之间如果有新增、删除或排序字段变化，也可能出现页间重复或遗漏；分页一致性还与事务、查询方案有关。

## 理解 NULL 在查询结果中的表现

### NULL、0 和空字符串分别代表什么？

```sql
SELECT id, name, bonus, email
FROM employees
ORDER BY id;
```

李四的 bonus 是 NULL，表示本案例中“奖金尚未录入”；王五的 bonus 是 0，表示“已确认没有奖金”。王五与钱七的 email 是 NULL，赵六的 email 是空字符串，三种情况不能混为一谈。

命令行通常将 SQL NULL 显示为 `NULL`，图形客户端可能显示为灰色标记或空白；仅凭显示空白无法判断底层值。字符串 `'NULL'` 只是四个字母组成的普通文本，也不是 SQL NULL。

### 判断是否缺失要用 IS NULL

```sql
SELECT id, name, email IS NULL AS email_is_null,
       email = '' AS email_is_empty
FROM employees
ORDER BY id;
```

| id | name | email_is_null | email_is_empty |
| --- | --- | --- | --- |
| 1 | 张三 | 0 | 0 |
| 2 | 李四 | 0 | 0 |
| 3 | 王五 | 1 | NULL |
| 4 | 赵六 | 0 | 1 |
| 5 | 钱七 | 1 | NULL |
| 6 | 孙八 | 0 | 0 |

普通比较涉及 NULL 时，结果通常也是 NULL，表示未知，而不是简单的真或假。因此不要写 `email = NULL`；使用 `email IS NULL` 或 `email IS NOT NULL`。MySQL 的 `<=>` 是 NULL 安全相等运算符，需要比较两个可能为 NULL 的值时可以了解它。

下面先使用一个简单 WHERE，只返回邮箱缺失的两人：

```sql
SELECT id, name FROM employees WHERE email IS NULL ORDER BY id;
```

NULL 的基础规则可参阅 [MySQL 官方 NULL 教程](https://dev.mysql.com/doc/refman/8.4/en/working-with-null.html)。

### 计算或展示时明确如何处理缺失值

```sql
SELECT id, name,
       monthly_salary + bonus AS original_total,
       monthly_salary + COALESCE(bonus, 0) AS total_if_missing_is_zero,
       COALESCE(email, '未填写') AS email_display
FROM employees
ORDER BY id;
```

COALESCE 为查询提供替代输出，不会将原表的 NULL 改成 0 或文字。`COALESCE(email, '未填写')` 不会替换赵六的空字符串，因为空字符串不是 NULL。如果展示规则明确要求两者统一显示，可以写：

```sql
SELECT id, name,
       COALESCE(NULLIF(email, ''), '未填写') AS email_display
FROM employees
ORDER BY id;
```

NULLIF 在 email 等于空字符串时返回 NULL，再由 COALESCE 提供展示文本。此处不会自动清理只包含空格的内容，输入规范化仍需要单独约定。

把缺失奖金按 0 计算是业务决定，不能为了让结果“看起来完整”就默认这样处理；否则可能掩盖尚未录入的数据。

## 用一条查询串起本章知识

```sql
SELECT e.id AS employee_id,
       e.name AS employee_name,
       e.department,
       'CNY' AS currency,
       e.monthly_salary * 12 AS annual_salary,
       COALESCE(NULLIF(e.email, ''), '未填写') AS email_display
FROM employees AS e
ORDER BY e.monthly_salary DESC, e.id
LIMIT 3;
```

这条语句从员工表读取指定字段，给表和输出列起别名，附加币种常量，计算年薪，处理展示用缺失值，再按确定顺序返回三名员工。它体现了 SELECT 最常见的用途：**按业务需要组织输出，而不是把整张表原样搬给应用。**

上一章：[DML：新增、修改与删除](./mysql-dml.md)。进一步查阅：[MySQL SELECT 语法](https://dev.mysql.com/doc/refman/8.4/en/select.html)。

下一章：[MySQL 条件查询：WHERE 与条件表达式](./mysql-where.md)。
