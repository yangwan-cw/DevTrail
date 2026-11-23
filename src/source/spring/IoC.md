---
title: IoC
---

# IOC

## IoC 基础与设计思想

### 在学习源码之前，为什么对象的创建权要交给容器

在开始学习之前，我们先不讲什么Spring，我们先讲一些前因后果。什么是对象？为什么程序中的对象需要被管理？为什么这个管理权要交给 Spring？

### 什么是对象（Object）？

- 类在 Java 中像是一个蓝图的概念，对现实生活中一个抽象。
- 对象（Object）是类的实例。

这一块我们点到这里。也就是说，一个类会产生大量的实例。

```java
public class UserService {

    private String serviceName = "用户服务";

    public void createUser() {
        System.out.println("创建用户");
    }
}
```

这里 UserService 只是一个类的定义。
当我们执行：

```java
UserService userService = new UserService();
```

就创建了一个 UserService 对象。

```mermaid
flowchart LR
  subgraph CLS["UserService 类"]
    direction TB
    A1["serviceName"]
    A2["createUser()"]
    A3["定义结构与行为"]
    A1 --- A2
    A2 --- A3
  end
  subgraph OBJ["对象实例"]
    direction TB
    B1["serviceName = '用户服务'"]
    B2["createUser()"]
    B3["运行时的实例"]
    B1 --- B2
    B2 --- B3
  end
  CLS -->|"new"| OBJ
  style CLS fill:#f2f3f5,stroke:#8a8f99,stroke-width:2px,color:#1f2329
  style OBJ fill:#e8f6f4,stroke:#0f9b8e,stroke-width:2px,color:#1f2323
  linkStyle 2 stroke:#0f9b8e,stroke-width:3px,color:#0f9b8e
```

这一块我们可以疯狂创建多个对象：

```java
UserService a = new UserService();
UserService b = new UserService();

System.out.println(a == b); // false
```

虽然它们属于同一个类，但 a 和 b 引用的是两个不同的对象。到这里，还没涉及到 IOC。

### 为什么对象需要被管理？

假设你的项目只有一个 UserService，直接 new 就能解决问题。

但是随着系统越来越复杂，一个服务往往依赖其他服务。一般来说，大型系统有非常多的业务模块。不能保证一个 new 能解决的则是一个问题。

如下：

```java
public class UserService {

    private UserRepository repository =
            new UserRepository();

    private EmailService emailService =
            new EmailService();

    public void register() {
        repository.save();
        emailService.send();
    }
}
```

这是一个没有 IoC 的版本。现在 UserService 依赖：

- UserRepository：保存用户数据。
- EmailService：发送邮件。

这时有一个问题。UserService 不仅负责业务逻辑，还负责创建它依赖的对象。

那么这意味着什么？如果你的系统非常大，那么开发者要去维护非常多的创建、销毁等操作。

这就是大型系统上要面临的问题：

- 设计模式中的单一职责。
- 维护繁琐。大型系统中，关系错综复杂。

这些问题并不是 Java 语言本身无法解决，而是如果全部由业务代码手动处理，维护成本会越来越高。

### IoC 是如何解决这个问题的？

IoC，全称 Inversion of Control，中文叫控制反转。所谓控制反转，最关键的是：

:::info
原来由业务代码主动控制对象的创建和依赖组装，现在把这部分控制权交给外部容器。
:::

先看没有 IoC 时：

```java
public class UserService {

    private final UserRepository repository;

    public UserService() {
        this.repository = new UserRepository();
    }
}
```

UserService 自己决定使用哪个 UserRepository 实现。现在修改为构造器注入：

```java
public class UserService {

    private final UserRepository repository;

    public UserService(UserRepository repository) {
        this.repository = repository;
    }
}

```

注意变化：UserService 不再创建 UserRepository，而是要求外部提供。

如果使用 Spring：

```java
@Repository
public class UserRepository {
  public void save() {
    System.out.println("保存用户");
  }
}
@Service
public class UserService {

  private final UserRepository repository;

  public UserService(UserRepository repository) {
    this.repository = repository;
  }
}
```

Spring 会在适当的时候创建这两个 Bean，并将 UserRepository 注入 UserService。

这里需要注意一个**非常重要的区别**：

- IoC 是**设计思想**：把对象创建和依赖组装的控制权转移出去。
- DI（Dependency Injection）是**实现方式**：由外部把依赖提供给对象。
- Spring IoC Container 是**具体实现**：帮助我们管理 Bean 的创建、依赖、生命周期等。

