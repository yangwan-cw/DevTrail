---
title: BeanFactory 与 ApplicationContext
---

# BeanFactory 与 ApplicationContext

Spring 中经常会提到“Spring 容器”。但是严格来说，Spring 容器并不是某一个具体的类，而是由一套接口和实现类组成的体系。其中最重要的两个接口就是 **BeanFactory** 和 **ApplicationContext**。如果后面要继续学习 Bean 生命周期、BeanPostProcessor、AOP、Spring Boot 启动过程，这两个接口必须先理解清楚。

这一部分最核心的问题是：BeanFactory 和 ApplicationContext 分别是什么？两者是什么关系？为什么平时几乎都在使用 ApplicationContext，但又说 BeanFactory 才是 Spring 容器的核心？

## 先看最重要的结论

可以先记住：**BeanFactory 是 Spring Bean 容器最基础、最核心的接口**，而 **ApplicationContext 在 BeanFactory 能力的基础上，又扩展了更多企业应用需要的功能**。两者不是完全独立的两个容器体系，它们的关系更接近：

```text
BeanFactory
     ↑
     │ 间接继承
     │
ApplicationContext
     ↑
     │
ConfigurableApplicationContext
```

因此 ApplicationContext 本身具备 BeanFactory 的 Bean 管理能力，同时又提供了更多高级能力。

## 从 Spring Boot 启动入口看 ApplicationContext

平时启动 Spring Boot 时，我们经常这样写：

```java
@SpringBootApplication
public class Application {

    public static void main(String[] args) {
        SpringApplication.run(Application.class, args);
    }
}
```

很多时候我们不会关心 `SpringApplication.run(...)` 到底返回了什么。实际上它有返回值：

```java
ConfigurableApplicationContext context =
        SpringApplication.run(Application.class, args);
```

返回类型是 `ConfigurableApplicationContext`，从名字就能看出来它属于 ApplicationContext 体系。也就是说，Spring Boot 启动完成以后，最终会得到一个 ApplicationContext 类型的 Spring 容器。因此以后看到 `ApplicationContext context`，可以直接理解为当前 Spring 应用的容器上下文。

## ConfigurableApplicationContext 是什么

ConfigurableApplicationContext 是 ApplicationContext 的子接口，可以简单理解为：**在 ApplicationContext 基础上，又增加了一些容器配置和生命周期管理能力**。Spring Boot 启动后返回它，是因为 Spring Boot 不只是需要从容器里获取 Bean，还需要启动容器、刷新容器、关闭容器、配置环境，所以返回的是功能更完整的 ConfigurableApplicationContext。

## ApplicationContext 和 BeanFactory 的继承关系

查看 ApplicationContext 定义，可以发现它并不是只继承一个 BeanFactory。它继承了多个接口，其中与 Bean 管理有关的重要接口包括 ListableBeanFactory 和 HierarchicalBeanFactory，而这些接口最终又继承 BeanFactory。

```text
                BeanFactory
                ↑       ↑
                │       │
HierarchicalBeanFactory  ListableBeanFactory
                \       /
                 \     /
              ApplicationContext
```

因此我们可以说 ApplicationContext 间接继承了 BeanFactory。所以 BeanFactory 能做的基础 Bean 操作，ApplicationContext 通常也能做。

## BeanFactory 是什么

BeanFactory 可以理解成：**Spring 管理 Bean 最基础的容器接口**。它定义了 Spring 容器最核心的一系列 Bean 操作，例如 `getBean(...)`。我们可以通过 `context.getBean("userService")` 或者 `context.getBean(UserService.class)` 获取 Spring 管理的对象，这背后的核心 Bean 查询能力来自 BeanFactory 体系。

所以 BeanFactory 最重要的职责可以概括成：**管理和获取 Bean**。

## 什么叫 BeanFactory 是 Spring 的核心容器

平时开发我们几乎不会直接写 `BeanFactory beanFactory`，更多会看到 `ApplicationContext applicationContext`，但这并不意味着 BeanFactory 不重要。恰恰相反，Spring 中最底层的 Bean 创建、Bean 查找、依赖关系以及 Bean 生命周期管理，都建立在 BeanFactory 体系之上。ApplicationContext 在它的基础上增加了更多功能。

