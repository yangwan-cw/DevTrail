---
title: MySQL 常见函数：数据处理与内置函数
icon: database
---

# MySQL 常见函数：数据处理与内置函数

## MySQL 函数概述：什么是函数？为什么需要函数？

函数接收参数并按一定规则产生结果。例如将姓名和部门拼成展示标签、计算入职年限、处理缺失邮箱，或给部门内员工排名。把这些计算放在查询里，可以减少重复处理，直接返回业务需要的结果。

本章先学习常用内置函数，再展开 MySQL 8.0 的窗口函数、累计统计与移动平均。基础案例沿用 [SELECT 章节](./mysql-select.md)的 `devtrail_select_lab.employees`，适用于 MySQL 8.0 / 8.4；小版本新增能力会单独说明。标题不加序号。

```sql
USE devtrail_select_lab;
SELECT VERSION();
SELECT id, name, department, monthly_salary, bonus, email, hired_on
FROM employees ORDER BY id;
```

普通 `SELECT 函数(字段)` 只计算查询输出，不会自动修改原表。需要持久保存时必须明确写 INSERT 或 UPDATE，并遵守前面章节的变更规则。

## 函数的分类：标量、聚合与窗口

| 类别 | 如何计算 | 典型例子 | 对结果行数的常见影响 |
| --- | --- | --- | --- |
| 标量函数 | 对当前行的参数计算 | CONCAT、ROUND、DATE_FORMAT | 普通明细查询中仍逐行输出 |
| 聚合函数 | 对一组输入行汇总 | COUNT、SUM、AVG、MAX、MIN | GROUP BY 后通常每组一行 |
| 窗口函数 | 参考与当前行相关的多行计算 | ROW_NUMBER、LAG、SUM ... OVER | 通常保留明细行，并附加统计结果 |

SUM 既可以作普通聚合，也可以加 OVER 作窗口聚合；“是否加 OVER、窗口怎样定义”决定它如何计算。CASE 是 SQL 条件表达式，不是普通函数调用，但实际开发中通常和条件函数一起学习。

## 字符串函数：拼接、截取、长度、替换与清理

| 写法 | 用途 | 示例结果 |
| --- | --- | --- |
| `CONCAT('张三', ' / ', '研发部')` | 拼接多个值 | `张三 / 研发部` |
| `CONCAT_WS('-', 'A', NULL, 'B')` | 以第一个参数为分隔符，跳过其后的 NULL 参数 | `A-B` |
| `SUBSTRING('MySQL', 2, 3)` | 从第 2 个字符取 3 个字符 | `ySQ` |
| `LEFT('MySQL', 2)` | 取左侧字符 | `My` |
| `RIGHT('MySQL', 3)` | 取右侧字符 | `SQL` |
| `CHAR_LENGTH('数据库')` | 字符数 | 3 |
| `LENGTH('数据库')` | 字节数 | utf8mb4 下为 9 |
| `REPLACE('a-b-b', 'b', 'c')` | 替换指定子串 | `a-c-c` |
| `TRIM('  hello  ')` | 默认去除两端普通空格 | `hello` |
| `LOWER('MySQL')` / `UPPER('MySQL')` | 转小写 / 大写 | `mysql` / `MYSQL` |

SUBSTRING 的正向位置从 1 开始，不是常见编程语言里的 0。字符函数通常按字符处理，但组合 emoji 的可见数量不一定等于字符数；具体长度语义见[数据类型章节](./mysql-data-types.md)。

```sql
SELECT id,
       CONCAT(name, ' / ', department) AS employee_label,
       LEFT(name, 1) AS name_prefix,
       COALESCE(NULLIF(TRIM(email), ''), '未填写') AS email_display
FROM employees
ORDER BY id;
```

TRIM 默认不等于清理所有 Unicode 空白、制表符或换行，REPLACE 也不等于正则替换。清理外部数据时应先规定具体规则，再选择函数；MySQL 8.0 还提供 REGEXP_REPLACE 等正则处理能力。