另外，即使不使用 Spring，也可以手动实现依赖注入：

```java
UserRepository repository = new UserRepository();

UserService service = new UserService(repository);
```

所以 IoC 并不是 Spring 发明出来的一种特殊语法。

### IOC 源码

这一次，我们不再停留在 @Component、@Autowired 的这种简单的使用层面，而是站在 Spring 框架设计者 的角度，理解 IoC 容器的内部架构。

### 如果让你自己开发一个 IoC 容器，你会怎么设计？

其实最简单的做法是：

```java
public class SimpleContainer {

    private final Map<String, Object> beans = new HashMap<>();

    public void register(String name, Object bean) {
        beans.put(name, bean);
    }

    public Object getBean(String name) {
        return beans.get(name);
    }
}
```

通过一个 map 将对象存储。使用起来很简单：

```java
SimpleContainer container = new SimpleContainer();

container.register("userService", new UserService());

UserService service =
    (UserService) container.getBean("userService");
```

这时候就具备了设置、获取对象等操作。

但是，这还远远不是 Spring IoC。因为 Spring 需要解决的是：如何根据对象的定义，自动创建对象、组装依赖、控制生命周期，并允许外部扩展这个过程。

### IoC 的简单使用

用同一个用户注册例子看四种写法。分别运行各节的启动代码，每次只采用一种配置。

前三种使用 `spring-context`，最后一种使用 Spring Boot 3.x 项目的 `spring-boot-starter`。

先定义两个类，分别放在 `com.example.user` 包下的 `UserRepository.java` 和 `UserService.java` 中。

```java
package com.example.user;

public class UserRepository {

    public void save(String username) {
        System.out.println("保存用户：" + username);
    }
}
```

```java
package com.example.user;

public class UserService {

    private final UserRepository repository;

    public UserService(UserRepository repository) {
        this.repository = repository;
    }

    public void register(String username) {
        repository.save(username);
    }
}
```

四种写法都由 Spring 容器提供 `UserRepository`，然后通过构造器交给 `UserService`。

#### XML 配置

在 `src/main/resources/beans.xml` 中声明两个 Bean。用 `<constructor-arg ref="userRepository"/>` 将仓库 Bean 传给服务的构造器。

```xml
<?xml version="1.0" encoding="UTF-8"?>
<beans xmlns="http://www.springframework.org/schema/beans"
       xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
       xsi:schemaLocation="http://www.springframework.org/schema/beans
                           https://www.springframework.org/schema/beans/spring-beans.xsd">

    <bean id="userRepository" class="com.example.user.UserRepository"/>

    <bean id="userService" class="com.example.user.UserService">
        <constructor-arg ref="userRepository"/>
    </bean>
</beans>
```

在 `main` 方法中加载 XML，然后从容器取出服务。

```java
import com.example.user.UserService;
import org.springframework.context.support.ClassPathXmlApplicationContext;

public class DemoApplication {

    public static void main(String[] args) {
        try (var context = new ClassPathXmlApplicationContext("beans.xml")) {
            context.getBean(UserService.class).register("小明");
        }
    }
}
```

#### 注解与组件扫描

在 `UserRepository` 类上加 `@Repository`，在 `UserService` 类上加 `@Service`。分别导入 `org.springframework.stereotype.Repository` 和 `org.springframework.stereotype.Service`。服务只有一个构造器，可以省略 `@Autowired`。

用 `AnnotationConfigApplicationContext` 扫描这两个类所在的包。扫描到组件后，Spring 根据构造器的参数类型找到 `UserRepository` 并完成注入。

```java
import com.example.user.UserService;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;

public class DemoApplication {

    public static void main(String[] args) {
        try (var context = new AnnotationConfigApplicationContext("com.example.user")) {
            context.getBean(UserService.class).register("小明");
        }
    }
}
```

#### Java Config

使用开头的两个业务类，添加一个 `@Configuration` 配置类。每个 `@Bean` 方法声明一个 Bean。Spring 调用 `userService()` 时，会为方法参数提供容器中的 `UserRepository`。

```java
package com.example.user;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
public class UserConfig {

    @Bean
    public UserRepository userRepository() {
        return new UserRepository();
    }

    @Bean
    public UserService userService(UserRepository repository) {
        return new UserService(repository);
    }
}
```

在 `main` 方法中显式加载配置类。