可以先粗略理解成：BeanFactory 解决 Bean 管理，ApplicationContext 在 Bean 管理之外继续提供应用上下文能力。所以说 BeanFactory 更“核心”，指的是 Bean 容器最基础的实现机制以 BeanFactory 为中心，并不是说实际开发应该优先直接使用 BeanFactory。实际 Spring 应用中，ApplicationContext 才是更加常用、更加完整的容器接口。

## ApplicationContext 的 getBean 最终还是依赖 BeanFactory

例如 `context.getBean("userService")`，表面上是 ApplicationContext 在执行 `getBean()`。但是从 Spring 实现角度继续向下看，会发现很多 ApplicationContext 实现最终会获取内部的 BeanFactory，然后把真正的 Bean 操作交给它。

```text
ApplicationContext
       │
       │ getBean()
       ↓
内部 BeanFactory
       │
       │ getBean()
       ↓
      Bean
```

也就是说，ApplicationContext 并没有重新发明一整套 Bean 管理机制，而是在底层 BeanFactory 能力之上继续扩展。这也是理解 Spring 源码很重要的一层关系：**ApplicationContext 是更高层的应用容器，而底层 Bean 管理仍然依赖 BeanFactory**。

## ApplicationContext 是扩展版 BeanFactory

ApplicationContext 不只是一个 Bean 容器。它还继承了很多其他接口，从而获得更多能力。可以先建立这样的认识：

```text
ApplicationContext
│
├── Bean 管理
├── 资源访问
├── 环境相关能力
├── 国际化消息
└── 事件发布
```

BeanFactory 更关注 Bean，ApplicationContext 则更加关注整个 Spring 应用运行环境。所以它名字才叫 Application Context，也就是应用上下文。

## 为什么 ApplicationContext 需要这些额外能力

一个真正的企业应用显然不仅仅需要创建 Bean 和获取 Bean，还可能需要读取配置、加载资源文件、监听事件、发布事件、获取运行环境、处理国际化信息。如果这些能力全部塞进 BeanFactory，一个接口就会变得非常庞大。

Spring 采用的是**接口拆分 + 组合能力**的设计：不同接口负责不同职责，ApplicationContext 再把这些能力组合起来。这本身也是 Spring 很值得学习的设计思想：**一个接口不要承担所有职责**。

## BeanFactory 与 ApplicationContext 可以怎么理解

如果只为了快速建立直觉，可以这样类比。BeanFactory 更像 Bean 管理中心，它关心有哪些 Bean、Bean 怎么创建、Bean 怎么获取、Bean 之间是什么关系。ApplicationContext 更像完整的 Spring 应用运行上下文，除了 Bean 管理以外，它还关心资源、事件、环境、消息、应用生命周期。

所以可以记成：**BeanFactory 提供 Bean 容器基础能力，ApplicationContext 提供完整应用容器能力**。

## Spring Bean 实际存在哪里

调试 Spring 容器时，经常会看到 `singletonObjects` 这样的结构。很多人第一次看到会认为 BeanFactory 就是一个 Map，这种理解也不够准确。Spring 底层确实会使用 Map 等数据结构保存已经创建好的单例 Bean，例如 `singletonObjects` 的职责可以简单理解成保存已经完成创建的单例对象。

```text
singletonObjects
├── userService  → UserService 对象
├── orderService → OrderService 对象
└── dataSource   → DataSource 对象
```

但严格来说，`singletonObjects` 并不是定义在 BeanFactory 接口本身，它位于 Spring 更底层的单例 Bean 注册实现体系中，例如 DefaultSingletonBeanRegistry。而实际最常见、非常核心的 BeanFactory 实现之一是 **DefaultListableBeanFactory**，后面研究 Spring 容器源码时会经常遇到这个类。

## DefaultListableBeanFactory 很重要

以后深入 Spring Bean 生命周期时，会不断看到 DefaultListableBeanFactory。它可以先理解成：**Spring 中一个非常核心、功能非常完整的 BeanFactory 实现**。很多 ApplicationContext 内部最终都会使用类似这样的 BeanFactory 实现来真正管理 Bean。

后面学习源码时，很容易形成这样的调用关系：

```text
ApplicationContext
       ↓
DefaultListableBeanFactory
       ↓
BeanDefinition
       ↓
创建 Bean
       ↓
Singleton Cache
```

现在不需要记具体源码，只需要先知道：**ApplicationContext 在更高层，BeanFactory 体系负责底层 Bean 管理**。

## BeanFactory 管的并不只是 getBean

