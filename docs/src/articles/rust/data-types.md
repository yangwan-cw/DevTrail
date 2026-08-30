---
title: Rust-数据类型
---

# Rust-数据类型：从怎么用，到为什么这样设计

这一章先把 Rust 常见数据类型用起来，再理解 Rust 为什么要把类型、位宽、边界检查和隐式转换设计得这么严格。数据类型不是单纯为了 IDE 提示，它决定一个值在内存中如何解释、允许执行哪些操作、编译器能提前检查哪些错误，也影响后面的所有权、泛型、Trait、Option 和 Result。

## 静态类型

Rust 是静态类型语言，每个值最终都必须在编译期拥有确定类型。很多时候不需要手写类型，因为编译器可以根据上下文推断。

```rust
fn main() {
    let age = 18;
    let price = 19.9;
    let enabled = true;
}
```

上面没有显式写类型，但 `age`、`price`、`enabled` 的类型仍然是确定的。真正关键的是：**Rust 不是要求每个变量都手写类型，而是要求所有类型最终都能在编译期确定。**

有些场景必须补类型，比如字符串解析：

```rust
let guess: u32 = "42"
    .parse()
    .expect("Not a number!");
```

因为 `"42"` 可以解析成 `u32`、`i32`、`usize` 等很多数字类型，编译器无法凭空知道你想要哪一种。官方资料可以看 [Rust Book - Data Types](https://doc.rust-lang.org/book/ch03-02-data-types.html) 和 [Rust Reference - Types](https://doc.rust-lang.org/reference/types.html)。

## 标量类型与复合类型

Rust Book 先把基础数据类型分成两类：**标量类型**表示单个值，例如整数、浮点数、`bool`、`char`；**复合类型**把多个值组合成一个整体，例如 tuple 和 array。

```mermaid
flowchart TD
  A["Rust 数据类型"] --> B["标量类型"]
  A --> C["复合类型"]
  B --> D["整数"]
  B --> E["浮点数"]
  B --> F["bool"]
  B --> G["char"]
  C --> H["tuple"]
  C --> I["array"]
```

这个分类不用背得很死，但要形成感觉：有些类型表达一个值，有些类型表达一组值。

## 整数类型

Rust 的整数类型会明确表达两件事：**是否允许负数**和**占多少位**。有符号整数以 `i` 开头，无符号整数以 `u` 开头。

| 位数 | 有符号 | 无符号 |
| --- | --- | --- |
| 8 | `i8` | `u8` |
| 16 | `i16` | `u16` |
| 32 | `i32` | `u32` |
| 64 | `i64` | `u64` |
| 128 | `i128` | `u128` |
| 指针宽度 | `isize` | `usize` |

```rust
let temperature: i32 = -10;
let count: u32 = 100;
```

如果没有其他上下文，普通整数默认通常是 `i32`。

```rust
let x = 10;
```

`usize` 和 `isize` 的位数跟当前平台的指针宽度一致，64 位系统中通常是 64 位，32 位系统中通常是 32 位。`usize` 经常用于数组索引、集合长度、内存大小和偏移量。

```rust
let numbers = [10, 20, 30];
let index: usize = 1;

println!("{}", numbers[index]);
```

可以先把 `usize` 理解成当前机器天然的“大小和索引”整数类型。数字类型细节可以看 [Rust Reference - Numeric types](https://doc.rust-lang.org/reference/types/numeric.html)。

## 数字字面量

Rust 支持十进制、十六进制、八进制、二进制和字节字面量，也可以用 `_` 提高可读性。

```rust
let decimal = 98_222;
let hex = 0xff;
let octal = 0o77;
let binary = 0b1111_0000;
let byte = b'A';
let population = 1_000_000;
```

也可以直接给字面量加类型后缀。

```rust
let value = 57u8;
let index = 10usize;
```

这种写法适合在上下文不足、但你又想让类型一眼可见时使用。

## 整数溢出

`u8` 的范围是 `0..=255`，如果继续加到 256，就会发生整数溢出。Rust 提供了几组显式 API，让边界行为写在代码表面。

```rust
let value = 255u8;

let checked = value.checked_add(1);
let wrapping = value.wrapping_add(1);
let overflowing = value.overflowing_add(1);
let saturating = value.saturating_add(1);

println!("{checked:?}");
println!("{wrapping}");
println!("{overflowing:?}");
println!("{saturating}");
```

`checked_add` 溢出返回 `None`，`wrapping_add` 明确回绕，`overflowing_add` 同时返回结果和是否溢出，`saturating_add` 超过上限就停在上限。这个设计很有 Rust 的味道：**边界行为不是偷偷发生，而是由开发者明确表达。**

## 浮点类型与数字运算

Rust 主要提供 `f32` 和 `f64`，默认浮点类型通常是 `f64`，因为在现代 CPU 上它通常和 `f32` 有接近的运算速度，同时精度更高。

```rust
let x = 2.0;
let y: f32 = 3.0;
```

常见数学运算都支持：

```rust
let sum = 5 + 10;
let difference = 95.5 - 4.3;
let product = 4 * 30;
let quotient = 56.7 / 32.2;
let remainder = 43 % 5;
```

整数除法要特别注意：

```rust
let result = 2 / 3;
println!("{result}");
```

结果是 `0`，因为参与运算的是整数。如果要浮点结果，就要让参与运算的值成为浮点数。

```rust
let result = 2.0 / 3.0;
```

## bool

Rust 的布尔值只有 `true` 和 `false`。

```rust
let enabled = true;
let finished: bool = false;

if enabled {
    println!("enabled");
}
```

Rust 不会把 `0`、`1`、空字符串、非空字符串隐式当成真假值。条件表达式必须是真正的 `bool`，这样条件逻辑更明确，也能减少隐式类型转换带来的误解。

## char

Rust 的 `char` 使用单引号，并且固定为 4 字节，表示一个 Unicode Scalar Value，而不是单纯的 ASCII 字节。

```rust
let a = 'A';
let chinese = '中';
let emoji = '😀';
```

这意味着中文、Emoji 都可以是合法的 `char`。不过也要注意，Rust 的一个 `char` 不一定等于用户视觉上的一个完整字符，某些视觉字符可能由多个 Unicode 标量值组合而成。官方资料可以看 [Rust Reference - Textual types](https://doc.rust-lang.org/reference/types/textual.html)。

## tuple

tuple 可以把不同类型的值组合在一起，长度固定，元素类型可以不同。

```rust
let tup: (i32, f64, u8) = (500, 6.4, 1);

let first = tup.0;
let second = tup.1;
let third = tup.2;
```

也可以解构：

```rust
let tup = (500, 6.4, 1);
let (x, y, z) = tup;

println!("{x}, {y}, {z}");
```

tuple 适合临时返回多个值，比如状态码、耗时、是否命中缓存。

```rust
fn execute() -> (u16, u64, bool) {
    (200, 120, true)
}

let (status, elapsed, cached) = execute();
```

如果字段很多、业务语义很强，`result.3`、`result.4` 的可读性会变差，这时通常更适合使用 `struct`。可以简单记：**tuple 强调位置，struct 强调字段语义。**

## Unit Type

空 tuple `()` 叫 unit type。函数没有有意义的返回数据时，其实就是返回 `()`。

```rust
fn print_message() {
    println!("hello");
}
```

可以理解成：

```rust
fn print_message() -> () {
    println!("hello");
}
```

这让 Rust 的表达式模型更加统一：即使没有业务返回值，也仍然有一个合法的类型和值。tuple 相关资料可以看 [Rust Reference - Tuple types](https://doc.rust-lang.org/reference/types/tuple.html)。

## array

Rust 数组有两个重要特征：**所有元素类型相同**，**长度固定**。

```rust
let numbers = [1, 2, 3, 4, 5];
let a: [i32; 5] = [1, 2, 3, 4, 5];
```

`[i32; 5]` 表示“长度为 5 的 i32 数组”。数组长度属于类型的一部分，所以 `[i32; 3]` 和 `[i32; 5]` 是两个不同类型。

```rust
fn process(values: [i32; 3]) {
    println!("{values:?}");
}
```

这个函数只接受恰好 3 个 `i32`。如果要批量初始化，可以这样写：

```rust
let a = [3; 5];
```

它等价于：

```rust
let a = [3, 3, 3, 3, 3];
```

数组索引从 0 开始。

```rust
let a = [10, 20, 30];

let first = a[0];
let second = a[1];
```

array 资料可以看 [Rust Reference - Array types](https://doc.rust-lang.org/reference/types/array.html)。

## 数组越界为什么会 panic

安全 Rust 的数组索引会进行边界检查。如果索引超出范围，会 `panic`，而不是继续访问数组外部的未知内存。

```rust
let a = [1, 2, 3, 4, 5];
let index = 10;

let value = a[index];
```

越界访问在底层语言中可能导致非法内存读取、数据损坏、程序崩溃、安全漏洞和 Undefined Behavior。Rust 的选择是：**发现非法访问就明确失败，而不是继续访问未知内存。**

有些边界检查只能在运行时做。例如索引来自用户输入时，编译器无法在编译期知道用户未来会输入什么。

```rust
let index = read_from_user();
let value = a[index];
```

更准确的理解是：Rust 能在编译期证明的问题会尽量编译期检查，必须依赖运行时数据的问题会由运行时安全检查兜底。

## Array 和 Vec 怎么选

数组 `[T; N]` 的本质是固定长度，`Vec<T>` 的本质是动态长度。元素数量天然固定时用 array，元素数量会变化时用 `Vec`。

```rust
let months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
];
```

月份天然是 12 个，这种就很适合 array。不要简单把 array 记成栈、Vec 记成堆，这不是最准确的理解。Array 的本质是固定大小，Vec 的本质是可动态增长，至于具体数据出现在栈上、堆上、结构体字段里还是 Box 里，要看整个所有权和内存结构。

## 为什么 Rust 采用静态类型

类型决定持有一个值的内存应该如何解释，也决定允许对这个值执行哪些操作。静态类型带来的好处很直接：错误可以更早暴露，重构更可靠，IDE 更容易做自动补全、跳转定义、查找引用和安全重构，编译器也能根据类型信息决定数据占多少内存、使用什么机器指令、哪些运算合法、如何布局数据。

当然静态类型也有代价：类型错误会更多暴露在开发阶段，某些转换需要显式写，泛型错误信息可能复杂，学习成本也高于动态语言。Rust 的取舍是：**开发阶段增加明确性，换取运行阶段更少的不确定性。**

## 为什么 Rust 很少做隐式数字转换

Rust 不倾向于默默做很多数字类型转换。

```rust
let a: u8 = 10;
let b: u32 = 20;

let result = u32::from(a) + b;
```

自动转换可能隐藏符号变化、精度变化、截断、溢出和平台差异。显式转换让代码表面直接告诉读者：这里发生了类型变化。这个思想和 Rust 其他设计一致：**可能改变程序含义的行为，尽量不要偷偷发生。**

## 为什么整数类型分这么细

Rust 是系统编程语言，很多场景确实需要知道字段占 1 字节还是 8 字节，协议字段是 16 位还是 32 位，值能不能为负，FFI 对面的 C 结构是什么尺寸，一百万个元素会占多少内存。`u8`、`u16`、`u32`、`u64`、`u128` 这些明确类型让内存和数值边界可预测，也让协议、二进制格式、操作系统、硬件和 FFI 对接更准确。

`usize` 跟平台走也是同一个思路。集合长度和索引最终与机器能够寻址多少内存有关，如果所有索引强制用 `u32`，64 位系统可能表达能力不足；如果统一用 `u64`，32 位系统又会出现没有实际意义的额外范围。所以 Rust 用 `usize` 绑定平台指针宽度。

## 这一章真正要记住什么

只记类型列表还不够，更重要的是建立这个模型：Rust 中每个值都有确定类型，类型决定内存怎么解释，类型决定哪些操作合法，编译器尽量提前拒绝错误，必须依赖运行时输入的问题由运行时安全检查兜底。

几个细节可以先记住：普通整数默认通常是 `i32`，普通浮点默认通常是 `f64`，`usize` 经常用于长度和索引，`char` 固定 4 字节并表示 Unicode Scalar Value，tuple 可以包含不同类型，array 所有元素必须同类型，array 长度属于类型的一部分，安全数组访问会检查边界。

这一章只是类型系统的入口。后面继续学习 `String`、`&str`、`struct`、`enum`、`Option<T>`、`Result<T, E>`、引用、泛型、Trait 和生命周期时，会更明显看到 Rust 的类型系统如何把“可能不存在”“可能失败”“谁拥有数据”“谁只是借用数据”这些信息写进代码结构里。