```java
import com.example.user.UserConfig;
import com.example.user.UserService;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;

public class DemoApplication {

    public static void main(String[] args) {
        try (var context = new AnnotationConfigApplicationContext(UserConfig.class)) {
            context.getBean(UserService.class).register("小明");
        }
    }
}
```

#### Spring Boot 自动配置

使用开头的两个业务类。假设一个公共模块要给应用提供默认的用户服务，就可以用自动配置声明这两个 Bean，再用 `@ConditionalOnMissingBean` 允许应用提供自己的实现。

```java
package com.example.autoconfigure;

import com.example.user.UserRepository;
import com.example.user.UserService;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;

@AutoConfiguration
public class UserAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean
    public UserRepository userRepository() {
        return new UserRepository();
    }

    @Bean
    @ConditionalOnMissingBean
    public UserService userService(UserRepository repository) {
        return new UserService(repository);
    }
}
```

在 `src/main/resources/META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports` 中写入配置类的全限定名。如果把它做成公共模块，这个资源文件与配置类一起打包。

```text
com.example.autoconfigure.UserAutoConfiguration
```

将入口放在 `com.example.app` 包中。`@SpringBootApplication` 启用自动配置，Boot 从上述文件发现 `UserAutoConfiguration`。这时入口的组件扫描范围是 `com.example.app` 及其子包。

```java
package com.example.app;

import com.example.user.UserService;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class DemoApplication {

    public static void main(String[] args) {
        try (var context = SpringApplication.run(DemoApplication.class, args)) {
            context.getBean(UserService.class).register("小明");
        }
    }
}
```

#### 从容器获取 Bean

四段启动代码都用 `context.getBean(UserService.class)` 按类型取出服务，调用后打印 `保存用户：小明`。按类型获取要求 Spring 能确定唯一候选 Bean。

XML 示例也可以用 `context.getBean("userService", UserService.class)` 按名称和类型获取。

应用入口或测试可以直接用 `getBean()`。如果另一个业务 Bean 需要 `UserService`，通常在它的构造器中声明 `UserService` 参数，由容器注入。

## IoC 容器整体架构

### Spring IOC 的整体架构

在研究 IOC 架构时，最重要的不是一开始就研究 ApplicationContext 的所有源码。

没有理解清楚目标去研究代码会进进入混乱的一个状态。这小章节，确认目标。

:::info
Spring 如何把一个普通 Java 对象，变成由容器统一创建、管理和维护的 Bean？
:::

### Spring IOC 的架构可以分成四个核心部分：

1. BeanDefinition：描述 Bean 应该如何创建。
2. BeanFactory：负责 Bean 的创建、依赖注入与管理。
3. ApplicationContext：在 BeanFactory 基础上提供更完整的应用容器能力。
4. BeanPostProcessor：介入 Bean 生命周期，实现扩展和增强。

#### 整体架构图

```mermaid
flowchart TD
    SRC["Bean 配置来源<br/>XML / @Component / @Bean"]
    BD["BeanDefinition<br/>Bean 的元数据定义"]

    subgraph AC["ApplicationContext ｜ 应用级 IoC 容器"]
        direction TB
        BF["BeanFactory<br/>Bean 创建 / 依赖注入 / 作用域"]
        BI["Bean 实例<br/>UserService 等"]
        BPP["BeanPostProcessor<br/>初始化前后增强"]

        BF --> BI
        BPP -.-> BI
    end

    USE["业务代码通过容器获取 / 注入 Bean"]

    SRC --> BD
    BD --> BF
    AC --> USE

    classDef gray fill:#ececec,stroke:#5b6472,color:#1a1a1a
    classDef blue fill:#e3ebfd,stroke:#4285f4,color:#1a1a1a
    classDef lightgreen fill:#dbeee2,stroke:#16a34a,color:#1a1a1a
    classDef orange fill:#fbeadc,stroke:#ea7317,color:#1a1a1a
    classDef purple fill:#ece4f9,stroke:#8b5cf6,color:#1a1a1a
    classDef plain fill:#ffffff,stroke:#5b6472,color:#1a1a1a

    class SRC gray
    class BD blue
    class BF lightgreen
    class BI orange
    class BPP purple
    class USE plain

    style AC fill:#f3fbf6,stroke:#16a34a,stroke-width:2px

    linkStyle default stroke:#5b6472,stroke-width:2px
```

从上方结构中，我们了解到，一个基本的流程是配置来源 → BeanDefinition → 容器 → 业务注入。

里面有很多细节，在了解如何使用 IOC 之后会更加清楚。

