---
title: 第五章：DML 数据操作
icon: database
---

# DML：新增、修改与删除数据

DDL 定义表结构，DML（Data Manipulation Language，数据操作语言）操作表中的记录。本章重点学习 `INSERT`、`UPDATE`、`DELETE`，并使用少量 `SELECT` 检查结果。教学中常把查询单独称为 DQL；MySQL 官方的广义数据操作语句分类也包含 SELECT，不必把分类差异当成语法差异。

示例以 MySQL 8.4、InnoDB 为基准，使用独立练习库 `devtrail_dml_lab`。初始化需要建库建表权限，后续数据操作需要相应的 SELECT、INSERT、UPDATE、DELETE 权限。不要直接在生产库运行练习 SQL。

## 1. 准备练习环境

```sql
SELECT @@hostname, @@port, CURRENT_USER();

CREATE DATABASE devtrail_dml_lab
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE devtrail_dml_lab;

CREATE TABLE products (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  sku VARCHAR(32) NOT NULL,
  name VARCHAR(120) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  stock INT UNSIGNED NOT NULL DEFAULT 0,
  status TINYINT UNSIGNED NOT NULL DEFAULT 1,
  remark VARCHAR(500) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uk_products_sku (sku),
  CONSTRAINT chk_dml_products_price CHECK (price >= 0),
  CONSTRAINT chk_dml_products_status CHECK (status IN (0, 1))
) ENGINE=InnoDB;
```

`sku` 是唯一商品编码，`status` 约定 0 为下架、1 为在售。初始化脚本只需执行一次；如果库名已存在，先确认它是否是之前的练习环境，不要直接删库重建。

## 2. INSERT：新增记录

### 插入一条记录

```sql
INSERT INTO products (sku, name, price, stock)
VALUES ('KB-001', '机械键盘', 299.90, 50);

SELECT LAST_INSERT_ID() AS new_product_id;
SELECT id, sku, name, price, stock, status, remark
FROM products WHERE sku = 'KB-001';
```

列名和 VALUES 中的值按位置一一对应。`id` 由自增生成；`status` 使用默认值 1；`remark` 使用 NULL；时间列使用各自默认值。不能把字符串 `NULL` 当作 SQL 的 NULL。

**开发中应显式写列名**，不要依赖 `INSERT INTO products VALUES (...)` 的列顺序，否则新增字段后旧代码容易出错。字符串用单引号，数字通常不加引号，不要依赖数据库隐式转换修正错误输入。

`LAST_INSERT_ID()` 在当前连接内读取最近成功产生的自增值；应在相同连接中紧接着读取，不要通过 `SELECT MAX(id)` 猜测新记录 ID。多行插入通常返回本次生成的第一个自增值，不代表可以据此推导所有 ID 连续。

### 一次插入多条记录

```sql
INSERT INTO products (sku, name, price, stock, remark)
VALUES
  ('MS-001', '无线鼠标', 99.00, 100, NULL),
  ('PD-001', '鼠标垫', 29.90, 200, '大号'),
  ('CB-001', '连接线', 19.90, 0, DEFAULT);
```

批量插入可以减少客户端往返，但不是越大越好。按数据量、单行大小、锁时间和 `max_allowed_packet` 等限制分批，不要一次拼接无限增长的 SQL。普通 InnoDB INSERT 遇到重复键等错误通常会使该语句失败；使用 IGNORE 等特殊处理时行为不同。

### 从查询结果插入：INSERT ... SELECT

```sql
CREATE TABLE product_snapshots (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  source_product_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  captured_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB;

INSERT INTO product_snapshots (source_product_id, name, price)
SELECT id, name, price
FROM products
WHERE status = 1;
```

目标列与查询列的数量、顺序和类型需要对应。此例没有限制每个商品只能有一份快照，重复执行会新增快照；如果业务要求幂等，需要另外设计唯一键和冲突策略。

## 3. 唯一键冲突：报错、更新还是忽略？

### 普通 INSERT：重复就报错

