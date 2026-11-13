---
title: 第四章：DDL 数据定义语言
icon: database
---

# DDL：数据库与表结构管理

DDL（Data Definition Language，数据定义语言）用于定义和修改数据库对象，例如创建数据库、建表、增加字段、建立索引、删除表。它决定数据的“结构”；往表里插入或更新记录则属于数据操作。

本章以 MySQL 8.4、InnoDB 为基准。示例使用独立练习库 `devtrail_ddl_lab`，按顺序执行，避免影响前面章节的业务表。执行账号需要对应的 `CREATE`、`ALTER`、`INDEX`、`DROP` 等权限；第三章的普通业务账号未必具备这些权限。

## 1. 先认识常用语句

| 语句 | 作用 | 示例场景 |
| --- | --- | --- |
| `CREATE` | 创建对象 | 创建数据库、表、索引 |
| `ALTER` | 修改对象定义 | 增加列、修改类型、添加约束 |
| `RENAME TABLE` | 修改表名 | 将旧表名改为新名称 |
| `TRUNCATE TABLE` | 清空整张表，保留表定义 | 清理独立练习表 |
| `DROP` | 删除对象 | 删除列、表或数据库 |

`SHOW`、`DESCRIBE` 是本章常用的检查工具；`USE` 用于选择默认数据库。它们不用于修改表结构。

## 2. 数据库的创建、查看、修改与删除

### 创建与查看

```sql
SELECT @@hostname, @@port, CURRENT_USER();

CREATE DATABASE IF NOT EXISTS devtrail_ddl_lab
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

SHOW DATABASES;
SHOW CREATE DATABASE devtrail_ddl_lab;
USE devtrail_ddl_lab;
SELECT DATABASE();
```

`IF NOT EXISTS` 避免同名对象存在时直接报错，**不会验证或更新已有对象是否符合你的定义**。例如原数据库的字符集不一致，重复执行这条 CREATE 不会替你修正。若练习库已经存在，先确认用途，不要直接覆盖或清理。

数据库名、表名、字段名建议统一使用小写字母和下划线，避免跨 macOS、Linux 时受到表名大小写配置差异影响。标识符需要引用时使用反引号，例如 `` `order` ``，字符串值使用单引号。

### 修改默认字符集与排序规则

```sql
ALTER DATABASE devtrail_ddl_lab
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;
```

这修改数据库的默认值，不会批量转换已有表、列的数据。后面新建的表在未单独指定时会继承相应默认值。

### 删除数据库

下面只展示语法，**不要在本章练习完成前执行**：

```sql
DROP DATABASE devtrail_ddl_lab;
```

这会删除库及其中的表和数据，不是退出数据库。只想结束当前客户端会话，应使用 `exit`。

## 3. 创建表：把字段定义写完整

```sql
USE devtrail_ddl_lab;

CREATE TABLE departments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL COMMENT '部门名称',
  PRIMARY KEY (id),
  UNIQUE KEY uk_departments_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE employees (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  department_id BIGINT UNSIGNED NULL COMMENT '所属部门',
  employee_no VARCHAR(32) NOT NULL COMMENT '员工编号',
  name VARCHAR(100) NOT NULL COMMENT '姓名',
  salary DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  status TINYINT UNSIGNED NOT NULL DEFAULT 1 COMMENT '0停用，1在职',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uk_employees_no (employee_no),
  KEY idx_employees_department (department_id),
  CONSTRAINT chk_employees_salary CHECK (salary >= 0),
  CONSTRAINT chk_employees_status CHECK (status IN (0, 1)),
  CONSTRAINT fk_employees_department
    FOREIGN KEY (department_id) REFERENCES departments (id)
    ON DELETE SET NULL
    ON UPDATE RESTRICT
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci
  COMMENT='员工信息练习表';
```

读建表语句时，依次看字段、类型与长度、可空性、默认值、约束、索引以及表选项：

| 定义 | 本例含义 |
| --- | --- |
| `VARCHAR(100)` | 最多 100 个字符；如何选长度见[数据类型章节](./mysql-data-types.md) |
| `NOT NULL` | 不允许保存 NULL，但仍可能允许空字符串 |
| `DEFAULT` | 未显式提供该列时使用的默认值，不是格式校验 |
| `AUTO_INCREMENT` | 由数据库生成自增值，不保证连续 |
| `PRIMARY KEY` | 唯一标识每行，一个表只有一个主键约束 |
| `UNIQUE KEY` | 禁止重复编号，可空唯一列的 NULL 处理需另行理解 |
| 普通 `KEY` | 提供查询访问路径，不保证值唯一 |
| `CHECK` | 限制薪资和状态的取值 |
| `FOREIGN KEY` | 部门编号必须引用存在的部门，或在本例中为 NULL |
| `ENGINE=InnoDB` | 使用 InnoDB 存储引擎 |
| `COMMENT` | 为字段或表添加说明，不会限制实际输入 |