### BeanFactory 与 ApplicationContext
在 Spring IoC 容器中，BeanFactory 和 ApplicationContext 是两个非常核心的接口。既然 BeanFactory 已经能够管理 Bean，为什么 Spring 还要设计 ApplicationContext？
要理解这个问题，不能只看两个接口提供了哪些方法，更重要的是理解它们在 Spring 架构中的职责，以及为什么要分层设计。

#### BeanFactory：IoC 容器的基础能力
BeanFactory 属于 
:::info
package org.springframework.beans.factory;
:::

它是 Spring Bean 容器最基础的访问接口，定义了如何从容器中获取 Bean，以及如何查询 Bean 的基本信息。接口大概的情况如下
```java
public interface BeanFactory {

    Object getBean(String name) throws BeansException;

    <T> T getBean(String name, Class<T> requiredType)
            throws BeansException;

    <T> T getBean(Class<T> requiredType)
            throws BeansException;

    boolean containsBean(String name);

    boolean isSingleton(String name);

    Class<?> getType(String name);
}
```
从这段代码可以看出，BeanFactory 主要解决以下问题：
- Bean 的获取：通过名称或类型查找 Bean。
- Bean 的查询：判断容器中是否存在某个 Bean。
- Bean 元信息查询：获取 Bean 的类型、作用域等信息。
不过，BeanFactory 只是接口，提供了规范的方法，不具备能力。这些工作由具体的容器实现及其相关组件承担。
- 例如，DefaultListableBeanFactory 就是 Spring 中一个非常重要的 BeanFactory 实现类。

#### ApplicationContext：面向应用的容器入口，ApplicationContext 位于：
> org.springframework.context.ApplicationContext



它并不是一个完全独立于 BeanFactory 的容器体系，而是在 BeanFactory 基础上，进一步扩展了应用运行时需要的能力。

简化后的接口结构：
```java
public interface ApplicationContext
        extends EnvironmentCapable,
        ListableBeanFactory,
        HierarchicalBeanFactory,
        MessageSource,
        ApplicationEventPublisher,
        ResourcePatternResolver {
}
```

这段代码体现出 Spring 的一个重要设计思想： 通过接口组合扩展能力，而不是把所有功能都塞进 BeanFactory。除此之外，ApplicationContext 还提供了以下的能力
- ListableBeanFactory	批量查询 Bean、按类型查找
- HierarchicalBeanFactory	支持父子 BeanFactory
- MessageSource	国际化消息处理
- ApplicationEventPublisher	应用事件发布
- ResourcePatternResolver	资源路径解析
- EnvironmentCapable	访问环境变量及配置属性

#### 那BeanFactory 和 ApplicationContext 属于什么关系

理解这两个接口，最容易混淆的是接口继承关系和实际实现关系。

```mermaid
classDiagram
    class BeanFactory {
        <<interface>>
    }
    class ListableBeanFactory {
        <<interface>>
    }
    class ApplicationContext {
        <<interface>>
    }
    class ConfigurableApplicationContext {
        <<interface>>
    }

    ListableBeanFactory --|> BeanFactory
    ApplicationContext --|> ListableBeanFactory
    ConfigurableApplicationContext ..> ApplicationContext : 继承

    style ApplicationContext fill:#d6e9fb,stroke:#3b82f6,color:#1e293b
    style BeanFactory fill:#eef0f3,stroke:#94a3b8,color:#1e293b
    style ListableBeanFactory fill:#eef0f3,stroke:#94a3b8,color:#1e293b
    style ConfigurableApplicationContext fill:#eef0f3,stroke:#94a3b8,color:#1e293b
```
这个是简单的结构，可以看出ApplicationContext 时间接的继承： BeanFactory

#### 为什么 Spring 要这样设计？
如果把 Bean 管理、国际化、事件机制、资源加载、环境配置全部放到 BeanFactory 中，那么所有实现 BeanFactory 的类都需要面对这些职责。维护起来非常的困难。这对于一个框架来说
是不能接受的。所以Spring 将基础容器与应用上下文分开，使得底层 Bean 管理机制可以独立复用，而上层应用容器能够按需要整合更多框架能力。

#### 


### BeanDefinition：Bean 的设计图纸
前面我们已经了解了 BeanFactory 与 ApplicationContext：
- BeanFactory 定义了 Bean 的获取与查询能力。
- ApplicationContext 在 BeanFactory 的基础上扩展了应用级能力。
现在有一个新的问题： Spring 容器是如何知道一个 Bean 应该怎样创建的？
例如，我们写下面的 
```java
@Component
public class UserService {

    @Autowired
    private UserRepository userRepository;
}
```
 Spring 需要知道：
