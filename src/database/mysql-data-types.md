---
title: 第二章：MySQL 数据类型
icon: database
---

# MySQL 数据类型

## 为什么要选择合适的类型？

类型决定允许保存的值、比较规则、精度和存储成本。金额、时间和手机号虽然都能写成字符串，却有不同的业务约束。选择时先考虑数据含义和取值范围，再考虑存储与索引。

## 整数与布尔值

| 类型 | 字节数 | 有符号范围 | 常见用途 |
| --- | --- | --- | --- |
| `TINYINT` | 1 | -128～127 | 小范围状态 |
| `SMALLINT` | 2 | -32768～32767 | 较小计数 |
| `MEDIUMINT` | 3 | -8388608～8388607 | 中等范围整数 |
| `INT` | 4 | -2147483648～2147483647 | 数量、常规整数 |
| `BIGINT` | 8 | -2^63～2^63-1 | 大范围标识符 |

`UNSIGNED` 表示不接受负值，相同字节数下最大值变为 `2^(位数)-1`。例如 `TINYINT UNSIGNED` 是 0～255。自增值不保证连续，事务回滚、失败插入等都可能留下空缺，不适合作为连续业务流水号。

`INT(11)` 中的 11 不是数值范围，也不是分配 11 字节；整数显示宽度已弃用，新表直接写 `INT`。

MySQL 的 `BOOL` / `BOOLEAN` 是 `TINYINT(1)` 的别名，`TRUE`、`FALSE` 对应 1、0，但类型本身仍可保存其他整数。需要限制时增加 `CHECK (is_active IN (0, 1))`。

### 整数类型开发中怎么选？

先估算业务允许的最大值，再选覆盖它的类型。例如状态为 0～10 时 `TINYINT UNSIGNED` 足够；数量可能超过 255 时不要用它。`INT UNSIGNED` 范围为 0～4294967295，可用于上限在此范围内的库存或计数；增长更大时再考虑 BIGINT。不要只因为当前库存只有 20，就把长期累计销量限制在 255。

ID 若使用 BIGINT，需要同时确认应用语言、驱动及 JSON 接口能安全表达该范围；例如 JavaScript 的普通 Number 不能精确表示所有 BIGINT，跨接口可能需要字符串。

## 精确小数与浮点数

| 类型 | 特点 | 用途 |
| --- | --- | --- |
| `DECIMAL(p,s)` | 十进制精确数，p 为总位数、s 为小数位数 | 金额、费率 |
| `FLOAT` | 单精度近似数 | 可接受误差的测量值 |
| `DOUBLE` | 双精度近似数 | 科学计算、统计测量 |

`DECIMAL(10,2)` 有 10 位十进制数字，其中 2 位小数，整数部分最多 8 位。有符号范围是 -99999999.99～99999999.99。它不能保证任意位数的输入都原样保存，超过小数精度仍可能发生舍入；超范围处理也与 SQL 模式有关。

金额通常选 `DECIMAL`，或在业务明确约定最小货币单位后使用整数。不要用 `FLOAT` / `DOUBLE` 保存需要精确结算的金额，因为二进制浮点表示会引入近似误差。

### DECIMAL(p,s) 的两个数字怎么定？

先确定最小计量单位，再确定整数部分最多几位，最后令 `p = 整数位数 + s`：

| 业务要求 | 可选定义 | 推导 |
| --- | --- | --- |
| 单价最高 999999.99 元，精确到分 | `DECIMAL(8,2)` | 6 位整数 + 2 位小数 |
| 余额最高 9999999999.99 元，精确到分 | `DECIMAL(12,2)` | 10 位整数 + 2 位小数 |
| 比例按 0～1 保存，保留 4 位小数 | `DECIMAL(5,4)` | 1 位整数 + 4 位小数，另加 CHECK 限定 0～1 |

负号和小数点不计入 p；`DECIMAL(8,2)` 不是“8 位整数再加 2 位小数”。MySQL 的 DECIMAL 最多 65 位总精度、小数位最多 30 位且不能超过总精度。实际项目还要明确超出小数位时如何舍入、汇总后的金额上限是否大于单价上限，并在后端使用适当的十进制计算类型。

## 字符串、文本与二进制：长度到底怎么选？

