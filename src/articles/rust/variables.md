---
title: Rust-变量
---

# Rust-变量：从怎么用，到为什么这样设计

这一章先掌握 Rust 中变量的基本使用方式，再理解 Rust 为什么默认不可变、为什么需要 `mut`、`const` 和 Shadowing，以及这些设计给开发者、安全性、并发和编译器优化带来了什么好处。

## 怎么编写和运行 Rust 程序

学习 Rust 时最推荐从 Cargo 项目开始。Cargo 是 Rust 官方的包管理和构建工具，后续创建项目、运行程序、管理依赖、执行测试、构建发布版本，基本都会围绕它进行。

创建一个新项目：

```bash
cargo new hello-rust
cd hello-rust
```

项目结构大致是：

```bash
hello-rust
├── Cargo.toml
└── src
    └── main.rs
```

`Cargo.toml` 是项目配置文件，`src/main.rs` 是程序入口文件。打开 `src/main.rs`，可以先写一个最简单的程序：

```rust
fn main() {
    println!("Hello, Rust!");
}
```

运行程序：

```bash
cargo run
```

如果只想检查能不能编译，不真正生成最终可执行文件，可以使用：

```bash
cargo check
```

构建调试版本：

```bash
cargo build
```

构建发布版本：

```bash
cargo build --release
```

调试版本编译更快，适合日常开发；发布版本会进行更多优化，适合真正部署或性能测试。

如果只是临时写一个单文件，也可以直接使用 `rustc`。例如创建 `main.rs`：

```rust
fn main() {
    let x = 5;
    println!("x = {}", x);
}
```

编译并运行：

```bash
rustc main.rs
./main
```

不过随着代码变多，单独使用 `rustc` 会很不方便。后面只要涉及依赖、模块、测试和工程结构，建议直接使用 Cargo。

## 使用 let 声明变量

Rust 使用 `let` 声明局部变量。编译器可以根据右侧的值推断类型，也可以显式声明类型。

```rust
fn main() {
    let x = 5;
    println!("x = {}", x);
}
```

```rust
let x: i32 = 5;
```

Rust 的局部变量默认不可变，下面的代码不能通过编译：

```rust
fn main() {
    let x = 5;
    x = 6;
}
```

可以先这样理解：`let` 声明变量，但默认不允许重新赋值。

## 使用 mut 创建可变变量

如果变量后续确实需要变化，需要显式使用 `mut`。

```rust
fn main() {
    let mut x = 5;
    x = 6;
    println!("x = {}", x);
}
```

`mut` 允许同一个绑定的值发生变化，但不表示变量可以随意改变类型。

```rust
let mut x = 5;
x = 10;
```

下面不允许，因为 `x` 的类型已经被确定为整数：

```rust
let mut x = 5;
x = "hello";
```

可以记住：`mut` 表示允许这个绑定重新赋值，不表示允许它变成任意类型。

| 写法 | 含义 |
| --- | --- |
| `let x = 5;` | 不可变变量 |
| `let mut x = 5;` | 可变变量 |

## const 常量

Rust 使用 `const` 声明常量。常量必须写类型，不能配合 `mut`，适合表示程序中的固定规则。

```rust
const MAX_RETRY: u32 = 3;
const TIMEOUT_SECONDS: u64 = 30;
const MAX_CONNECTIONS: usize = 1000;
```

`let timeout = 30;` 更像当前执行过程中存在一个值，而 `const MAX_RETRY: u32 = 3;` 更像程序的一条固定规则。相比直接写 Magic Number，常量能表达业务含义，也方便以后统一修改。

```rust
const MAX_RETRY: u32 = 3;

if retry > MAX_RETRY {
    return;
}
```

## Shadowing 变量遮蔽

Rust 允许再次使用 `let` 声明同名变量，这叫 Shadowing。

```rust
fn main() {
    let x = 5;
    let x = x + 1;
    println!("{}", x);
}
```

这里不是把旧的 `x` 从 5 改成 6，而是基于旧值创建了一个新的绑定，新绑定遮蔽旧绑定。

```mermaid
flowchart LR
  A["x1 = 5"] --> B["基于 x1 计算"]
  B --> C["创建 x2 = 6"]
  C --> D["x2 遮蔽 x1"]
```

Shadowing 可以改变类型，因为前后其实是两个不同的绑定。

```rust
fn main() {
    let spaces = "   ";
    let spaces = spaces.len();
    println!("{}", spaces);
}
```

`mut` 和 Shadowing 表达的是不同意图。`mut` 表达同一个变量的状态变化，Shadowing 表达基于旧值创建新的数据阶段。