1. 应该创建哪个类的对象？
2. 这个 Bean 叫什么名字？
3. 它是单例还是原型？
4. 是否需要延迟创建？
5. 它依赖哪些其他 Bean？
6. 创建完成后，需要执行哪些初始化操作？

如果框架设计混乱，定义满天飞的话，这显然很糟糕，所以 Spring 引入了一个非常重要的抽象：BeanDefinition。这个东西像是一张信息表一样，记录着用来描述 Bean 的元数据对象。它不是 Bean 实例，而是创建和管理 Bean 所需的一组定义信息。

#### 先理解为什么需要 BeanDefinition
假设我们自己实现一个简单的 IoC 容器。

最初可能是这样的：
```java
public class SimpleBeanFactory {

    private final Map<String, Object> beans = new HashMap<>();

    public void register(String name, Object bean) {
        beans.put(name, bean);
    }

    public Object getBean(String name) {
        return beans.get(name);
    }
}

```
🤣 老传统例子了。使用方式：
```java
SimpleBeanFactory factory = new SimpleBeanFactory();

factory.register("userService", new UserService());

UserService service =
(UserService) factory.getBean("userService");
```
这个容器虽然可以保存和获取对象，但有一个明显的问题： 对象必须由我们自己提前创建。 它无法决定什么时候创建对象，也不知道对象的依赖关系，更无法统一管理 Bean 的生命周期。
如果我们希望容器自己创建 Bean，就需要先描述 Bean 应该如何创建。相当于向容器提出了一个请求单，请求单里面有一定的规格， 让容器按照这个规格去创建一个 Bean。
拿上面的设计的话
```java
// 保存 Bean 的定义信息
Map<String, SimpleBeanDefinition> beanDefinitions;

// 保存已经创建好的单例 Bean
Map<String, Object> singletonObjects;
```
可以根据定义的beanDefinitions从中取出然后创建 Bean。

#### BeanDefinition 的源码结构
源码的位置在：
:::info
org.springframework.beans.factory.config
:::
BeanDefinition 同样的也是一个接口。

```java
public interface BeanDefinition
        extends AttributeAccessor, BeanMetadataElement {

    String SCOPE_SINGLETON = "singleton";

    String SCOPE_PROTOTYPE = "prototype";

    void setBeanClassName(String beanClassName);

    String getBeanClassName();

    void setScope(String scope);

    String getScope();

    void setLazyInit(boolean lazyInit);

    boolean isLazyInit();

    void setDependsOn(String... dependsOn);

    String[] getDependsOn();

    void setInitMethodName(String initMethodName);

    String getInitMethodName();

    void setDestroyMethodName(String destroyMethodName);

    String getDestroyMethodName();
}
```
| 分类 | 核心属性 | 对应 XML / 注解 | 默认值 | 作用 |
|---|---|---|---|---|
| Bean 身份 | `beanClassName` / `beanClass` | `class=""` | null | 描述 Bean 的类型。字段实际是 `volatile Object beanClass`，早期存类名字符串，解析后转成 `Class` 对象 |
| 作用域 | `scope` | `scope=""` / `@Scope` | `SCOPE_DEFAULT`（等价 singleton） | `singleton`、`prototype`，Web 下还有 request / session |
| 创建策略 | `lazyInit` | `lazy-init=""` / `@Lazy` | false | true 则不在 `preInstantiateSingletons` 阶段预建，首次 `getBean` 才创建（仅对单例有意义） |
| 依赖关系 | `dependsOn` | `depends-on=""` / `@DependsOn` | null | `String[]`，强制指定哪些 Bean 必须先于自己实例化 |
| 生命周期 | `initMethodName` | `init-method=""` / `@Bean(initMethod=)` | null | 自定义初始化回调方法名 |
| 生命周期 | `destroyMethodName` | `destroy-method=""` / `@Bean(destroyMethod=)` | null | 自定义销毁回调方法名 |
| 构造与属性 | `constructorArgumentValues` | `<constructor-arg>` | 空对象 | 构造器参数，构造器注入的元数据来源 |
| 构造与属性 | `propertyValues`（`MutablePropertyValues`） | `<property>` | 空对象 | 属性键值对，setter / 字段注入的元数据来源 |




#### BeanDefinition 的实现类

在 IDEA 中，打开 BeanDefinition，按 Control + H，可以查看它的类型层次结构。