如果只把 BeanFactory 理解成 `getBean()`，就太简单了。后面真正深入 Spring 后会发现，Bean 管理涉及非常多过程：

```text
Bean 定义
    ↓
Bean 实例化
    ↓
属性填充
    ↓
依赖注入
    ↓
初始化
    ↓
BeanPostProcessor
    ↓
单例缓存
    ↓
Bean 销毁
```

这些共同构成 Bean 生命周期，而这些能力的核心实现，大量都位于 BeanFactory 相关的实现体系中。所以这一节只是先建立：**BeanFactory 是底层 Bean 容器核心**，后面学习 Bean 生命周期时，再逐渐进入它的内部。

## 为什么平时使用 ApplicationContext，而不是 BeanFactory

虽然 BeanFactory 更底层，但正常业务开发通常不需要直接操作底层容器。Spring Boot 已经帮我们创建 ApplicationContext，它既具有 BeanFactory 的 `getBean()` 能力，又具有事件机制、资源加载、环境信息、国际化、生命周期管理。因此实际开发使用 ApplicationContext 更加方便。

可以理解成：**BeanFactory 是底座，ApplicationContext 是建立在底座之上的完整应用容器**。

## 这和 Spring Boot 又是什么关系

现在可以把关系继续向上串起来：

```text
Spring Boot
    ↓
SpringApplication.run()
    ↓
ConfigurableApplicationContext
    ↓
ApplicationContext
    ↓
BeanFactory 体系
    ↓
Bean
```

以前看到 `SpringApplication.run(...)` 可能只理解成启动 Spring Boot。现在可以进一步理解成：启动过程中会创建并初始化一个 Spring ApplicationContext，这个 ApplicationContext 又负责管理整个应用中的 Bean 和其他 Spring 基础设施。因此 `SpringApplication.run(...)` 绝不仅仅是在启动一个 main 方法，它真正启动的是一整个 Spring 应用容器。

## ApplicationContext 还提供事件能力

Spring 事件机制是 ApplicationContext 提供的重要扩展能力之一。这项能力并不是 BeanFactory 最核心的职责，而属于 ApplicationContext 的应用级能力。

```text
对象 A
 ↓
发布事件
 ↓
ApplicationContext
 ↓
通知监听者
 ↓
对象 B
```

这样 A 不需要直接调用 `b.xxx()`，而是 A 发布事件，B 监听事件，从而降低双方直接依赖。事件机制可以用于对象之间的解耦。后面单独学习事件时再详细展开，现在只需要知道：**事件发布是 ApplicationContext 相比基础 BeanFactory 增加的重要能力之一**。

## 从源码学习角度应该先记住什么

这一部分不要急着记各种接口方法，现阶段最值得记的是层次关系：

```text
BeanFactory
      ↑
      │
ApplicationContext
      ↑
      │
ConfigurableApplicationContext
```

同时从实现角度理解：

```text
ApplicationContext
       ↓
内部使用 BeanFactory
       ↓
管理 Bean
```

再把 Spring Boot 启动入口串起来：

```text
SpringApplication.run()
        ↓
返回 ConfigurableApplicationContext
```

这三层关系先搞清楚，后面看 Spring 源码会容易很多。

## 总结

这一节最重要的结论只有几个。**BeanFactory 是 Spring Bean 管理体系最基础的核心接口**，主要关注 Bean 的创建、查找和管理。**ApplicationContext 间接继承 BeanFactory 体系**，所以它拥有 BeanFactory 的 Bean 管理能力，同时还扩展事件、资源、环境等应用级能力，因此 ApplicationContext 可以理解成更加完整的 Spring 应用容器。

ConfigurableApplicationContext 又是 ApplicationContext 的子接口，Spring Boot 的 `SpringApplication.run(...)` 最终返回的就是 ConfigurableApplicationContext。整个关系可以记成：

```text
SpringApplication.run()
        ↓
ConfigurableApplicationContext
        ↓
ApplicationContext
        ↓
BeanFactory
        ↓
Bean
```

最后记住一句话：**BeanFactory 是 Spring Bean 容器的底层核心，ApplicationContext 在 BeanFactory 的基础上提供了更加完整的应用上下文能力**。以后继续研究 Spring Bean 生命周期时，重点会逐渐下沉到 BeanFactory；研究 Spring 的事件、资源、环境等能力时，则会更多看到 ApplicationContext。
