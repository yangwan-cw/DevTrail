---
title: Spring Boot 跨域处理与源码
---

# Spring Boot 跨域处理与源码

本文以 **Spring Boot 3.4、Spring Framework 6.2、Spring Security 6.4** 的 Servlet / Spring MVC 应用为例。Spring Boot 负责装配 MVC，Spring Framework 提供 CORS 策略和处理器。接入 Spring Security 时，还需要确认过滤器链什么时候执行 CORS 校验。

## 跨域问题是怎么出现的

假设前端跑在 `http://localhost:5173`，接口跑在 `http://localhost:8080/api/profile`。浏览器用**协议、主机、端口**判断来源。两个地址端口不同，因此是跨源请求。`localhost` 与 `127.0.0.1` 的主机名也不同。

同一个接口用 curl 或 Postman 能访问，浏览器却提示 CORS，是因为浏览器会根据响应头决定是否把结果交给页面脚本。对于无需预检的请求，后端有可能已经执行了业务逻辑，只是浏览器拦住了脚本读取响应。接口权限仍由登录、鉴权和必要的 CSRF 防护处理。参见 [Spring MVC 跨域文档](https://docs.spring.io/spring-framework/reference/6.2/web/webmvc-cors.html)。

### 浏览器什么时候会先发 OPTIONS

普通跨源 GET 在满足浏览器的 CORS 安全列表条件时可以直接发送。给同一个 GET 加上 `X-Request-ID` 或 `Authorization`，或者用 `Content-Type: application/json` 发送 POST，通常会先出现 **预检请求**。浏览器先询问服务器是否允许这个来源、方法和请求头，再决定要不要发送实际请求。

| 阶段 | 浏览器发什么 | 服务端要确认什么 |
| --- | --- | --- |
| 预检 | `OPTIONS /api/profile`，带 `Origin`、`Access-Control-Request-Method: GET`、`Access-Control-Request-Headers: x-request-id` | 来源、实际方法和请求头是否在允许范围内 |
| 实际请求 | `GET /api/profile`，带 `Origin` 和实际的 `X-Request-ID` | 正常执行接口逻辑，响应需要包含对应的 `Access-Control-Allow-Origin` |

预检只是声明将来要发送哪些头。浏览器的跨源预检不会带会话 Cookie，也不会把实际请求的 `Authorization` 放进去。因此，如果 Spring Security 先按登录状态处理 OPTIONS，预检可能在进入 Controller 前就返回了 401 或 403。参见 [Spring Security CORS 集成](https://docs.spring.io/spring-security/reference/6.4/servlet/integrations/cors.html)。

## 怎么配置

### 方案一：用 WebMvcConfigurer 管理整组接口

下面的类放在 Spring Boot 能扫描到的包内。示例只允许来自开发前端的请求访问 `/api/**`，实际业务需要哪些方法和请求头，就列哪些。

```java
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class ApiCorsConfiguration implements WebMvcConfigurer {
    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins("http://localhost:5173")
                .allowedMethods("GET", "POST")
                .allowedHeaders("Content-Type", "Authorization", "X-Request-ID")
                .maxAge(600);
    }
}
```

- `allowedOrigins` 写的是浏览器地址栏中的**前端来源**，没有路径和尾部斜杠。部署时替换成实际前端域名。
- `allowedMethods` 写的是将要执行的业务方法。例如预检里声明的是 GET，就要允许 GET。单纯把 OPTIONS 加进列表无法替代对实际方法的授权。
- `allowedHeaders` 管请求可以带哪些头。如果前端还要读取响应中的自定义头，例如 `X-Request-ID`，需要另外配置 `.exposedHeaders("X-Request-ID")`。
- `maxAge(600)` 给浏览器 600 秒的预检缓存时长提示，浏览器可以按自身规则限制缓存时长。

### 方案二：只在少数 Controller 方法使用 @CrossOrigin

一个接口需要单独允许指定来源时，可以把配置放在该方法旁边。

```java
@CrossOrigin(origins = "https://partner.example.com")
@GetMapping("/api/public/status")
public Map<String, String> status() {
    return Map.of("status", "ok");
}
```

Spring MVC 会合并匹配到的全局配置和局部配置。来源、方法等列表通常按合并规则形成允许集合。局部的 `allowCredentials`、`maxAge` 等单值配置可以覆盖全局值。在同一路径同时使用两种配置时，要以合并结果判断允许范围。参见 [Spring MVC 配置说明](https://docs.spring.io/spring-framework/reference/6.2/web/webmvc-cors.html)。

### 方案三：项目已有 Spring Security 时启用 CORS

如果项目采用方案一，可以在现有的 `SecurityFilterChain` 配置中加这一行，原有鉴权规则继续保留：

```java
http.cors(org.springframework.security.config.Customizer.withDefaults());
```

在本例使用的版本中，没有显式指定 CORS 配置来源、也没有提供对应的过滤器或配置源 Bean 时，Spring Security 可以通过 MVC 的 `HandlerMappingIntrospector` 使用 MVC 的配置。若应用有多条安全链，或者不同链应采用不同策略，可在对应的 `http.cors(cors -> cors.configurationSource(apiCorsSource))` 中明确传入该链的配置来源。只放行 OPTIONS 无法自动补出正确的 CORS 响应头。参见 [Spring Security CORS 集成](https://docs.spring.io/spring-security/reference/6.4/servlet/integrations/cors.html)。

### 接口需要跨源 Cookie 时

只有使用会话 Cookie 等浏览器凭据的受信任前端，才需要在服务端显式设置 `.allowCredentials(true)`，前端请求也要采用 `credentials: "include"`。同时用 `.allowedOrigins("https://实际前端域名")` 指定允许来源。凭据模式下响应不能使用 `Access-Control-Allow-Origin: *`。Cookie 本身还需要满足浏览器对域名、`SameSite`、`Secure` 和第三方 Cookie 的规则。

## 源码一：配置是怎样进入 MVC 的

`WebMvcConfigurer` 是一个由容器发现的扩展点。容器先创建配置 Bean，MVC 在初始化请求映射时再调用它的方法。可以按下面的顺序跟断点：

1. **`WebMvcAutoConfiguration.EnableWebMvcConfiguration`**。Spring Boot 的 Servlet MVC 自动配置继承 `DelegatingWebMvcConfiguration`。
2. **`DelegatingWebMvcConfiguration.addCorsMappings`**。这里通过 `WebMvcConfigurerComposite` 把同一个 `CorsRegistry` 交给注册的 `WebMvcConfigurer`。业务代码中的 `addMapping("/api/**")` 在这一步执行。
3. **`WebMvcConfigurationSupport.getCorsConfigurations`**。从 `CorsRegistry` 得到「路径模式 → `CorsConfiguration`」映射，并交给 `HandlerMapping`。此时只是准备规则，还没有处理某次浏览器请求。

这条链也能解释为什么创建一个 `WebMvcConfigurer` 对象后既不声明为 Bean，也不导入配置类，MVC 就不会调用它。对应源码见 [Boot 自动配置](https://github.com/spring-projects/spring-boot/blob/v3.4.0/spring-boot-project/spring-boot-autoconfigure/src/main/java/org/springframework/boot/autoconfigure/web/servlet/WebMvcAutoConfiguration.java)、[MVC 委托配置](https://github.com/spring-projects/spring-framework/blob/v6.2.0/spring-webmvc/src/main/java/org/springframework/web/servlet/config/annotation/DelegatingWebMvcConfiguration.java)和 [MVC 配置基类](https://github.com/spring-projects/spring-framework/blob/v6.2.0/spring-webmvc/src/main/java/org/springframework/web/servlet/config/annotation/WebMvcConfigurationSupport.java)。

## 源码二：请求到达后，谁校验、谁写响应头

在由 MVC 处理的路径上，`DispatcherServlet` 会查询 `HandlerMapping`。入口可放在 **`AbstractHandlerMapping#getHandler`**：

1. 先找能处理请求的业务处理器。预检按路径和请求声明的实际方法参与匹配。例如 `OPTIONS /api/profile` 声明未来要发 GET，MVC 会查找对应的 GET 处理器。
2. 读取处理器上的局部 CORS 配置，例如 `@CrossOrigin`。再查找命中该路径的全局配置，并通过 `CorsConfiguration.combine` 合并。
3. **预检**替换成专用的 `PreFlightHttpRequestHandler`，并将其放到拦截器链前面，不执行业务 Controller。**实际请求**则将 `CorsInterceptor` 放在拦截器链开头。两种路径最终都使用 CORS 处理器。

默认的处理器是 **`DefaultCorsProcessor#processRequest`**。这里可以查看 `handleInternal` 如何校验 `Origin`、方法和预检请求头，再生成 `Access-Control-Allow-*`。规则拒绝时，默认处理器返回 403，并写入 `Invalid CORS request`。如果预检没有匹配到可用的策略，默认处理器也会拒绝该预检。一个实际跨源请求在没有策略时仍可能继续，只是缺少允许浏览器读取响应的头。处理器还会加入相关 `Vary` 字段，帮助缓存区分不同来源和预检条件。对应源码见 [AbstractHandlerMapping](https://github.com/spring-projects/spring-framework/blob/v6.2.0/spring-webmvc/src/main/java/org/springframework/web/servlet/handler/AbstractHandlerMapping.java)和 [DefaultCorsProcessor](https://github.com/spring-projects/spring-framework/blob/v6.2.0/spring-web/src/main/java/org/springframework/web/cors/DefaultCorsProcessor.java)。

### 有 Spring Security 时，为什么断点可能先进入过滤器

配置 `http.cors(...)` 后，**`CorsConfigurer#configure`** 会把 Spring 的 `CorsFilter` 加入安全过滤器链。过滤器可从显式提供的 `CorsConfigurationSource` 取策略。复用 MVC 时，`HandlerMappingIntrospector` 会帮助定位当前请求对应的 MVC 策略。

在 **`CorsFilter#doFilterInternal`** 中，过滤器先读取配置，再调用 `CorsProcessor`。处理器拒绝请求时直接结束，预检通过时也直接返回。实际请求通过校验后才继续进入后续过滤器和 MVC。因此，成功的预检没有命中 Controller 断点是正常结果。对应源码见 [CorsConfigurer](https://github.com/spring-projects/spring-security/blob/6.4.0/config/src/main/java/org/springframework/security/config/annotation/web/configurers/CorsConfigurer.java)和 [CorsFilter](https://github.com/spring-projects/spring-framework/blob/v6.2.0/spring-web/src/main/java/org/springframework/web/filter/CorsFilter.java)。

## 怎么验证和排查

在本地应用中准备一个 `GET /api/profile` 接口后，可以用 curl 模拟浏览器预检。curl 会把服务器返回的状态和响应头直接显示出来。

```bash
curl -i -X OPTIONS 'http://localhost:8080/api/profile' \
  -H 'Origin: http://localhost:5173' \
  -H 'Access-Control-Request-Method: GET' \
  -H 'Access-Control-Request-Headers: X-Request-ID'

curl -i 'http://localhost:8080/api/profile' \
  -H 'Origin: http://localhost:5173' \
  -H 'X-Request-ID: devtrail-cors-check'
```

按上面的 MVC 配置，预检应成功并返回 `Access-Control-Allow-Origin: http://localhost:5173`，允许的方法和头应覆盖 GET 与 `X-Request-ID`。实际请求的业务状态由接口和鉴权决定。如果接口要求登录，第二条命令还需按项目的正常方式携带凭据。

| 观察到什么 | 先检查哪里 |
| --- | --- |
| OPTIONS 返回 401 或跳到登录页 | 该 URL 命中的安全链是否启用了 CORS，或网关是否先做了鉴权 |
| OPTIONS 返回 403，正文为 `Invalid CORS request` | `Origin`、路径模式、实际方法和请求头与配置是否匹配 |
| OPTIONS 通过，实际响应没有允许来源头 | 检查实际请求的错误响应、重定向和反向代理。浏览器会独立检查实际响应 |
| 直连应用正常，走网关时失败 | 对比两边响应，检查网关是否拦截 OPTIONS，或是否重复添加允许来源头 |
| 切换了前端地址，仍得到旧结果 | 确认浏览器发出的真实 `Origin`，并考虑预检缓存 |

如果生产环境由 Nginx 在前端同一个域名下代理 `/api/`，前端可直接使用相对路径。浏览器此时只看到同一个来源，Nginx 与后端之间的转发仍按现有网关规则运行。