几个值得关注的类型：

| 类型 | 核心作用 |
| --- | --- |
| `AbstractBeanDefinition` | 抽象基类，提供大量通用属性及实现 |
| `GenericBeanDefinition` | 通用 Bean 定义 |
| `RootBeanDefinition` | 常用于容器内部合并后的 Bean 定义 |
| `AnnotatedBeanDefinition` | 描述携带注解元信息的 Bean 定义 |
| `ScannedGenericBeanDefinition` | 组件扫描过程中使用的 Bean 定义 |
| `AnnotatedGenericBeanDefinition` | 基于注解元数据构建的 Bean 定义 |

这些类型并不是完全平行的继承关系，例如 AnnotatedBeanDefinition 是接口，而 ScannedGenericBeanDefinition 是具体实现类。
Home+1

这里建议优先看三个类：

AbstractBeanDefinition → GenericBeanDefinition → RootBeanDefinition

#### 尝试调试Bean
比起直接逐行阅读接口，更推荐通过一个最小案例理解它。
```java
import org.springframework.beans.factory.config.BeanDefinition;
import org.springframework.beans.factory.support.DefaultListableBeanFactory;
import org.springframework.beans.factory.support.RootBeanDefinition;

public class BeanDefinitionDemo {

    public static void main(String[] args) {

        // 创建 BeanFactory
        DefaultListableBeanFactory factory =
                new DefaultListableBeanFactory();

        // 创建 BeanDefinition
        BeanDefinition definition =
                new RootBeanDefinition(UserService.class);

        // 将 BeanDefinition 注册到容器
        factory.registerBeanDefinition(
                "userService", definition);

        // 根据定义获取 Bean
        UserService service =
                factory.getBean("userService", UserService.class);

        System.out.println(service);
    }

    static class UserService {
    }
}
```



### BeanDefinitionRegistry 与 BeanFactory

前面介绍了三个概念。**BeanDefinition** 描述 Bean 应该如何创建，**BeanFactory** 提供获取和查询 Bean 的入口，**ApplicationContext** 则在工厂的基础上提供环境配置、事件发布和国际化等应用级能力。

现在把这三个概念放进同一个场景：容器已经拿到了 `UserService` 的定义，也提供了 `getBean()`。那么，**这份定义由谁保存？工厂在创建 Bean 时又去哪里找它？**

#### 如果没有 BeanDefinitionRegistry

假设我们在写一个简单的 IoC 容器。首先需要一份定义：

```java
BeanDefinition definition = new RootBeanDefinition(UserService.class);
```

一种直接的设计是让工厂维护两张表。注册时把定义放进 `definitions`，获取时先找已有的单例。需要创建对象时，再从 `definitions` 读取对应的定义。

```java
public class SimpleBeanFactory {

    private final Map<String, BeanDefinition> definitions = new HashMap<>();
    private final Map<String, Object> singletons = new HashMap<>();

    public void register(String name, BeanDefinition definition) {
        definitions.put(name, definition);
    }

    // getBean() 可先查询 singletons，再根据 definitions 中的定义创建对象。
}
```

把两项能力放在同一个实现类里完全可行。问题在于，**调用方需要的能力不同**。XML 读取器、组件扫描器和配置类处理器需要登记定义。需要从容器取服务的调用方只需要查找和获取 Bean。如果基础接口暴露全部操作，单看依赖的接口就很难判断调用方承担哪种职责。

Spring 因此给定义注册和 Bean 访问各自提供了接口。两个接口可以由同一个对象实现。

#### BeanDefinitionRegistry 解决了什么问题

`BeanDefinitionRegistry` 统一了管理 Bean 定义的入口。以本文使用的 Spring Framework 6.2 为例，接口包含以下操作。源码位于 `org.springframework.beans.factory.support` 包。

```java
public interface BeanDefinitionRegistry extends AliasRegistry {

    void registerBeanDefinition(String beanName, BeanDefinition beanDefinition)
            throws BeanDefinitionStoreException;

    void removeBeanDefinition(String beanName)
            throws NoSuchBeanDefinitionException;

    BeanDefinition getBeanDefinition(String beanName)
            throws NoSuchBeanDefinitionException;

    boolean containsBeanDefinition(String beanName);

    String[] getBeanDefinitionNames();

    int getBeanDefinitionCount();

    default boolean isBeanDefinitionOverridable(String beanName) {
        return true;
    }

    boolean isBeanNameInUse(String beanName);
}
```