`KEY` 和 `INDEX` 在这些索引定义中可互换。外键两侧的类型必须兼容，整数位宽和有无 `UNSIGNED` 应一致；本例两侧均为 `BIGINT UNSIGNED`。`ON DELETE SET NULL` 表示删除部门时，将相关员工的部门编号设为 NULL，所以该字段不能定义为 `NOT NULL`。

## 4. 查看表结构，确认执行结果

```sql
SHOW TABLES;
DESCRIBE employees;
SHOW CREATE TABLE employees;
SHOW INDEX FROM employees;
```

`DESCRIBE` 适合快速查看字段；`SHOW CREATE TABLE` 更适合核对完整结构，包括外键、检查约束、字符集等。不要只看到“执行成功”，就假定最终结构一定符合预期。

需要程序化查看字段定义时可以查询元数据：

```sql
SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT,
       CHARACTER_MAXIMUM_LENGTH, CHARACTER_OCTET_LENGTH
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = 'devtrail_ddl_lab'
  AND TABLE_NAME = 'employees'
ORDER BY ORDINAL_POSITION;
```

字符列的 `CHARACTER_MAXIMUM_LENGTH` 是字符上限，`CHARACTER_OCTET_LENGTH` 是字节上限；数值等类型的这些长度字段可能为 NULL。

## 5. 修改字段：ADD、MODIFY、CHANGE、RENAME、DROP

### 增加字段

```sql
ALTER TABLE employees
  ADD COLUMN email VARCHAR(254) NULL COMMENT '联系邮箱';
```

默认加到末尾。也可以指定 `FIRST` 或 `AFTER name`，但应用应通过列名访问数据，不应依赖物理列顺序。线上变更是否能即时完成取决于版本、表结构和具体操作。

### 修改类型或长度：MODIFY COLUMN

```sql
ALTER TABLE employees
  MODIFY COLUMN name VARCHAR(150) NOT NULL COMMENT '姓名';
```

这里将姓名上限由 100 改为 150。**使用 MODIFY 时应重新写全需要保留的字段属性**：可空性、默认值、注释等不能假定全部自动沿用；修改前先查看 `SHOW CREATE TABLE`。不要把修改定义理解成修改某条记录的值。

缩短列、改变字符集或收窄数字范围前，先检查已有数据。例如准备把姓名缩短到 50 字符，应先执行：

```sql
SELECT id, name, CHAR_LENGTH(name) AS name_chars
FROM employees
WHERE CHAR_LENGTH(name) > 50;
```

有超限记录时应先明确处理方案，而不是依赖关闭严格模式后自动截断。

### 只改字段名：RENAME COLUMN

```sql
ALTER TABLE employees
  RENAME COLUMN name TO full_name;
```

只改名称时不必重写字段类型。应用 SQL、映射配置及相关视图、程序等依赖仍需检查，不能假定数据库自动改好了所有引用。

### 同时改字段名和定义：CHANGE COLUMN

```sql
ALTER TABLE employees
  CHANGE COLUMN employee_no staff_no
  VARCHAR(40) NOT NULL COMMENT '员工编号';
```

`CHANGE` 后先写旧名、再写新名，然后是完整列定义。此例将编号改名并把长度扩大到 40；已有唯一索引仍应通过 `SHOW INDEX` 核对，索引名称不一定随字段名称一起改变。

### 设置和删除默认值

```sql
ALTER TABLE employees ALTER COLUMN status SET DEFAULT 0;
ALTER TABLE employees ALTER COLUMN status DROP DEFAULT;
```

这两句用于依次演示“设置”和“移除”，不会重写历史行的 status。移除后，严格模式下新插入记录若未提供这个 NOT NULL 字段，通常会报缺少默认值。

### 删除字段

```sql
ALTER TABLE employees DROP COLUMN email;
```