`CONCAT('邮箱：', NULL)` 返回 NULL。CONCAT_WS 会跳过分隔符之后的 NULL，但不会跳过空字符串；分隔符自身为 NULL 时仍返回 NULL。完整规则见 [MySQL 字符串函数](https://dev.mysql.com/doc/refman/8.0/en/string-functions.html)。

## 数值函数：舍入、取整、绝对值与取余

```sql
SELECT ROUND(12.345, 2) AS rounded_value,
       TRUNCATE(12.345, 2) AS truncated_value,
       CEIL(-1.2) AS ceiling_value,
       FLOOR(-1.2) AS floor_value,
       ABS(-8) AS absolute_value,
       MOD(10, 3) AS remainder;
```

结果依次为 **12.35、12.34、-1、-2、8、1**，小数显示格式可能不同。

- ROUND 用于舍入；对十进制精确数，中间值采用远离零的规则，例如 ROUND(-1.5) 为 -2。近似浮点输入的舍入可能受表示与实现影响。
- TRUNCATE 丢弃指定小数位之后的部分，不是按大小向下取整，`TRUNCATE(-1.9, 0)` 为 -1。
- CEIL 向正无穷取整，FLOOR 向负无穷取整，所以负数时不能简单理解为“截掉小数”。
- MOD 返回余数，不能与取平均或整数除法混淆。

`ROUND(金额, 2)` 表达计算舍入，`FORMAT(金额, 2)` 主要用于展示并返回带格式的字符串，后者不应当作后续精确计算的金额类型。金额仍需合理的 DECIMAL 字段与业务舍入规范。参考 [数学函数](https://dev.mysql.com/doc/refman/8.0/en/mathematical-functions.html)。

## 日期与时间函数

### 当前时间与时区

```sql
SELECT CURRENT_DATE() AS today,
       NOW(3) AS current_time_ms,
       UTC_TIMESTAMP(3) AS utc_time_ms,
       @@session.time_zone AS session_time_zone;
```

NOW 根据会话时区返回当前日期时间，参数 3 表示毫秒精度，最多支持 6 位小数秒；NOW 在同一条语句中通常使用同一个语句开始时间。执行结果与运行时刻有关，不是文档发布日期的固定值。

DATETIME 不保存时区标识，TIMESTAMP 存取涉及会话时区转换；它们都不是“随便写入就自动知道用户所在时区”。使用 CONVERT_TZ 转换命名时区时，还要确认服务器时区表已正确加载，参数无效或必要时区数据缺失可能返回 NULL。

### 日期加减、日期差与完整时间差

```sql
SELECT DATE_ADD('2026-10-21', INTERVAL 7 DAY) AS next_week,
       DATE_SUB('2026-10-21', INTERVAL 1 MONTH) AS previous_month,
       DATEDIFF('2026-10-22 00:01:00', '2026-10-21 23:59:00') AS calendar_days,
       TIMESTAMPDIFF(MINUTE,
         '2026-10-21 23:59:00', '2026-10-22 00:01:00') AS elapsed_minutes;
```

结果为 **2026-10-28、2026-09-21、1、2**。

DATEDIFF(a, b) 使用日期部分计算 a 减 b，忽略时分秒。TIMESTAMPDIFF(unit, start, end) 计算从 start 到 end 的指定单位差，参数方向与 DATEDIFF 不同，且返回整数单位，不能将它简单理解为保留任意精度的时间间隔。

月份和年份不是固定秒数，月末加月也涉及日历调整；不要用“天数 / 365”直接当作精确周岁或完整工龄。

```sql
SELECT id, name,
       TIMESTAMPDIFF(YEAR, hired_on, '2026-10-21') AS completed_service_years
FROM employees
ORDER BY id;
```

基于固定参考日，员工 ID 1～6 的完整年数为 **2、3、1、2、1、2**。

### 解析与格式化

```sql
SELECT DATE_FORMAT('2026-10-21 14:05:09', '%Y-%m-%d %H:%i:%s') AS display_time,
       STR_TO_DATE('21/10/2026', '%d/%m/%Y') AS parsed_date;
```

DATE_FORMAT 将日期时间输出为字符串；STR_TO_DATE 根据格式解析输入。`%m` 是月份，`%i` 才是分钟，大小写与格式字符不能凭直觉乱写。无效日期、零日期及部分非法值的处理受版本、SQL 模式和输入类型影响，应校验并检查错误或警告。参见 [日期时间函数](https://dev.mysql.com/doc/refman/8.0/en/date-and-time-functions.html)。

## 条件判断：IF、IFNULL、NULLIF 与 CASE WHEN

| 写法 | 含义 | 例子 |
| --- | --- | --- |
| `IF(条件, 真分支, 假分支)` | 二选一；条件为 NULL 时走假分支 | `IF(bonus > 0, '有奖金', '其他')` |
| `IFNULL(a, b)` | a 为 NULL 时返回 b，否则返回 a | `IFNULL(email, '未填写')` |
| `NULLIF(a, b)` | a 与 b 相等时返回 NULL，否则返回 a | `NULLIF(email, '')` |
| `CASE WHEN ... THEN ... ELSE ... END` | 多分支条件表达式 | 按薪资划分档位 |

```sql
SELECT id, name,
       CASE
         WHEN bonus IS NULL THEN '尚未录入'
         WHEN bonus = 0 THEN '确认无奖金'
         ELSE '有奖金'
       END AS bonus_status,
       CASE
         WHEN monthly_salary >= 15000 THEN '高薪'
         WHEN monthly_salary >= 12000 THEN '常规'
         ELSE '其他'
       END AS salary_level
FROM employees
ORDER BY id;
```

CASE 选择第一个符合条件的分支，所以范围较高的薪资阈值先判断；若先判断大于等于 12000，15000 的员工也会提前落入该分支。不写 ELSE 且没有条件成立时返回 NULL。

还有 `CASE 表达式 WHEN 值 THEN ... END` 的简单形式，适合枚举映射。IF 函数与存储程序中的 `IF ... THEN ... END IF` 语句是不同语法，不能混用。

## 类型转换：CAST 与 CONVERT

```sql
SELECT CAST('123' AS SIGNED) AS integer_value,
       CAST('123.45' AS DECIMAL(10,2)) AS decimal_value,
       CAST('2026-10-21' AS DATE) AS date_value,
       CONVERT('123.45', DECIMAL(10,2)) AS converted_decimal,
       CONVERT('数据库' USING utf8mb4) AS utf8_text;
```

CAST 明确表达目标类型；CONVERT 既支持指定类型，也支持 USING 字符集的转换形式。MySQL 整数转换常用 SIGNED / UNSIGNED，不要照搬其他数据库的任意 CAST 类型名。

显式转换能说明意图，但不能替代输入合法性验证：`'123abc'` 转数字可能出现截断警告，行为还与上下文和模式有关。负数转 UNSIGNED 也不能理解为“自动限制为 0”。紧接语句执行 SHOW WARNINGS 可以查看相关警告。

CAST 还可能改变小数位、比较方式和表达式结果类型。字符集转换不是修复历史乱码的万能操作，应先确认原始字节对应的编码。参见 [CAST 与 CONVERT 官方说明](https://dev.mysql.com/doc/refman/8.0/en/cast-functions.html)。

## NULL 处理：COALESCE、IFNULL 与 NULLIF

```sql
SELECT COALESCE(NULL, '', '默认值') AS first_non_null,
       IFNULL(NULL, 0) AS fallback_value,
       NULLIF(0, 0) AS null_when_equal;
```

结果依次为 **空字符串、0、NULL**。COALESCE 返回第一个非 NULL 值，空字符串和 0 都不会被自动跳过；IFNULL 只处理两个参数；NULLIF 用于将符合条件的特殊值转换为 NULL。

清理与展示可以组合：

```sql
SELECT id, name,
       COALESCE(NULLIF(TRIM(email), ''), '未填写') AS email_display
FROM employees ORDER BY id;
```

也可以防止零分母：

```sql
SELECT 100 / NULLIF(0, 0) AS undefined_ratio;
```

结果为 NULL，表示当前没有可计算的比率；是否再显示为 0 或“不可计算”是业务决定。不要为了消除 NULL 就把“数据缺失”“真实为零”“分母为零”混成同一状态。

这些表达式的返回类型会结合参数或分支类型推导，混合数字与字符串可能影响后续计算和排序。金额回退优先用数值 0，不要随意混入“暂无”等展示文本。

## JSON 函数：提取、判断与修改

### 准备可复现文档

以下使用会话变量，不修改前面案例表；应在同一个连接按顺序执行：

```sql
SET @profile = JSON_OBJECT(
  'name', '张三',
  'age', 28,
  'tags', JSON_ARRAY('mysql', 'backend'),
  'contact', JSON_OBJECT('email', 'zhangsan@example.com')
);
```

JSON 路径以 `$` 表示根节点，`$.name` 访问对象成员，`$.tags[0]` 访问数组第一个元素，数组下标从 0 开始。

### 提取值与检查路径

```sql
SELECT JSON_EXTRACT(@profile, '$.name') AS name_json,
       JSON_UNQUOTE(JSON_EXTRACT(@profile, '$.name')) AS name_text,
       JSON_EXTRACT(@profile, '$.tags[0]') AS first_tag,
       JSON_CONTAINS_PATH(@profile, 'one', '$.contact.email') AS has_email_path,
       JSON_TYPE(JSON_EXTRACT(@profile, '$.age')) AS age_type;
```

name_json 是 JSON 字符串，常显示为 `"张三"`；name_text 是去掉 JSON 引号的 SQL 字符串；first_tag 为 JSON 字符串 `"mysql"`；路径存在返回 1，age_type 为 INTEGER。

JSON 列常用 `列名->'$.name'` 表示提取 JSON，`列名->>'$.name'` 表示提取并去引号。该简写对左侧列标识符有语法要求，因此对本例会话变量使用函数形式更清楚。

路径不存在通常提取到 SQL NULL；路径存在但值为 JSON null，则是另一种情况：

```sql
SET @nullable_json = '{"nickname": null}';
SELECT JSON_CONTAINS_PATH(@nullable_json, 'one', '$.nickname') AS nickname_exists,
       JSON_TYPE(JSON_EXTRACT(@nullable_json, '$.nickname')) AS nickname_type,
       JSON_EXTRACT(@nullable_json, '$.missing') IS NULL AS missing_is_sql_null;
```

结果为 1、字符串 `NULL`、1。这里的 JSON_TYPE 返回文本标签 `NULL`，不是 SQL NULL；需要区分“字段不存在”“JSON 值为 null”和“SQL 列本身为 NULL”。提取规则见 [JSON 搜索函数](https://dev.mysql.com/doc/refman/8.0/en/json-search-functions.html)。

### 判断合法性与修改文档

```sql
SELECT JSON_VALID('{"name":"张三"}') AS valid_json,
       JSON_VALID('{name:张三}') AS invalid_json;

SET @profile = JSON_SET(@profile, '$.age', 29, '$.city', '杭州');
SET @profile = JSON_REMOVE(@profile, '$.contact');
SELECT @profile;
```

JSON_VALID 结果为 1、0；修改后年龄为 29，新增 city，移除 contact。JSON_SET 对适用路径设置或新增值，JSON_INSERT 只在适用的不存在路径插入，JSON_REPLACE 只替换已有路径；嵌套路径不成立时不能假定它们自动创建任意中间结构。

这些修改函数返回新文档，单独 SELECT 不会持久更新 JSON 列。真正改表数据要写 `UPDATE 表 SET JSON列 = JSON_SET(JSON列, ...) WHERE ...`。字符串 `'[1,2]'` 不会仅因看起来像数组就自动成为 JSON 数组，需要用 JSON_ARRAY 或明确转换。参见 [JSON 修改函数](https://dev.mysql.com/doc/refman/8.0/en/json-modification-functions.html)。

常用筛选属性若总在 JSON 中提取，需评估独立列、生成列或表达式索引，不要默认 JSON 查询可以免费高效索引。

## 其他实用函数：UUID 与数据库信息

```sql
SELECT UUID() AS new_uuid,
       DATABASE() AS current_database,
       VERSION() AS server_version,
       USER() AS client_identity,
       CURRENT_USER() AS matched_account,
       CONNECTION_ID() AS connection_id;
```

UUID 用于生成标识，不适合当作密码或安全令牌。随机性、泄露信息、索引局部性和分布式 ID 需求需要另行评估，不是把所有自增主键替换为 UUID 就能解决。

MySQL 8.0 支持 UUID 与 16 字节二进制形式转换：

```sql
SET @uuid_value = UUID();
SELECT @uuid_value,
       OCTET_LENGTH(UUID_TO_BIN(@uuid_value)) AS binary_bytes,
       BIN_TO_UUID(UUID_TO_BIN(@uuid_value)) AS restored_uuid;
```

长度为 16，恢复后的 UUID 与原值对应。若使用带 swap_flag 的转换形式，写入和读取需使用一致设置，且其优化假设与 UUID 类型有关；不要对任意 UUID 格式盲目套用。参考 [MySQL 实用函数](https://dev.mysql.com/doc/refman/8.0/en/miscellaneous-functions.html)。

DATABASE 在未选择默认库时可能返回 NULL；CURRENT_USER 与 USER 的区别见[账号权限章节](./mysql-administration.md)。

## 函数在 SELECT、WHERE、ORDER BY 中的使用

```sql
SELECT id, name,
       COALESCE(NULLIF(TRIM(email), ''), '未填写') AS email_display,
       ROUND(monthly_salary / 30, 2) AS daily_salary_estimate
FROM employees
WHERE hired_on >= '2024-01-01'
  AND hired_on < '2025-01-01'
ORDER BY (bonus IS NULL), bonus DESC, id;
```

SELECT 中处理输出，WHERE 中按原日期范围筛选，ORDER BY 中将 NULL 奖金放最后，再按奖金降序。原始数据返回张三、赵六；“月薪 / 30”只是估算，不等于真实薪酬结算规则。

`WHERE YEAR(hired_on) = 2024` 虽能表达同年筛选，但对列套函数可能无法直接利用原日期索引做同样的范围访问。不能因此说函数一出现就“索引必然失效”：还要看函数索引、生成列、优化器和实际计划。SELECT 仅作展示计算也不等同于破坏 WHERE 索引访问。

## 窗口函数进阶：保留明细，同时参考多行

MySQL 8.0 引入窗口函数。它非常适合“部门内排名”“每位员工与部门均薪比较”“相邻日期差”“累计销售额”等需求。

### OVER、PARTITION BY、ORDER BY 与窗口边界

```sql
SELECT id, name, department, monthly_salary,
       AVG(monthly_salary) OVER (PARTITION BY department) AS department_avg,
       COUNT(*) OVER (PARTITION BY department) AS department_count
FROM employees
ORDER BY id;
```

六位员工仍然输出六行，研发部每个人旁边都附带均薪 13000 和人数 3，产品部附带均薪 13000 和人数 2。这与 GROUP BY 每部门一行不同。

| 窗口组成 | 作用 |
| --- | --- |
| `OVER (...)` | 声明按窗口方式计算 |
| `PARTITION BY department` | 将输入行按部门划分计算范围，不将明细压缩成组 |
| 窗口内 `ORDER BY` | 确定排名、前后关系或累计顺序 |
| `ROWS` / `RANGE` frame | 对使用 frame 的函数确定当前行的具体计算区间 |
| 查询最外层 `ORDER BY` | 决定最终结果展示顺序 |

不写 PARTITION BY 时，当前查询块的输入行整体属于一个分区；不写窗口 ORDER BY 时，不应期待排名或前后行具有确定业务顺序。

### ROW_NUMBER、RANK 与 DENSE_RANK

```sql
SELECT id, name, monthly_salary,
       ROW_NUMBER() OVER (ORDER BY monthly_salary DESC, id) AS row_no,
       RANK() OVER (ORDER BY monthly_salary DESC) AS salary_rank,
       DENSE_RANK() OVER (ORDER BY monthly_salary DESC) AS dense_salary_rank
FROM employees
ORDER BY monthly_salary DESC, id;
```

| id | name | monthly_salary | row_no | salary_rank | dense_salary_rank |
| --- | --- | --- | --- | --- | --- |
| 2 | 李四 | 15000.00 | 1 | 1 | 1 |
| 3 | 王五 | 13000.00 | 2 | 2 | 2 |
| 6 | 孙八 | 13000.00 | 3 | 2 | 2 |
| 1 | 张三 | 12000.00 | 4 | 4 | 3 |
| 5 | 钱七 | 12000.00 | 5 | 4 | 3 |
| 4 | 赵六 | 10000.00 | 6 | 6 | 4 |

ROW_NUMBER 给每行不同编号，要明确并列规则；RANK 并列后跳号；DENSE_RANK 并列后不跳号。这里故意只在 ROW_NUMBER 中加 id，若在 RANK 或 DENSE_RANK 中也加唯一 id，同薪员工就不再是完整排序键相同的并列行。

### 每部门 Top N：先计算，再在外层筛选

```sql
WITH ranked AS (
  SELECT id, name, department, monthly_salary,
         ROW_NUMBER() OVER (
           PARTITION BY department ORDER BY monthly_salary DESC, id
         ) AS rn
  FROM employees
)
SELECT id, name, department, monthly_salary
FROM ranked
WHERE rn <= 2
ORDER BY department, rn;
```

这表示每部门最多两名员工。若需要“最高两档薪资的全部员工”，应改成只按薪资排序的 DENSE_RANK，可能返回超过两人。

MySQL 不能在同层 WHERE 中直接筛选窗口结果，也不能照搬其他数据库的 QUALIFY；CTE 或子查询是常见写法。WHERE 先决定进入窗口的行，窗口计算后再外层筛选，与“先排名全体再筛某员工”有不同含义。

### LAG 与 LEAD：上一条、下一条

```sql
SELECT id, name, hired_on,
       LAG(name) OVER (ORDER BY hired_on, id) AS previous_hire,
       LEAD(name) OVER (ORDER BY hired_on, id) AS next_hire
FROM employees
ORDER BY hired_on, id;
```

入职顺序为李四、孙八、张三、赵六、王五、钱七；第一人的 previous_hire 为 NULL，最后一人的 next_hire 为 NULL。它们引用的是指定排序中的相邻行，不是 id 减一、加一。

`LAG(字段, 1, 默认值)` 中的默认值用于不存在前一行，并不替换“前一行字段本身是 NULL”的情况。偏移参数及允许形式有版本限制，常见场景使用非负整数常量即可；本章不使用已不允许的负偏移写法。

### 累计值与移动平均：建立独立销售数据

```sql
CREATE TEMPORARY TABLE function_daily_sales (
  sale_day DATE NOT NULL PRIMARY KEY,
  amount DECIMAL(10,2) NOT NULL
);
INSERT INTO function_daily_sales (sale_day, amount) VALUES
  ('2026-10-01', 100.00),
  ('2026-10-02', 200.00),
  ('2026-10-04', 300.00),
  ('2026-10-05', 400.00);

SELECT sale_day, amount,
       SUM(amount) OVER (
         ORDER BY sale_day
         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
       ) AS running_total,
       ROUND(AVG(amount) OVER (
         ORDER BY sale_day
         ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
       ), 2) AS recent_three_rows_avg
FROM function_daily_sales
ORDER BY sale_day;
```

| sale_day | amount | running_total | recent_three_rows_avg |
| --- | --- | --- | --- |
| 2026-10-01 | 100.00 | 100.00 | 100.00 |
| 2026-10-02 | 200.00 | 300.00 | 150.00 |
| 2026-10-04 | 300.00 | 600.00 | 200.00 |
| 2026-10-05 | 400.00 | 1000.00 | 300.00 |

UNBOUNDED PRECEDING 表示分区开头，CURRENT ROW 表示当前行，2 PRECEDING 表示向前两条记录。起始位置不足三行时，只按已有记录计算。

### ROWS 与 RANGE：最近三行不等于最近三天

上面的数据缺少 10 月 3 日，所以最后一行“最近三行”覆盖 10 月 2、4、5 日，并不是连续三天。按日期值范围计算，可以写：

```sql
SELECT sale_day, amount,
       ROUND(AVG(amount) OVER (
         ORDER BY sale_day
         RANGE BETWEEN INTERVAL 2 DAY PRECEDING AND CURRENT ROW
       ), 2) AS recent_three_calendar_days_avg
FROM function_daily_sales
ORDER BY sale_day;
```

四行均值依次为 **100、150、250、350**。这里按当前日期及之前两天范围内**实际存在的行**计算，缺失日期不会自动作为零参与分母。需要三天完整日历平均时，应先补齐日期、按规则补零，再计算。

ROWS 按排序后行的位置划定 frame，RANGE 按排序键的值范围划定，值偏移形式对 ORDER BY 表达式数量和类型有限制；不是把任意多列窗口的 ROWS 换成 RANGE 就一定合法。

### 默认 frame 与 LAST_VALUE 的陷阱

对使用 frame 的窗口函数，有 ORDER BY 而不显式指定 frame 时，默认覆盖分区开头到当前排序值及其并列行，通常相当于 `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`。

```sql
SELECT sale_day, amount,
       LAST_VALUE(amount) OVER (ORDER BY sale_day) AS default_last,
       LAST_VALUE(amount) OVER (
         ORDER BY sale_day
         ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING
       ) AS partition_last
FROM function_daily_sales
ORDER BY sale_day;
```

本表日期唯一，default_last 每行就是本行 amount；partition_last 则四行都是 400。LAST_VALUE 取的是当前 frame 的末尾，不一定是整个分区的末尾。类似地，累计 SUM 若不明确 frame，排序键相同的并列行可能一起进入累计结果，出现数值“跳一段”的现象。

ROW_NUMBER、排名、LAG / LEAD 等函数并不是都按 frame 计算，不能认为增加 ROWS 就能改变它们所有行为。官方说明见 [窗口边界](https://dev.mysql.com/doc/refman/8.4/en/window-functions-frames.html)和[窗口函数](https://dev.mysql.com/doc/refman/8.0/en/window-function-descriptions.html)。

### 其他分析能力与复用窗口

NTILE(n) 可以将有序行尽量均匀分为 n 桶；PERCENT_RANK、CUME_DIST 用于相对排名和累计分布，业务含义与“求精确百分位数”并不相同，不能仅凭函数名称替代需求分析。

多个计算使用相同规则时可以命名窗口：

```sql
SELECT sale_day, amount,
       SUM(amount) OVER w AS running_total,
       AVG(amount) OVER w AS running_average
FROM function_daily_sales
WINDOW w AS (
  ORDER BY sale_day
  ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
)
ORDER BY sale_day;
```

WINDOW 子句用于定义可复用规则，不是创建永久对象。窗口计算可能需要排序、缓存或临时存储，外层 LIMIT 并不保证只计算同样少的输入行。MySQL 8.0 / 8.4 也不支持所有其他数据库的窗口特性，例如 COUNT(DISTINCT ...) OVER 等写法不能直接照搬，具体限制见 [窗口函数限制](https://dev.mysql.com/doc/refman/8.0/en/window-function-restrictions.html)。

临时表仅当前连接可见，练习结束后可执行 `DROP TEMPORARY TABLE function_daily_sales;`。

## MySQL 函数常见的坑

| 问题 | 容易产生的误解 | 开发建议 |
| --- | --- | --- |
| 隐式类型转换 | 字符串与数字混用也一定按预期比较 | 按业务类型校验、绑定参数，必要时明确 CAST |
| NULL 传播 | CONCAT、算术会自动忽略空值 | 明确缺失值业务口径，使用适当的 COALESCE |
| 字符长度 | LENGTH 一定等于用户看到的字数 | 区分字节、码点和可见字形 |
| 日期精度 | 23:59:59 一定覆盖当天所有时刻 | 用下一日或下一周期起点构造排除上界 |
| 会话时区 | NOW、时间戳在不同连接一定完全一致 | 统一连接时区与存储约定 |
| ROUND 与 FORMAT | 展示格式和数值结果等价 | 算术使用数值类型，展示格式放在合适层 |
| 函数与索引 | 对列套函数一定免费，或一定不能索引 | 观察表达式、索引定义与实际 EXPLAIN |
| 窗口排序 | OVER 的 ORDER BY 会保证输出顺序 | 查询末尾仍写展示 ORDER BY |
| 窗口边界 | 最近三行就是最近三天，LAST_VALUE 总是分区最后一行 | 明确 ROWS / RANGE 与 frame |
| 处理位置 | 排名后取前几名与先过滤后排名相同 | 用 CTE 明确各层输入和输出 |

## 综合案例与经典面试题

### 员工展示：缺失值、薪资档位与部门对比

```sql
SELECT id, name, department,
       COALESCE(NULLIF(TRIM(email), ''), '未填写') AS email_display,
       CASE WHEN monthly_salary >= 13000 THEN '达标' ELSE '未达标' END AS salary_label,
       ROUND(monthly_salary - AVG(monthly_salary)
         OVER (PARTITION BY department), 2) AS difference_from_department_avg
FROM employees
ORDER BY department, monthly_salary DESC, id;
```

研发部张三、李四、钱七相对部门均薪的差额分别为 -1000、2000、-1000；产品部与市场部员工差额均为 0。这是保留每人明细的组内比较，不需要将部门聚合结果与原表手工拼接。

### 实际开发：同比、环比之前先对齐时间粒度

LAG(amount) 只表示上一条记录。要计算日环比，先按天汇总并决定缺失日期如何处理；月同比则要匹配上一年同月，不应在月份缺失时机械使用 LAG(..., 12)。同一查询先聚合到明确粒度，再在外层做窗口计算更容易核对结果。

### 经典问题速查

| 问题 | 答案要点 |
| --- | --- |
| CONCAT 包含 NULL 会怎样？ | 通常整体返回 NULL；CONCAT_WS 跳过分隔符后的 NULL，但不跳过空字符串 |
| IFNULL 和 NULLIF 有什么区别？ | 前者为空时补值，后者相等时变为空 |
| DATEDIFF 和 TIMESTAMPDIFF 参数方向相同吗？ | 不同，前者第一参数减第二参数，后者按 start 到 end 计算 |
| FLOOR(-1.2) 与 TRUNCATE(-1.2, 0) 相同吗？ | 不同，分别为 -2 与 -1 |
| GROUP BY 与 PARTITION BY 都会减少结果行吗？ | 普通分组汇总通常每组一行，窗口分区本身不压缩明细 |
| LAG 的默认值会替换上一行的 NULL 吗？ | 不会，它用于偏移行不存在 |
| 给 DENSE_RANK 加唯一 id 会怎样？ | 改变并列判断，同薪也可能被分成不同排名 |
| LAST_VALUE 为什么看起来总是当前值？ | 可能使用了只到当前值的默认 frame |
| JSON_EXTRACT 取不到路径与 JSON null 相同吗？ | 不同，需结合路径存在与 JSON_TYPE 判断 |
| 在 SELECT 里调用函数会修改表吗？ | 普通计算不会，需要明确写入语句才能持久修改 |

可以自行练习：按员工输出完整工龄；清理空邮箱展示；查询每部门前三名并规定并列策略；按销售日计算累计额与三天窗口平均；再用默认 frame 和显式 frame 对比 LAST_VALUE。每个练习都先写出统计单位、排序和空值口径，再验证边界。

上一章：[MySQL 分组查询与聚合统计](./mysql-group-by.md)。

下一章：[MySQL 连接查询：JOIN 与多表关联](./mysql-join.md)。