| 特性 | `mut` | Shadowing |
| --- | --- | --- |
| 是否同一个绑定 | 是 | 否 |
| 是否再次写 `let` | 否 | 是 |
| 能否改变值 | 可以 | 可以 |
| 能否改变类型 | 不可以 | 可以 |
| 更适合表达 | 状态变化 | 数据转换阶段 |

## Shadowing 适合数据处理流程

Shadowing 很适合表达“业务概念不变，但数据进入了新的处理阶段”。

```rust
fn main() {
    let input = "  123  ";
    let input = input.trim();
    let input = input.parse::<u32>().unwrap();
    println!("{}", input);
}
```

如果不用 Shadowing，可能需要 `raw_input`、`trimmed_input`、`parsed_input` 这类中间名字。当前两个中间结果后续不再需要时，Shadowing 可以减少过期中间状态被误用的机会。

## 作用域中的 Shadowing

内层作用域可以遮蔽外层变量，内层结束后，外层变量再次可见。

```rust
fn main() {
    let x = 5;

    {
        let x = 10;
        println!("{}", x);
    }

    println!("{}", x);
}
```

输出是 `10` 和 `5`。内层 `x` 只在内层作用域有效，离开作用域后外层 `x` 继续可见。

## 语法先这样记

| 写法 | 含义 |
| --- | --- |
| `let x = ...` | 声明默认不可变变量 |
| `let mut x = ...` | 声明允许修改的变量 |
| `const X: T = ...` | 声明固定常量 |
| 再次 `let x = ...` | 创建新变量并遮蔽旧变量 |

最简记忆：`let` 默认别动它，`let mut` 表示后面会修改它，`const` 表示程序固定规则，Shadowing 不是修改旧值，而是创建新的数据阶段。

## 为什么默认不可变

Rust 完全可以设计成默认可变、需要不可变时再加修饰符，但它选择默认不可变，真正需要改变时显式写 `mut`。这样做的核心收益是降低状态追踪成本。

```rust
let user = load_user();
let config = load_config();
let timeout = 30;
let mut retry_count = 0;
let request_id = create_request_id();
```

阅读这段代码时，可以快速知道 `user`、`config`、`timeout`、`request_id` 默认不会重新赋值，真正需要重点追踪的是 `retry_count`，因为它显式带有 `mut`。`mut` 不只是给编译器看的，也是给未来读代码的人看的，它直接暴露了“这里存在状态变化”。

程序难维护的常见原因之一是状态太多、变化太多、变化位置太分散。不可变性最重要的价值不是“不让赋值”，而是减少开发者脑子里需要维护的状态变化，降低代码推理复杂度。

## 为什么 mut 必须显式

Rust 没有禁止修改，它只是要求修改意图必须明确表达。

```rust
let mut retry_count = 0;
```

这既告诉编译器允许 `retry_count` 改变，也告诉开发者这里存在状态变化。Rust 的思想不是可变性不好，而是可变性有认知成本，所以应该明确标识它出现在哪里。

实际工程当然需要状态变化，例如计数器、集合、缓存、状态机、Buffer、Tree、Graph 等结构，很多时候原地修改比复制并创建新实例更自然、更高效。Rust 真正选择的是：默认不可变，需要时允许高效修改，并让修改能力显式出现。

## 与并发的关系

如果多个线程只读取同一份数据，通常比较容易推理；真正危险的是读取和写入同时发生。Rust 后面的借用系统会把共享和修改关系变成编译器可以检查的规则。

```mermaid
flowchart TD
  A["let / mut"] --> B["变量可变性"]
  B --> C["引用可变性"]
  C --> D["借用"]
  D --> E["所有权"]
  E --> F["生命周期"]
  F --> G["并发安全"]
```

后续会遇到 `&T` 和 `&mut T`。可以先建立一个简化模型：`&T` 表示共享读取，`&mut T` 表示可变访问。Rust 经典规则可以粗略理解为：多个读取者，或者一个具有独占意义的可变访问。

## 与编译器优化的关系

Rust 对可变引用的限制除了安全性，还有一个副作用：给编译器更多关于内存访问关系的信息。alias 可以简单理解为两个引用或指针指向重叠的内存区域。如果 A 和 B 可能指向同一块内存，并且 B 还能修改，编译器就必须非常谨慎。

Rust 对 `&mut` 的别名约束让编译器在满足规则时做更多静态推理，例如把值保存在寄存器、减少重复读取、消除部分无意义写入、重新排列部分读写、帮助循环向量化、帮助常量传播和死代码消除。