调用 `registry.registerBeanDefinition("userService", definition)`，就是以 `userService` 为名登记一份创建配方。此时查询 `containsBeanDefinition("userService")` 已经可以得到 `true`，即使尚未创建服务对象。

XML 读取器、组件扫描器和配置类处理器各自理解不同的配置形式。等它们拿到 `BeanDefinition`，就可以通过同一套注册接口把定义交给容器。

#### 两个接口有什么区别

| 对比项 | `BeanDefinitionRegistry` | `BeanFactory` |
| --- | --- | --- |
| 核心职责 | 注册、查询和移除 Bean 定义 | 获取 Bean 和查询其基本信息 |
| 操作对象 | `BeanDefinition` | Bean 实例及类型、作用域等信息 |
| 代表方法 | `registerBeanDefinition()`、`getBeanDefinition()` | `getBean()`、`getType()` |
| 典型调用方 | XML 读取器、组件扫描器、配置类处理器 | 需要查找 Bean 的应用代码和容器内部组件 |
| 与实例化的关系 | 为后续创建提供元数据 | 由具体工厂按需创建实例，或返回已有实例 |

把这两个职责放到前面的用户注册案例中，就能看到完整的路径：

```text
XML、组件扫描或配置类
        ↓
注册 userService 的 BeanDefinition
        ↓
工厂在启动时预创建，或在需要时按定义创建
        ↓
调用方通过 getBean() 取得服务
```

这条流程描述的是职责。注册和获取都可以由同一个 `DefaultListableBeanFactory` 对象提供。

#### 用同一个工厂观察定义和实例

下面沿用前文的两个业务类。这里直接使用 BeanFactory，因此创建时机可以通过首次调用 `getBean()` 来观察。

```java
import com.example.user.UserRepository;
import com.example.user.UserService;
import org.springframework.beans.factory.BeanFactory;
import org.springframework.beans.factory.config.RuntimeBeanReference;
import org.springframework.beans.factory.support.BeanDefinitionRegistry;
import org.springframework.beans.factory.support.DefaultListableBeanFactory;
import org.springframework.beans.factory.support.RootBeanDefinition;

public class RegistryDemo {

    public static void main(String[] args) {
        DefaultListableBeanFactory container = new DefaultListableBeanFactory();
        BeanDefinitionRegistry registry = container;
        BeanFactory factory = container;

        registry.registerBeanDefinition(
                "userRepository", new RootBeanDefinition(UserRepository.class));

        RootBeanDefinition service = new RootBeanDefinition(UserService.class);
        service.getConstructorArgumentValues()
                .addIndexedArgumentValue(0, new RuntimeBeanReference("userRepository"));
        registry.registerBeanDefinition("userService", service);

        System.out.println(registry.containsBeanDefinition("userService")); // true
        System.out.println(container.containsSingleton("userService"));      // false

        UserService first = factory.getBean("userService", UserService.class);
        first.register("小明");

        System.out.println(container.containsSingleton("userService"));      // true
        System.out.println(first == factory.getBean("userService"));         // true
    }
}
```

注册完成后，`containsBeanDefinition()` 已经返回 `true`，而单例缓存里还没有 `userService`。首次获取时，Spring 按定义解析 `RuntimeBeanReference`，找到同名的仓库 Bean，并把它作为构造器参数传入。再次获取时，工厂复用已经创建的单例。