### 先记住：不同类型的“大小”单位不同

| 声明 | 数字表示什么 | 例子 |
| --- | --- | --- |
| `VARCHAR(50)` | 最多 50 个字符 | 50 个普通汉字可以放下，不需要写成 150 |
| `CHAR(2)` | 固定长度字符语义，长度为 2 个字符 | 两位国家或地区代码 |
| `VARBINARY(50)` | 最多 50 个字节 | 保存原始二进制数据 |
| `BINARY(16)` | 固定 16 字节，不足时补 `0x00` | 按约定编码的二进制 UUID |
| `TEXT` | 容量上限按字节计算，最多 65535 字节 | 简介、文章内容等文本 |

**业务要求“最多 50 个字”，通常先考虑 `VARCHAR(50)`，不要因为中文通常占 3 字节就写成 `VARCHAR(150)`。** 还要和产品约定“字数”如何计算：一个看起来完整的 emoji 或带组合符号的字形可能由多个 Unicode 码点构成，数据库字符数不一定等于用户眼睛看到的字数。

### 字符数、字节数和编码是什么关系？

字符是内容单位，字节是存储单位，字符集决定字符怎样编码。本教程使用 `utf8mb4`：ASCII 字母和数字通常每个 1 字节，常见汉字通常每个 3 字节，部分字符（例如 `😀`）每个 4 字节。不是所有字符都固定占 4 字节。

```sql
SET NAMES utf8mb4;
SELECT
  CHAR_LENGTH('abc') AS ascii_chars, LENGTH('abc') AS ascii_bytes,
  CHAR_LENGTH('数据库') AS chinese_chars, LENGTH('数据库') AS chinese_bytes,
  CHAR_LENGTH('😀') AS emoji_chars, LENGTH('😀') AS emoji_bytes;
```

在上述字符集下，结果依次为 `3 / 3`、`3 / 9`、`1 / 4`。`CHAR_LENGTH()` 统计字符数，`LENGTH()`（也叫 `OCTET_LENGTH()`）统计字节数。