这不表示不可变一定更快，也不表示 `mut` 一定更慢。更准确的说法是：更强的内存访问约束能给编译器更多可以证明的信息，某些情况下允许更积极的优化。

## 为什么 Shadowing 不是多余设计

有了 `mut` 以后，Shadowing 看起来似乎多余，但两者表达的是不同的程序意图。

```rust
let mut count = 0;
count += 1;
```

这表达同一个 `count` 的状态变化。

```rust
let input = "  123  ";
let input = input.trim();
let input = input.parse::<u32>().unwrap();
```

这表达业务概念仍然是 `input`，但它已经进入新的数据阶段。Shadowing 的价值不只是少起几个变量名，它还能减少旧中间状态被误用。

## Rust API 中的 mut 命名

Rust 标准库和生态中经常能看到 `iter` / `iter_mut`、`get` / `get_mut`、`as_ref` / `as_mut`。这体现了同一个设计思想：可变能力应该在 API 表面明确可见。也就是说，“可变必须显式”不只存在于 `let mut`，也贯穿 Rust 的 API 设计。

## 不要误解 let

`let x = ...` 首先约束的是绑定 `x` 是否允许重新赋值，但不要把它误解成“内部数据永远不会变化”。Rust 后面还有 Interior Mutability，也就是内部可变性，例如 `Cell`、`RefCell`、`Mutex`、`RwLock`、`Atomic` 等类型允许内部状态在特定规则下变化。

这一章可以先记住：`let x` 表示绑定 `x` 默认不能重新赋值。完整模型等学习所有权、借用和内部可变性时再建立。

## Rust 真正想做什么

Rust 并不是反对状态变化，而是在表达：**状态变化有成本，因此不应该无处不在、悄悄发生**。

```mermaid
flowchart TD
  A["普通变量"] --> B["默认不可变"]
  B --> C["减少默认存在的状态变化"]
  D["确实需要改变"] --> E["显式 mut"]
  E --> F["告诉编译器和开发者这里存在状态变化"]
  G["数据进入新阶段"] --> H["Shadowing"]
  H --> I["创建新的不可变绑定"]
  J["程序固定规则"] --> K["const"]
```

这种设计给开发者带来的实际收益包括：更容易阅读代码，更容易定位 Bug，代码意图更明确，为所有权和借用系统打基础，对并发更友好，把一部分问题提前到编译期，更强的内存访问规则也有利于编译器优化。

代价也很明显：学习成本更高。刚开始会经常疑惑为什么不能改、为什么要写 `mut`、为什么这里不能同时借用、为什么编译器又拒绝。学习 Rust 时，一个重要思路不是“怎么绕过编译器”，而是“编译器现在要求我证明什么”。

## 和后续知识的关系

变量这一章看起来基础，实际上是在建立 Rust 最重要的一组问题：谁拥有数据，谁可以读，谁可以改，以及这种能力在什么时候有效。

```mermaid
flowchart TD
  A["let / mut / const / Shadowing"] --> B["Ownership"]
  B --> C["Borrowing"]
  C --> D["&T / &mut T"]
  D --> E["Lifetime"]
  E --> F["Interior Mutability"]
  F --> G["Send / Sync"]
  G --> H["Mutex / RwLock / Atomic"]
  H --> I["Fearless Concurrency"]
```

## 总结

如果只记语法：`let` 默认不可变，`let mut` 允许修改，`const` 是固定常量，Shadowing 是重新声明同名变量。如果理解 Rust 的设计：默认不可变用于减少默认存在的状态变化，显式 `mut` 让修改意图直接体现在代码里，Shadowing 表达数据进入新的阶段，`const` 表达程序固定规则。

一句话总结：**Rust 并不禁止状态变化，而是要求状态变化尽量显式，并把可以由编译器验证的状态规则交给编译器**。这也是为什么一个看起来简单的 `let mut`，最终会连接到 Ownership、Borrowing、Lifetime、Concurrency 和 Memory Safety。

## 参考资料

- [The Rust Programming Language - Variables and Mutability](https://doc.rust-lang.org/book/ch03-01-variables-and-mutability.html)
- [The Rust Reference - Variables](https://doc.rust-lang.org/reference/variables.html)
- [Rust RFC 0199 - Ownership Variants](https://rust-lang.github.io/rfcs/0199-ownership-variants.html)
- [The Rustonomicon - Aliasing](https://doc.rust-lang.org/nomicon/aliasing.html)
- [Rust By Example - Mutability](https://doc.rust-lang.org/rust-by-example/scope/borrow/mut.html)