再次插入 `KB-001` 会违反唯一约束。一般业务应捕获并处理重复键错误，而不是先查一次不存在就假定一定能插入；并发请求仍然可能同时尝试写入。

### ON DUPLICATE KEY UPDATE：存在则更新

```sql
INSERT INTO products (sku, name, price, stock)
VALUES ('KB-001', '机械键盘升级版', 329.90, 60) AS incoming
ON DUPLICATE KEY UPDATE
  name = incoming.name,
  price = incoming.price;
```

如果 sku 不存在则插入；若与既有唯一键冲突则更新本例列出的 name、price。**这里不会把已有 stock 改成 60**，因为更新分支没有写 stock。冲突由主键或唯一索引决定，不是根据任意相同字段判断。

这是 MySQL 的 Upsert 写法。多个唯一索引可能引入复杂的冲突语义，应先明确哪个键代表业务身份。示例使用新行别名引用待插入值，避免沿用已弃用的 `VALUES(列名)` 引用写法。详见 [官方冲突更新说明](https://dev.mysql.com/doc/refman/8.4/en/insert-on-duplicate.html)。

### INSERT IGNORE 与 REPLACE 不宜当作通用补救

`INSERT IGNORE` 会将部分错误变成警告，例如跳过唯一键冲突；也可能使部分无效值按规则调整后写入。需要明确接受这种行为，并在操作后及时 `SHOW WARNINGS`，不能简单理解成“只忽略重复”。

`REPLACE` 遇到主键或唯一键冲突具有删除冲突行再插入的语义，可能影响自增 ID、默认值、触发器与外键级联；它不是只修改指定字段的 UPDATE。普通业务更新通常优先使用明确的 UPDATE 或冲突更新。

## 4. UPDATE：修改记录

### 按条件修改指定列

先用同样的 WHERE 查看目标，再执行修改：

```sql
SELECT id, sku, price FROM products WHERE sku = 'MS-001';

UPDATE products
SET price = 89.90,
    remark = '活动价'
WHERE sku = 'MS-001';

SELECT id, sku, price, remark FROM products WHERE sku = 'MS-001';
```

`SET` 的多个赋值之间用逗号分隔，不写 AND。没有出现在 SET 中的普通字段不会被主动重写，自动维护时间列等机制除外。**省略 WHERE 会更新整张表**，有 WHERE 也可能匹配很多行，条件本身仍然需要核对。

预查询有助于发现写错条件，但不会自动锁住目标集合，并发环境下它与 UPDATE 之间数据仍可能变化。需要一致性时应结合事务、锁或带条件的原子更新。

### 在原值上修改：防止库存扣成负数

```sql
UPDATE products
SET stock = stock - 2
WHERE sku = 'KB-001'
  AND status = 1
  AND stock >= 2;

SELECT ROW_COUNT() AS changed_rows;
```

这是一次带库存条件的原子更新，避免应用先 SELECT 库存、再把计算结果无条件写回造成丢失更新。若成功修改 1 行，表示满足条件并完成扣减；0 行可能是商品不存在、下架或库存不足，需要按业务处理，不能一律当作系统异常。

它只保证这次数据库修改的条件判断和写入，并不解决请求重复提交。若同一订单可能重试，还需要业务唯一键、订单状态等幂等机制。`ROW_COUNT()` 要紧接写语句在同一连接读取，不要先插入其他 SQL。

### 批量更新与 CASE

```sql
UPDATE products
SET price = CASE sku
  WHEN 'MS-001' THEN 79.90
  WHEN 'PD-001' THEN 25.90
  ELSE price
END
WHERE sku IN ('MS-001', 'PD-001');
```

这比在应用里逐行发两次请求更集中，但批量大小仍需控制。ELSE 避免未覆盖值变成 NULL；WHERE 负责限定目标，不应只写 CASE 就让整表参与更新。

## 5. DELETE：删除记录

```sql
SELECT id, sku, stock FROM products
WHERE sku = 'CB-001' AND stock = 0;

DELETE FROM products
WHERE sku = 'CB-001' AND stock = 0;

SELECT ROW_COUNT() AS deleted_rows;
```

DELETE 删除整条记录，不是把某一列清空；要清空可空备注列，应写 `UPDATE products SET remark = NULL WHERE ...`。`DELETE FROM products` 没有 WHERE 时会删除所有记录，但表定义仍在。

有关联数据时，删除可能被外键阻止，或按照已配置的级联规则影响其他记录。不要为了让删除成功就随意关闭外键检查。

### 逻辑删除：先标记再隐藏

如果业务需要保留商品记录，可以将它下架：

```sql
UPDATE products SET status = 0 WHERE sku = 'PD-001';
SELECT id, sku, name FROM products WHERE status = 1;
```

本例 status 表示下架，并不等同于完整的逻辑删除设计。真正采用 `deleted_at` 等字段做逻辑删除时，所有查询、关联、唯一约束和恢复流程都要配套考虑。逻辑删除不是数据库自动提供的“回收站”。

### 大批量删除：限制每批规模

下面是独立场景示例，不要求顺序练习时执行：

```sql
DELETE FROM product_snapshots
WHERE captured_at < '2026-01-01 00:00:00'
ORDER BY id
LIMIT 1000;
```

适用于单表 DELETE，按确定顺序分批处理，每批单独提交并观察负载，直到符合条件的记录处理完。按业务配置清理截止时间，并为条件评估合适索引。LIMIT 只能限制数量，不能证明选中的对象就是你想删除的对象；也不适用于所有多表语法。

## 6. 事务：让一组操作一起成功或失败

### 先验证回滚

下面操作后执行 ROLLBACK，不保留本次改动：

```sql
START TRANSACTION;

UPDATE products
SET price = 1.00
WHERE sku = 'KB-001';

SELECT sku, price FROM products WHERE sku = 'KB-001';

ROLLBACK;

SELECT sku, price FROM products WHERE sku = 'KB-001';
```

事务内当前连接能看到自己的修改，回滚后恢复原值。普通 `autocommit=1` 模式下，单独成功执行的写语句通常已经提交，事后再输入 ROLLBACK 无法撤销它。

### 商品扣减与流水一起写入

先在事务外建立流水表，避免 DDL 隐式提交业务事务：

```sql
CREATE TABLE stock_movements (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  request_no VARCHAR(64) NOT NULL,
  product_id BIGINT UNSIGNED NOT NULL,
  quantity_delta INT NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uk_stock_movements_request (request_no),
  CONSTRAINT fk_dml_movement_product
    FOREIGN KEY (product_id) REFERENCES products (id)
) ENGINE=InnoDB;
```

下面是一段**应用控制流程伪代码，不是可直接粘贴的一段 SQL**：

1. 在同一个数据库连接上开始事务
2. 执行带 sku、status、stock &gt;= 2 条件的库存扣减
3. 如果影响行数不是 1：回滚并返回业务失败
4. 插入 stock_movements，写入商品 ID、-2 和本次唯一请求号
5. 如果流水插入或其他步骤报错：回滚并处理错误
6. 全部成功：提交

唯一请求号可以帮助阻止重复记账；若因重复键失败，应回滚本次库存扣减，再核查此前请求的状态。不要吞掉异常后继续提交。事务、连接中断后的结果确认和业务幂等是相互配合的机制，不能仅靠“用了事务”解决全部问题。

MySQL 中一条语句报错并不总意味着整个事务已经自动结束。应用应按错误类型处理并显式决定回滚；死锁、锁等待超时等还需要有界重试和幂等策略。

## 7. 安全更新、影响行数与参数化

### 安全更新模式只能辅助防误操作

```sql
SELECT @@session.sql_safe_updates;
SET SESSION sql_safe_updates = 1;
```

它可阻止部分不使用键条件或 LIMIT 的 UPDATE、DELETE，具体判断也受执行计划影响。有 WHERE 不代表一定通过，通过检查也不代表业务条件正确。遇到错误应先检查条件与索引，不要习惯性关闭保护。详见 [MySQL 客户端安全更新说明](https://dev.mysql.com/doc/refman/8.4/en/mysql-tips.html)。

### 为什么 UPDATE 显示 0 行？

可能根本没匹配到记录，也可能匹配到了但新旧值相同。客户端或驱动是否使用 `CLIENT_FOUND_ROWS` 会影响返回的是匹配行数还是实际改变行数，自动更新时间等也可能影响结果。不要把所有 UPDATE 的 0 行一律解释为“记录不存在”。

前面的库存扣减非零且条件受唯一 sku 限制，才有较清晰的 0 或 1 语义。Upsert 的影响行数规则与普通 UPDATE 也不同，不应套用同一判断。

### 应用中使用参数化 SQL

```sql
-- 应用驱动的预处理语句模板，不是直接粘贴到 mysql 客户端运行的语句
UPDATE products SET price = ? WHERE sku = ?;
```

通过驱动绑定参数，不把用户输入拼接进 SQL。参数绑定用于值，表名、列名通常不能用同样的占位符替代；动态标识符应从预先允许的集合中选择。具体占位符形式因语言和驱动而异。

## 8. 常见问题速查

| 问题 | 常见原因 | 处理思路 |
| --- | --- | --- |
| `Duplicate entry` | 主键或唯一键冲突 | 明确业务身份，选择拒绝重复或 Upsert |
| `Data too long` | 超出字符串列上限 | 核对字符数和字节数，按业务规则拒绝或做结构变更 |
| `Column ... cannot be null` | NOT NULL 字段显式传入 NULL | 检查输入、绑定参数和默认值规则 |
| `Check constraint ... is violated` | 值不符合 CHECK | 按业务约束修正数据 |
| 外键错误 | 引用记录不存在或父记录被引用 | 确认写入、删除顺序与外键规则 |
| 修改 0 行 | 没匹配或值没变，也可能受驱动计数规则影响 | 核对实例、条件、旧值及客户端配置 |
| 修改范围过大 | WHERE 缺失、条件过宽或逻辑分组错误 | 提交前核对目标及影响行数，使用合适事务 |
| 写入成功却读不到 | 事务未提交、连接库不一致、过滤条件或读副本延迟等 | 先检查连接、事务状态和查询条件 |

条件混用 AND、OR 时应明确加括号，例如 `WHERE status = 1 AND (sku = 'KB-001' OR sku = 'MS-001')`，不要依靠直觉推测运算优先级。

## 9. 本章速查与练习

| 需求 | 核心语法 |
| --- | --- |
| 新增 | `INSERT INTO 表名 (列...) VALUES (值...)` |
| 批量新增 | `INSERT INTO 表名 (列...) VALUES (...), (...)` |
| 查询结果写入 | `INSERT INTO 目标表 (列...) SELECT ...` |
| 存在则更新 | `INSERT ... ON DUPLICATE KEY UPDATE ...` |
| 修改 | `UPDATE 表名 SET 列 = 值 WHERE 条件` |
| 删除 | `DELETE FROM 表名 WHERE 条件` |
| 开始事务 | `START TRANSACTION` |
| 提交 / 回滚 | `COMMIT` / `ROLLBACK` |

可以依次练习：新增一个唯一 SKU 的商品；按 SKU 调整价格；在库存足够时扣减；在事务中修改后回滚；先下架再查询验证；最后仅删除自己新增的练习商品。如果商品已有库存流水，先理解外键依赖再安排删除。

写 DML 时，先明确“修改哪条记录、改变什么、失败怎么处理”，再编写 SQL。涉及真实数据的操作，还应确认连接对象、条件、预期影响行数与提交边界。

上一章：[DDL：数据库与表结构管理](./mysql-ddl.md)。进一步查阅：[MySQL 数据操作语句](https://dev.mysql.com/doc/refman/8.4/en/sql-data-manipulation-statements.html)。

下一章：[SELECT：查询基础](./mysql-select.md)。