这个例子里的 `registry` 和 `factory` 引用同一个对象。注册定义的一方可以依赖 `BeanDefinitionRegistry`，获取服务的一方可以依赖 `BeanFactory`，两边各自只需要自己使用的接口。[BeanDefinitionRegistry API](https://docs.spring.io/spring-framework/docs/6.2.x/javadoc-api/org/springframework/beans/factory/support/BeanDefinitionRegistry.html) · [BeanFactory API](https://docs.spring.io/spring-framework/docs/6.2.x/javadoc-api/org/springframework/beans/factory/BeanFactory.html)

### DefaultListableBeanFactory 核心实现

`DefaultListableBeanFactory` 同时实现 `BeanDefinitionRegistry` 和 `ConfigurableListableBeanFactory`。用 `AnnotationConfigApplicationContext` 启动应用时，底层工厂就承担 Bean 定义注册、类型查找、依赖解析和单例预实例化。阅读下面的调用路径时，以 Spring Framework 6.2 为基准。

#### 注册定义时，工厂保存什么？

`registerBeanDefinition(beanName, beanDefinition)` 校验定义，并根据同名定义覆盖策略决定是否接受注册。工厂用 `beanDefinitionMap` 按名称保存定义，再用 `beanDefinitionNames` 维护用于遍历的名称列表。覆盖已有定义时，还会重置相关的合并定义和单例状态。

| 结构 | 保存的内容 | 主要用途 |
| --- | --- | --- |
| `beanDefinitionMap` | Bean 名称与对应的定义 | 按名称读取元数据 |
| `beanDefinitionNames` | 已注册的定义名称 | 遍历定义，例如启动时预实例化 |
| `singletonObjects` | Bean 名称与对应的单例实例 | 复用已经创建的单例，由父类 `DefaultSingletonBeanRegistry` 管理 |

用上一节的例子对照，`userService` 会先出现在定义表里，首次获取之后才进入单例缓存。调试时先确认自己在看的究竟是定义还是实例。[DefaultListableBeanFactory 源码](https://github.com/spring-projects/spring-framework/blob/v6.2.0/spring-beans/src/main/java/org/springframework/beans/factory/support/DefaultListableBeanFactory.java)

#### 获取 Bean 时，调用落在哪个类？

- **按名称获取**。追踪 `AbstractBeanFactory#doGetBean()`。它先尝试取得已有单例。需要创建时，会读取合并后的定义，并根据单例、原型或自定义作用域走相应路径。
- **按类型获取**。从 `DefaultListableBeanFactory#getBean(Class)` 进入，工厂先解析符合类型的候选 Bean。对常见的本地候选，选出目标后会回到按 Bean 名称获取的路径。
- **解析注入点**。追踪 `DefaultListableBeanFactory#resolveDependency()`。构造器参数、字段或方法参数会用 `DependencyDescriptor` 描述。对常见的单值依赖，工厂根据类型筛选候选，并结合限定符、`@Primary` 等信息确定要注入的 Bean。数组和集合等依赖还有各自的解析分支。

当获取路径需要创建对象时，`AbstractAutowireCapableBeanFactory#createBean()` 负责组织创建过程。常规分支进入 `doCreateBean()`，然后依次完成实例化、属性填充和初始化。断点应跟着职责走。查定义和候选从 `DefaultListableBeanFactory` 入手，查创建过程就进入父类。[AbstractBeanFactory 源码](https://github.com/spring-projects/spring-framework/blob/v6.2.0/spring-beans/src/main/java/org/springframework/beans/factory/support/AbstractBeanFactory.java) · [AbstractAutowireCapableBeanFactory 源码](https://github.com/spring-projects/spring-framework/blob/v6.2.0/spring-beans/src/main/java/org/springframework/beans/factory/support/AbstractAutowireCapableBeanFactory.java)

#### 为什么应用启动时就能看到 Bean 被创建？

`AbstractApplicationContext#refresh()` 在后期进入 `finishBeanFactoryInitialization()`，随后调用 `preInstantiateSingletons()`。工厂遍历定义，预先创建符合条件的非抽象、非延迟单例。一个延迟 Bean 如果是某个非延迟单例的依赖，也可能在这时随依赖解析而创建。

接着读下面的启动源码时，可以反过来追踪这条线。在 `preInstantiateSingletons()` 之前，谁提供了这些定义？谁解析配置类？哪些后置处理器有机会修改定义？这些问题分别对应扫描注册和 `BeanFactoryPostProcessor` 两部分。[AbstractApplicationContext 源码](https://github.com/spring-projects/spring-framework/blob/v6.2.0/spring-context/src/main/java/org/springframework/context/support/AbstractApplicationContext.java)

## IoC 容器启动源码

### AnnotationConfigApplicationContext 启动入口

### refresh() 十二个核心步骤

### BeanDefinition 的扫描、解析与注册

### BeanFactoryPostProcessor 执行机制

## Bean 创建与生命周期

### getBean() 源码入口

### doGetBean() 获取与创建逻辑

### createBean() 与 doCreateBean()

### 实例化、属性填充与初始化

### BeanPostProcessor 扩展机制

### Bean 的销毁流程

## IoC 核心机制

### 依赖注入：@Autowired 源码

### 单例池与三级缓存

### 循环依赖的解决过程与限制

### Bean 作用域与延迟加载

### FactoryBean 与普通 Bean

## 自己实现一个 Mini IoC

### 设计 BeanDefinition

### 实现 Bean 注册与容器管理

### 反射创建对象

### 实现依赖注入与生命周期回调

### 扩展单例缓存和后置处理器