删除列会丢失该列的数据。不要因应用暂时未展示某字段就直接删除，应先确认所有读写、报表和依赖已停用。上述语法的详细规则见 [ALTER TABLE 官方文档](https://dev.mysql.com/doc/refman/8.4/en/alter-table.html)。

## 6. 添加与删除约束

下面以新字段演示约束的完整生命周期，不重复使用建表时的约束名：

```sql
ALTER TABLE employees
  ADD COLUMN work_email VARCHAR(254) NULL;

ALTER TABLE employees
  ADD CONSTRAINT uk_employees_work_email UNIQUE (work_email);

ALTER TABLE employees
  ADD CONSTRAINT chk_employees_work_email
  CHECK (work_email IS NULL OR CHAR_LENGTH(work_email) > 0);

SHOW CREATE TABLE employees;

ALTER TABLE employees DROP CHECK chk_employees_work_email;
ALTER TABLE employees DROP INDEX uk_employees_work_email;
```

给已有数据添加唯一约束前检查重复，添加 CHECK 前检查违规值，添加外键前检查孤儿记录；否则 DDL 可能失败。这里的 CHECK 只排除空字符串，不是完整邮箱格式验证，而且可空 UNIQUE 允许多条 NULL。

其他常见删除语法如下，作为单独示例按需执行，不要把互不相关的操作一次全部运行：

```sql
-- 删除外键约束，不等于删除 department_id 字段
ALTER TABLE employees DROP FOREIGN KEY fk_employees_department;
```

删除外键后，其支持索引可能仍然保留，需要单独检查。删除主键可使用 `ALTER TABLE 表名 DROP PRIMARY KEY`，但本章主键关联了自增列，不能不处理自增及索引要求就直接套用。

## 7. 创建、查看与删除索引

```sql
CREATE INDEX idx_employees_full_name ON employees (full_name);
SHOW INDEX FROM employees;
DROP INDEX idx_employees_full_name ON employees;
```

索引用于加速特定查询，也会增加存储和写入维护成本。不能因为字段存在就给所有字段建索引。

`CREATE UNIQUE INDEX` 可以建立唯一索引；`ALTER TABLE ... ADD INDEX` 是另一种常用写法。长字符串建索引前要计算编码字节长度及联合索引总长度，见[数据类型章节](./mysql-data-types.md)。索引的选择性、联合顺序及执行计划将在索引专题进一步讨论。

## 8. 表改名、复制结构与字符集转换

### 修改表名

```sql
RENAME TABLE employees TO staff;
SHOW CREATE TABLE staff;
```

也可以用 `ALTER TABLE employees RENAME TO staff`，两种方案选一种执行。改名后，后续示例统一使用 `staff`；应用原来访问 employees 的 SQL 也需要同步调整，表级授权等依赖需另外核对。

### 复制表结构

```sql
CREATE TABLE staff_template LIKE staff;
SHOW CREATE TABLE staff_template;
```

`LIKE` 不复制数据；它会复制多数列属性和索引，但不复制外键定义等全部依赖，不能当作完整备份。`CREATE TABLE ... AS SELECT ...` 可以根据查询生成表并写入数据，但也不会完整保留原表的主键、索引、外键等定义。

### 修改默认字符集与转换已有列不同

```sql
-- 只修改表的默认字符集及排序规则
ALTER TABLE staff DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

-- 转换已有字符列的字符集与排序规则：这是另一种操作
ALTER TABLE staff CONVERT TO CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;
```

后者会处理已有字符列，可能重建表、影响列类型和索引，并改变字符串相等与排序的规则。转换唯一索引涉及的排序规则时，还可能因新规则下出现重复而失败。示例本来就使用相同字符集，用于展示语法差异，实际变更前需要评估数据兼容性。

## 9. TRUNCATE、DELETE、DROP 的区别

| 操作 | 删除内容 | 能否带 WHERE | 表结构保留 | InnoDB 普通事务中能否回滚 |
| --- | --- | --- | --- | --- |
| `DELETE FROM 表 WHERE ...` | 指定记录；不带 WHERE 时为全部记录 | 可以 | 保留 | 可以，但须在提交前且未被隐式提交 |
| `TRUNCATE TABLE 表` | 整表记录，重置自增计数 | 不可以 | 保留 | 不可以用普通 ROLLBACK 撤销 |
| `DROP TABLE 表` | 表定义与全部记录 | 不可以 | 不保留 | 不可以用普通 ROLLBACK 撤销 |

`TRUNCATE` 是 DDL，需要 DROP 权限，不触发逐行 DELETE 触发器；被其他表外键引用的 InnoDB 表通常不能直接 TRUNCATE。DELETE 通常不会重置自增计数。

仅在刚复制的空练习表上演示：

```sql
TRUNCATE TABLE staff_template;
DROP TABLE IF EXISTS staff_template;
```

`IF EXISTS` 只处理对象不存在的情况，不会防止删错一个确实存在的对象。清空或删除前先核对实例、数据库和对象名称。

## 10. DDL 能回滚吗？会锁表吗？

### 原子 DDL 不等于可以手动 ROLLBACK

MySQL 的多数常用持久对象 DDL 会隐式提交当前事务，不能把它们夹在 `START TRANSACTION` 和 `ROLLBACK` 之间就当作可撤销的操作。即使 DDL 最终失败，之前的业务事务也可能已因语句执行前的隐式提交而提交。临时表等存在例外，需要查具体语句，不能一概而论。见 [隐式提交规则](https://dev.mysql.com/doc/refman/8.4/en/implicit-commit.html)。

InnoDB 支持的原子 DDL，保证单条受支持的 DDL 在执行或故障恢复时整体成功或整体失败，避免数据字典、存储引擎和日志状态不一致；它不表示用户可以将多条 DDL 与业务 DML 放进一个事务，再任意回滚。见 [原子 DDL 官方说明](https://dev.mysql.com/doc/refman/8.4/en/atomic-ddl.html)。

### Online DDL 也不等于完全不阻塞

ALTER 的具体执行方式可能是即时修改元数据、原地处理或复制重建。耗时和阻塞情况取决于操作、版本、表结构与数据量，还可能等待已有事务持有的元数据锁。

在与具体操作兼容时，可以显式指定算法，例如下面是**独立语法示例，不属于上面的顺序练习**：

```sql
ALTER TABLE staff
  ADD COLUMN internal_note VARCHAR(200) NULL,
  ALGORITHM=INSTANT;
```

明确指定后，如果当前表或操作不支持 INSTANT，语句会失败，而不是静默换成更重的算法。其他操作可以依据支持情况选择 `ALGORITHM=INPLACE, LOCK=NONE`，但不能把这些选项机械套到所有 DDL；即使允许并发 DML，也仍有元数据锁阶段。具体限制见 [Online DDL 操作支持表](https://dev.mysql.com/doc/refman/8.4/en/innodb-online-ddl-operations.html)。

## 11. 开发中怎样提交一次结构变更？

以“员工新增联系邮箱”为例，可以按下面顺序推进：

1. 用 `SHOW CREATE TABLE` 确认实际结构、数据规模和依赖，确定字段类型与上限。
2. 编写增量 DDL，优先先加可空字段，确保旧应用仍能运行；需要历史数据回填时单独安排数据操作。
3. 在接近实际环境的测试库验证 DDL、历史数据、新旧应用读写和索引限制，确认执行算法与锁影响。
4. 将变更脚本纳入版本管理，使用 [Flyway](./flyway.md) 等工具记录执行版本；应用发布顺序与表结构兼容。
5. 执行后核对结构和业务行为；收紧 NOT NULL 或删除旧列应在数据及应用准备完成后另做变更。

“回退”要按变更性质设计：新增列可先回退应用、暂留该列；删除列后的数据无法靠再加同名列恢复，需要备份或其他恢复来源。不要把所有失败处理都简化成执行反向 DDL。

## 12. 本章速查

| 需求 | 常用写法 |
| --- | --- |
| 建库 | `CREATE DATABASE 库名` |
| 查看完整表定义 | `SHOW CREATE TABLE 表名` |
| 新增列 | `ALTER TABLE 表名 ADD COLUMN 列名 完整定义` |
| 修改列定义 | `ALTER TABLE 表名 MODIFY COLUMN 列名 完整定义` |
| 只改列名 | `ALTER TABLE 表名 RENAME COLUMN 旧名 TO 新名` |
| 改名并修改定义 | `ALTER TABLE 表名 CHANGE COLUMN 旧名 新名 完整定义` |
| 删除列 | `ALTER TABLE 表名 DROP COLUMN 列名` |
| 新增普通索引 | `CREATE INDEX 索引名 ON 表名 (列名)` |
| 删除索引 | `DROP INDEX 索引名 ON 表名` |
| 表改名 | `RENAME TABLE 旧表名 TO 新表名` |
| 清空整表 | `TRUNCATE TABLE 表名` |
| 删除表 | `DROP TABLE 表名` |

上一章：[管理员操作与权限原理](./mysql-administration.md)。

下一章：[DML：新增、修改与删除](./mysql-dml.md)。