因此，`VARCHAR(10)` 允许 10 个 ASCII 字符、10 个普通汉字，也允许 10 个单码点 emoji；三种内容的实际字节数不同。前提是连接与列字符集都能正确表示输入。相关定义见 [MySQL 字符串类型语法](https://dev.mysql.com/doc/refman/8.4/en/string-type-syntax.html)。

### VARCHAR(50) 会提前占满 50 个字符的空间吗？

不会。`VARCHAR` 不会为了凑满声明长度补空格，空间主要随实际内容变化；此外需要长度信息以及存储引擎的记录开销。

以 `utf8mb4` 列为例，下面只估算“内容字节 + VARCHAR 长度前缀”，不是整行磁盘占用：

| 列定义 | 写入内容 | 内容字节 | 长度前缀 | 合计估算 |
| --- | --- | --- | --- | --- |
| `VARCHAR(50)` | `abc` | 3 | 1 | 4 字节 |
| `VARCHAR(50)` | `数据库` | 9 | 1 | 10 字节 |
| `VARCHAR(255)` | `abc` | 3 | 2 | 5 字节 |
| `VARCHAR(1000)` | `abc` | 3 | 2 | 5 字节 |

长度前缀需要 1 字节还是 2 字节，取决于该列**声明允许的最大字节长度**是否超过 255，而不只是这次写入多长。`utf8mb4` 的 `VARCHAR(50)` 最大内容为 200 字节，`VARCHAR(255)` 最大内容为 1020 字节。实际 InnoDB 页内、页外存储以及记录头等开销需另行考虑。

所以，**把 `VARCHAR(50)` 改为 `VARCHAR(1000)`，不等于每条短记录都会占用 4000 字节；但也不应该把所有字段都写成 1000。** 声明长度仍然影响输入边界、行定义和可建立的索引。空间规则见 [MySQL 存储需求](https://dev.mysql.com/doc/refman/8.4/en/storage-requirements.html)。

### CHAR 和 VARCHAR 应该怎么选？

`CHAR(n)` 具有定长语义，写入不足长度的内容会补空格，读取时通常会去除尾部空格；`VARCHAR(n)` 不补齐声明长度，保存输入的尾部空格。字符串比较时是否忽略尾部空格还受排序规则影响，不要把读取行为和比较规则混为一谈。

例如 `CHAR(10)` 写入 `ABC`，逻辑上会补齐到 10 个字符；`VARCHAR(10)` 写入 `ABC` 则保留这 3 个字符。使用多字节字符集时，不要进一步推断“CHAR(10) 每行物理上必然恰好占 10 字节”或“必然占 40 字节”，实际还涉及编码和存储引擎实现。

开发中，**长度有明显变化的姓名、标题、地址通常用 `VARCHAR`；确实固定长度且不需要保留尾部空格的代码可用 `CHAR`。** `CHAR` 的 n 上限为 255 个字符，`VARCHAR` 还受整行定义限制。详见 [CHAR 与 VARCHAR 官方说明](https://dev.mysql.com/doc/refman/8.4/en/char.html)。

### 常见字段到底写多少？

下面是**可供项目制定规范时参考的起点，不是 MySQL 的强制标准**。最终 n 应对应明确的业务或协议上限，并让前端、后端、数据库采用一致规则。不要根据一条样本数据的长度决定所有记录的上限。

| 字段 | 可参考的定义 | 为什么这样选，什么时候调整 |
| --- | --- | --- |
| 登录用户名 | `VARCHAR(32)` | 产品若约定 4～32 字符，数据库用 32，上下限另做校验；若允许 50 字符就用 50 |
| 显示昵称 | `VARCHAR(64)` | 给多语言昵称留出空间；是否允许组合 emoji 需要统一计数规则 |
| 姓名 | `VARCHAR(100)` | 适合作为多语言业务的初始上限；不要按“中文名一般 3 个字”设计成 3 |
| 中国大陆手机号 | `VARCHAR(11)` | 仅存经过规范化的 11 位号码；长度固定也可以选 `CHAR(11)`，另校验数字及格式 |
| 国际电话号码 | `VARCHAR(16)` | 若采用“`+` 加最多 15 位数字”的 E.164 表示；分机、空格和展示格式另存或另定上限 |
| 邮箱 | `VARCHAR(254)` | 常见工程起点；仍要按所支持的邮箱规则校验字节长度、地址格式和国际化策略 |
| 国家或地区代码 | `CHAR(2) CHARACTER SET ascii` | 只存约定的两位字母代码，不存国家中文名；再限制允许值 |
| 文本 UUID | `CHAR(36) CHARACTER SET ascii` | 带连字符的标准文本格式；若明确转为二进制，可用 `BINARY(16)` |
| 商品名称、文章标题 | `VARCHAR(200)` | 适用于产品约定最多 200 字符的情况；如果规则是 120，就用 120 |
| 收货详细地址 | `VARCHAR(255)` | 是待验证的业务上限；应结合国际地址及历史数据决定，不能假定所有地址一定够用 |
| 简短备注 | `VARCHAR(500)` | 适合明确限制为 500 字符的输入；长说明考虑 `TEXT` |
| URL、资源地址 | `VARCHAR(2048)` | 可作为项目自己约定的上限，2048 不是所有 URL 的统一标准；签名 URL 可能更长 |
| 密码哈希编码结果 | `VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin` | 适用于使用 ASCII 编码且长度不超过 255 的算法输出；按实际算法核实，原始二进制输出用二进制类型 |

手机号、邮编、证件号和订单编号属于“标识”，通常不用整数。否则前导零会丢失，也不能自然保留 `+`、字母等内容。数据库的长度上限不等于格式验证：`VARCHAR(11)` 本身不会保证输入是合法手机号。

255 只是常见历史习惯，**没有“所有字符串写 255 最好”或“长度必须取 2 的幂”的规则**。把标题从 200 改成 256，不会因此获得额外优化。

### 字符串很长时，为什么不能一直增大 n？

需要区分三个限制，它们检查的不是同一件事：

| 限制 | 看什么 | 开发时的影响 |
| --- | --- | --- |
| 字段长度 | `VARCHAR(n)` 的 n 个字符 | 用户输入超过产品上限时应明确拒绝 |
| 行定义 | MySQL 行大小上限 65535 字节，包含有关开销 | 多个大 VARCHAR 的声明长度会累计，表可能根本创建不了 |
| 索引键长度 | 索引涉及字段的最大编码字节数 | 字段可以保存，不代表可以给整个字段建立普通索引 |

在 `utf8mb4` 下，只考虑一个 VARCHAR 的内容，`16383 × 4 = 65532` 已接近行定义上限；还没计算长度前缀、其他列和相关开销。因此不能把 `VARCHAR(16383)` 当成所有表都可使用的固定最大值。InnoDB 还有页内行大小等限制，部分变长数据可以移到页外，但不意味着 MySQL 层面的行定义上限消失。

以常见的 **16KB 页、DYNAMIC 行格式**为例，InnoDB 索引键长度上限为 3072 字节。单个 `utf8mb4 VARCHAR(255)` 按最大长度估算是 `255 × 4 = 1020` 字节；`VARCHAR(1000)` 则是 4000 字节，不能直接建立这样的完整普通索引。联合索引需要一起计算所涉及列的最大长度。其他页大小、行格式的限制不同，参见 [InnoDB 限制](https://dev.mysql.com/doc/refman/8.4/en/innodb-limits.html)。

长 URL 若只需保存可以使用较长列，但若要检索或去重，需单独设计索引。前缀索引只覆盖前一部分；唯一前缀索引还可能错误地拒绝“前缀相同、完整内容不同”的值，不能直接替代完整 URL 的唯一性判断。也不要机械地把所有字符串改成 `VARCHAR(191)`：191 常见于历史索引限制的兼容方案，并非当前所有字段的通用最佳长度。

### TEXT、BLOB 又该选多大？

| 文本类型 | 对应二进制类型 | 内容最大字节数 | 适用思路 |
| --- | --- | --- | --- |
| `TINYTEXT` | `TINYBLOB` | 255 | 很短内容，通常有更直观的 VARCHAR 替代 |
| `TEXT` | `BLOB` | 65535，约 64KiB | 有合理大小限制的正文、说明 |
| `MEDIUMTEXT` | `MEDIUMBLOB` | 16777215，约 16MiB | 超过 TEXT 上限的富文本等 |
| `LONGTEXT` | `LONGBLOB` | 4294967295，约 4GiB | 超大内容；先评估是否适合放数据库 |

这些是类型容量上限，不是每条记录预分配的空间，也不代表客户端一定能一次传输这么多数据；还受 `max_allowed_packet`、内存和应用限制影响。文本按字符集解释，BLOB 保存字节。

例如业务允许 20000 个普通汉字，内容通常约 60000 字节，可以落入 TEXT；但若允许 20000 个四字节字符，最多约 80000 字节，就超出了 TEXT。应按允许的最坏编码长度评估，不能只用汉字平均长度推断容量。大图片和视频通常放对象存储，数据库保存地址、大小和校验信息。

### 开发中按这四步确定长度

1. **确定语义和范围**：是姓名、号码、金额还是正文？是否存在业务或协议规定的最大值？
2. **确定单位与格式**：限制的是字符还是字节？是否先去除号码空格、统一 UUID 格式？是否接受完整 Unicode？
3. **选择类型和上限**：短且有界的文本用 VARCHAR，固定格式代码可用 CHAR，长正文按字节预算选 TEXT 系列，原始二进制选 BINARY / BLOB 系列。
4. **检查边界与索引**：后端校验，数据库约束兜底；用最大长度、中文、emoji 和超长输入验证，并确认完整索引或联合索引可以建立。

已有数据可以先统计，再结合未来业务上限确定字段长度：

```sql
SELECT
  MAX(CHAR_LENGTH(username)) AS max_chars,
  MAX(LENGTH(username)) AS max_bytes
FROM devtrail.users;
```

最大历史长度只是依据之一，不意味着 n 应直接等于该数值。缩短已有列前必须排查超长记录；扩大列也应评估 DDL 执行方式、锁和索引影响，不要假定在线上总能无影响完成。

下面用临时表观察边界，不会修改前面创建的业务表：

```sql
CREATE TEMPORARY TABLE string_length_demo (
  value VARCHAR(4) NOT NULL
) CHARACTER SET utf8mb4;

INSERT INTO string_length_demo (value) VALUES ('数据库'), ('😀😀😀😀');
SELECT value, CHAR_LENGTH(value), LENGTH(value) FROM string_length_demo;

-- 单独执行：严格模式下，5 个普通字符超过上限，预期报 Data too long
INSERT INTO string_length_demo (value) VALUES ('abcde');

DROP TEMPORARY TABLE string_length_demo;
```

先执行 `SELECT @@session.sql_mode;` 确认启用了相应严格模式。超长普通内容在非严格模式下可能被截断并产生警告；不要依靠自动截断处理用户输入，以免昵称、地址或标识在保存后悄悄改变。


## 日期与时间

| 类型 | 含义 | 选择建议 |
| --- | --- | --- |
| `DATE` | 日期，例如 `2026-10-21` | 生日、业务日期 |
| `TIME` | 时间或时长，允许负数和超过 24 小时 | 耗时等，注意取值范围 |
| `DATETIME` | 日期与时间，范围约为 1000～9999 年 | 预约时间、较宽范围日期 |
| `TIMESTAMP` | 按会话时区与 UTC 转换存取 | 表示时间点，注意范围 |
| `YEAR` | 年份 | 独立年份字段 |

在 MySQL 8.4 中，`TIMESTAMP` 范围大约是 1970～2038 年；`DATETIME` 不会自动按会话时区做同样的转换，但它也不自带时区信息。跨时区系统需要统一约定，例如以 UTC 写入 `DATETIME` 并在展示时转换。

`DATETIME(3)` 或 `TIMESTAMP(3)` 保留毫秒，最多支持 6 位小数秒。

```sql
SELECT NOW(), UTC_TIMESTAMP(), @@session.time_zone;
```

自动维护时间字段可以这样定义：

```sql
created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
  ON UPDATE CURRENT_TIMESTAMP(3)
```

这是建表语句内的字段片段，不能作为独立 SQL 执行。`updated_at` 的自动更新不等同于完整审计记录，也不会在每次无实际值变化的 UPDATE 中必然改变。

## JSON、ENUM 与其他类型

`JSON` 用于结构灵活的扩展属性，会校验 JSON 格式。经常查询、关联和约束的核心属性，通常应设计成独立列；不要为了省建模把整张业务表塞进一个 JSON 字段。

```sql
SELECT JSON_EXTRACT('{"theme":"dark","language":"zh-CN"}', '$.theme');
```

`ENUM('draft','published')` 适合候选值稳定的集合，但调整集合通常涉及表结构变更，排序还涉及内部枚举顺序。频繁扩展的业务状态可用代码字段配合字典表或约束。`SET` 可以存多个预定义成员；地理位置等专业场景还有 `POINT` 等空间类型，需结合空间索引单独学习。

## NULL、默认值与约束

`NULL` 表示缺失或未知，不等于 0、空字符串或字符串 `'NULL'`。判断使用 `IS NULL` / `IS NOT NULL`，不要写 `= NULL`。`COUNT(*)` 统计行数，`COUNT(email)` 只统计 email 不为 NULL 的行。

```sql
SELECT * FROM users WHERE email IS NULL;
SELECT COUNT(*), COUNT(email) FROM users;
```

`NOT NULL` 限制不能为空；`DEFAULT` 用于省略字段等符合默认值规则的情况，不会自动替换所有显式写入的 NULL。`PRIMARY KEY` 标识每行，`UNIQUE` 防止重复，`CHECK` 限制业务取值，外键限制关联完整性。MySQL 的可空唯一索引通常允许多个 NULL。

## 综合建表示例与选择原则

```sql
USE devtrail;
CREATE TABLE products (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  stock INT UNSIGNED NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  description TEXT NULL,
  attributes JSON NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  CONSTRAINT chk_products_price CHECK (price >= 0),
  CONSTRAINT chk_products_active CHECK (is_active IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO products (name, price, stock, attributes)
VALUES ('机械键盘', 299.90, 50, JSON_OBJECT('color', 'white'));
SELECT id, name, price, stock FROM products ORDER BY id;
```

优先让类型和数据含义一致：金额用精确数，标识字符串保留前导零，时间使用时间类型，范围由类型与约束共同限制。执行 `SELECT @@sql_mode;` 检查 SQL 模式，避免依赖非严格模式下的隐式转换或截断。详细边界见 [MySQL 数据类型手册](https://dev.mysql.com/doc/refman/8.4/en/data-types.html)。

