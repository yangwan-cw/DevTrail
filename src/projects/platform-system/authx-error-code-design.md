---
title: AuthX 统一错误码规范
---

# AuthX 统一错误码规范

这份规范用于 AuthX 项目的统一错误码设计。目标是当前单体项目可以直接使用，未来拆分为多个微服务时也不需要推翻重来。

## 1. 错误码总体设计说明

AuthX 采用**分段式结构化错误码**：

```text
SSCCNNN
```

含义：

```text
SS   = 服务编号
CC   = 错误类别
NNN  = 具体错误编号
```

例如：

```text
0103001
```

表示：

```text
01   auth-service
03   认证错误
001  账号或密码错误
```

设计目标：

- 全局唯一
- 可读
- 可定位到具体服务
- 可区分错误类别
- 可继续扩展
- 前后端可以统一处理
- 不直接暴露敏感内部异常
- 支持日志和链路排查

## 2. 错误码格式定义

错误码固定为 7 位字符串：

```text
SSCCNNN
```

字段说明：

| 字段 | 长度 | 示例 | 说明 |
| --- | --- | --- | --- |
| `SS` | 2 位 | `01` | 服务编号 |
| `CC` | 2 位 | `03` | 错误类别 |
| `NNN` | 3 位 | `001` | 具体错误编号 |

成功统一使用：

```text
0
```

失败统一使用 7 位业务错误码，例如：

```text
0103001
```

### 推荐方案：错误码使用字符串

推荐使用方案 A：

```json
{
  "code": "0103001"
}
```

不推荐方案 B：

```json
{
  "code": 103001
}
```

原因：

| 对比项 | 字符串方案 | 整数方案 |
| --- | --- | --- |
| 保留前导 0 | 可以 | 不可以 |
| 固定 7 位展示 | 天然支持 | 需要额外格式化 |
| 前端展示 | 直接展示 | 需要补 0 |
| 服务编号识别 | `01` 很清晰 | `103001` 需要反推 |
| 日志检索 | 精确稳定 | 容易出现两种写法 |
| 未来扩展 | 更灵活 | 容易受数值格式限制 |

因此 AuthX 统一规定：

- 后端代码使用 `String code`
- API 返回使用字符串 `code`
- 成功 code 使用字符串 `"0"`
- 不允许在 JSON 中返回数字型业务错误码

成功返回：

```json
{
  "code": "0",
  "message": "success",
  "data": {},
  "traceId": "01K5QJ8E7F3M2X"
}
```

失败返回：

```json
{
  "code": "0103001",
  "message": "账号或密码错误",
  "data": null,
  "traceId": "01K5QJ8E7F3M2X"
}
```

## 3. 服务编号表

| 服务编号 | 服务名 | 说明 |
| --- | --- | --- |
| `01` | `auth-service` | 认证服务 |
| `02` | `user-service` | 用户服务 |
| `03` | `tenant-service` | 租户服务 |
| `04` | `permission-service` | 权限服务 |
| `05` | `audit-service` | 审计服务 |
| `06` | `sso-service` | 预留：单点登录服务 |
| `07` | `notification-service` | 预留：通知服务 |
| `08` | `gateway-service` | 预留：网关服务 |

服务编号需要统一管理，不允许重复。当前单体项目也按服务边界分配编号，未来拆分微服务时可以直接复用。

## 4. 错误类别表

| 错误类别 | 名称 | 说明 |
| --- | --- | --- |
| `01` | 通用错误 | 参数错误、校验失败等通用问题 |
| `02` | 用户错误 | 用户不存在、用户状态异常等 |
| `03` | 认证错误 | 登录、Token、登录态相关问题 |
| `04` | 权限错误 | 无权限、角色、授权相关问题 |
| `05` | 系统错误 | 系统内部异常、基础设施异常 |
| `06` | 数据错误 | 数据不存在、数据冲突、数据状态错误 |
| `07` | 外部服务错误 | 第三方服务、外部接口调用失败 |

## 5. 第一版完整错误码清单

### 通用错误

| 错误码 | 服务 | 类别 | 含义 |
| --- | --- | --- | --- |
| `0101001` | auth-service | 通用错误 | 请求参数错误 |
| `0101002` | auth-service | 通用错误 | 参数校验失败 |

### auth-service

| 错误码 | 类别 | 含义 | 对外提示 |
| --- | --- | --- | --- |
| `0103001` | 认证错误 | 账号或密码错误 | 账号或密码错误 |
| `0103002` | 认证错误 | 用户未登录 | 用户未登录 |
| `0103003` | 认证错误 | Token 无效 | Token 无效 |
| `0103004` | 认证错误 | Token 已过期 | Token 已过期 |
| `0103005` | 认证错误 | 登录状态失效 | 登录状态失效，请重新登录 |
| `0103006` | 认证错误 | 原密码错误 | 原密码错误 |
| `0105001` | 系统错误 | 系统内部错误 | 系统繁忙，请稍后重试 |

### user-service

| 错误码 | 类别 | 含义 | 对外提示 |
| --- | --- | --- | --- |
| `0202001` | 用户错误 | 用户不存在 | 用户不存在 |
| `0202002` | 用户错误 | 用户已存在 | 用户已存在 |
| `0202003` | 用户错误 | 用户已禁用 | 用户已禁用 |
| `0202004` | 用户错误 | 用户已锁定 | 用户已锁定 |
| `0202005` | 用户错误 | 用户状态异常 | 用户状态异常 |

### permission-service

| 错误码 | 类别 | 含义 | 对外提示 |
| --- | --- | --- | --- |
| `0404001` | 权限错误 | 无访问权限 | 无访问权限 |
| `0404002` | 权限错误 | 权限不足 | 权限不足 |
| `0404003` | 权限错误 | 角色不存在 | 角色不存在 |

### audit-service

| 错误码 | 类别 | 含义 | 对外提示 |
| --- | --- | --- | --- |
| `0505001` | 系统错误 | 审计日志写入失败 | 系统繁忙，请稍后重试 |

## 6. HTTP Status 映射关系

业务错误码与 HTTP Status 分开，不要所有请求都返回 HTTP 200。

| 场景 | HTTP Status | 示例错误码 |
| --- | --- | --- |
| 成功 | `200` | `0` |
| 参数错误 | `400` | `0101001` |
| 参数校验失败 | `400` | `0101002` |
| 未登录 | `401` | `0103002` |
| Token 无效 | `401` | `0103003` |
| Token 已过期 | `401` | `0103004` |
| 登录状态失效 | `401` | `0103005` |
| 没有权限 | `403` | `0404001` |
| 权限不足 | `403` | `0404002` |
| 资源不存在 | `404` | `0202001` |
| 数据冲突 | `409` | `0202002` |
| 系统异常 | `500` | `0105001` |
| 外部服务异常 | `502` 或 `503` | `xx07xxx` |

## 7. Java 类结构

推荐目录结构：

```text
com.authx.common
├── error
│   ├── ErrorCode.java
│   ├── CommonErrorCode.java
│   ├── AuthErrorCode.java
│   ├── UserErrorCode.java
│   ├── PermissionErrorCode.java
│   ├── SystemErrorCode.java
│   └── ErrorCodeHttpStatusMapper.java
├── exception
│   └── BusinessException.java
├── response
│   └── ApiResult.java
└── web
    └── GlobalExceptionHandler.java
```

当前单体项目可以先放在 `common` 模块或基础包下。未来拆分微服务时，可以抽成 `authx-common-web` 或 `authx-common-core` 依赖包。

## 8. ErrorCode 接口

```java
package com.authx.common.error;

/**
 * 统一错误码接口。
 *
 * 错误码统一使用 String，避免 JSON number 导致前导 0 丢失。
 */
public interface ErrorCode {

    /**
     * 业务错误码。
     *
     * 成功固定为 "0"，失败固定为 7 位字符串，例如 "0103001"。
     */
    String getCode();

    /**
     * 对外展示的错误信息。
     *
     * 这里的 message 必须是安全的，不允许包含 SQL、堆栈、内部服务地址等敏感信息。
     */
    String getMessage();
}
```

## 9. 各模块枚举示例

### CommonErrorCode

```java
package com.authx.common.error;

/**
 * 通用错误码。
 */
public enum CommonErrorCode implements ErrorCode {

    SUCCESS("0", "success"),

    REQUEST_PARAM_ERROR("0101001", "请求参数错误"),
    PARAM_VALIDATION_FAILED("0101002", "参数校验失败");

    private final String code;
    private final String message;

    CommonErrorCode(String code, String message) {
        this.code = code;
        this.message = message;
    }

    @Override
    public String getCode() {
        return code;
    }

    @Override
    public String getMessage() {
        return message;
    }
}
```

### AuthErrorCode

```java
package com.authx.common.error;

/**
 * auth-service 错误码。
 */
public enum AuthErrorCode implements ErrorCode {

    CREDENTIAL_INVALID("0103001", "账号或密码错误"),
    NOT_LOGIN("0103002", "用户未登录"),
    TOKEN_INVALID("0103003", "Token 无效"),
    TOKEN_EXPIRED("0103004", "Token 已过期"),
    LOGIN_STATE_EXPIRED("0103005", "登录状态失效，请重新登录"),
    ORIGINAL_PASSWORD_INVALID("0103006", "原密码错误"),

    INTERNAL_ERROR("0105001", "系统繁忙，请稍后重试");

    private final String code;
    private final String message;

    AuthErrorCode(String code, String message) {
        this.code = code;
        this.message = message;
    }

    @Override
    public String getCode() {
        return code;
    }

    @Override
    public String getMessage() {
        return message;
    }
}
```

### UserErrorCode

```java
package com.authx.common.error;

/**
 * user-service 错误码。
 */
public enum UserErrorCode implements ErrorCode {

    USER_NOT_FOUND("0202001", "用户不存在"),
    USER_ALREADY_EXISTS("0202002", "用户已存在"),
    USER_DISABLED("0202003", "用户已禁用"),
    USER_LOCKED("0202004", "用户已锁定"),
    USER_STATUS_ABNORMAL("0202005", "用户状态异常");

    private final String code;
    private final String message;

    UserErrorCode(String code, String message) {
        this.code = code;
        this.message = message;
    }

    @Override
    public String getCode() {
        return code;
    }

    @Override
    public String getMessage() {
        return message;
    }
}
```

### PermissionErrorCode

```java
package com.authx.common.error;

/**
 * permission-service 错误码。
 */
public enum PermissionErrorCode implements ErrorCode {

    ACCESS_DENIED("0404001", "无访问权限"),
    PERMISSION_DENIED("0404002", "权限不足"),
    ROLE_NOT_FOUND("0404003", "角色不存在");

    private final String code;
    private final String message;

    PermissionErrorCode(String code, String message) {
        this.code = code;
        this.message = message;
    }

    @Override
    public String getCode() {
        return code;
    }

    @Override
    public String getMessage() {
        return message;
    }
}
```

### SystemErrorCode

```java
package com.authx.common.error;

/**
 * 系统类错误码。
 */
public enum SystemErrorCode implements ErrorCode {

    INTERNAL_ERROR("0105001", "系统繁忙，请稍后重试"),
    AUDIT_LOG_WRITE_FAILED("0505001", "系统繁忙，请稍后重试");

    private final String code;
    private final String message;

    SystemErrorCode(String code, String message) {
        this.code = code;
        this.message = message;
    }

    @Override
    public String getCode() {
        return code;
    }

    @Override
    public String getMessage() {
        return message;
    }
}
```

## 10. BusinessException

```java
package com.authx.common.exception;

import com.authx.common.error.ErrorCode;

/**
 * 统一业务异常。
 *
 * Controller 不需要大量 try-catch，业务层直接抛出该异常，
 * 由 GlobalExceptionHandler 统一转换为 ApiResult。
 */
public class BusinessException extends RuntimeException {

    private final ErrorCode errorCode;

    public BusinessException(ErrorCode errorCode) {
        super(errorCode.getMessage());
        this.errorCode = errorCode;
    }

    public BusinessException(ErrorCode errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }

    public BusinessException(ErrorCode errorCode, String message, Throwable cause) {
        super(message, cause);
        this.errorCode = errorCode;
    }

    public ErrorCode getErrorCode() {
        return errorCode;
    }

    public String getCode() {
        return errorCode.getCode();
    }
}
```

使用示例：

```java
throw new BusinessException(AuthErrorCode.CREDENTIAL_INVALID);
```

自定义对外消息：

```java
throw new BusinessException(
    AuthErrorCode.CREDENTIAL_INVALID,
    "当前账号登录失败"
);
```

## 11. ApiResult

```java
package com.authx.common.response;

import com.authx.common.error.CommonErrorCode;
import com.authx.common.error.ErrorCode;

/**
 * 统一 API 返回结构。
 */
public class ApiResult<T> {

    private String code;
    private String message;
    private T data;
    private String traceId;

    private ApiResult() {
    }

    public static <T> ApiResult<T> success(T data) {
        ApiResult<T> result = new ApiResult<>();
        result.code = CommonErrorCode.SUCCESS.getCode();
        result.message = CommonErrorCode.SUCCESS.getMessage();
        result.data = data;
        return result;
    }

    public static <T> ApiResult<T> fail(ErrorCode errorCode) {
        ApiResult<T> result = new ApiResult<>();
        result.code = errorCode.getCode();
        result.message = errorCode.getMessage();
        result.data = null;
        return result;
    }

    public static <T> ApiResult<T> fail(ErrorCode errorCode, String message) {
        ApiResult<T> result = new ApiResult<>();
        result.code = errorCode.getCode();
        result.message = message;
        result.data = null;
        return result;
    }

    public ApiResult<T> traceId(String traceId) {
        this.traceId = traceId;
        return this;
    }

    public String getCode() {
        return code;
    }

    public String getMessage() {
        return message;
    }

    public T getData() {
        return data;
    }

    public String getTraceId() {
        return traceId;
    }
}
```

## 12. GlobalExceptionHandler

### HTTP Status 映射工具

```java
package com.authx.common.error;

import org.springframework.http.HttpStatus;

/**
 * 错误码到 HTTP Status 的映射。
 *
 * 业务错误码和 HTTP Status 分开维护。
 */
public final class ErrorCodeHttpStatusMapper {

    private ErrorCodeHttpStatusMapper() {
    }

    public static HttpStatus toHttpStatus(String code) {
        if (code == null || code.length() < 4) {
            return HttpStatus.INTERNAL_SERVER_ERROR;
        }

        String category = code.substring(2, 4);

        return switch (category) {
            case "01" -> HttpStatus.BAD_REQUEST;
            case "02" -> HttpStatus.BAD_REQUEST;
            case "03" -> HttpStatus.UNAUTHORIZED;
            case "04" -> HttpStatus.FORBIDDEN;
            case "05" -> HttpStatus.INTERNAL_SERVER_ERROR;
            case "06" -> HttpStatus.CONFLICT;
            case "07" -> HttpStatus.BAD_GATEWAY;
            default -> HttpStatus.INTERNAL_SERVER_ERROR;
        };
    }
}
```

### TraceId 工具

```java
package com.authx.common.web;

import org.slf4j.MDC;

import java.util.UUID;

/**
 * TraceId 工具。
 *
 * 如果接入链路追踪系统，可以替换为 SkyWalking、OpenTelemetry、Sleuth 等 traceId。
 */
public final class TraceIdUtils {

    private static final String TRACE_ID = "traceId";

    private TraceIdUtils() {
    }

    public static String getTraceId() {
        String traceId = MDC.get(TRACE_ID);
        if (traceId == null || traceId.isBlank()) {
            traceId = UUID.randomUUID().toString().replace("-", "");
            MDC.put(TRACE_ID, traceId);
        }
        return traceId;
    }
}
```

### 全局异常处理器

```java
package com.authx.common.web;

import cn.dev33.satoken.exception.NotLoginException;
import cn.dev33.satoken.exception.NotPermissionException;
import cn.dev33.satoken.exception.SaTokenException;
import com.authx.common.error.AuthErrorCode;
import com.authx.common.error.CommonErrorCode;
import com.authx.common.error.ErrorCodeHttpStatusMapper;
import com.authx.common.error.PermissionErrorCode;
import com.authx.common.error.SystemErrorCode;
import com.authx.common.exception.BusinessException;
import com.authx.common.response.ApiResult;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.BindException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * 全局异常处理器。
 *
 * 统一把异常转换成 ApiResult，避免 Controller 中散落大量 try-catch。
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ApiResult<Void>> handleBusinessException(BusinessException ex) {
        String traceId = TraceIdUtils.getTraceId();

        log.warn("Business exception, code={}, message={}, traceId={}",
            ex.getCode(), ex.getMessage(), traceId);

        HttpStatus status = ErrorCodeHttpStatusMapper.toHttpStatus(ex.getCode());
        ApiResult<Void> body = ApiResult
            .<Void>fail(ex.getErrorCode(), ex.getMessage())
            .traceId(traceId);

        return ResponseEntity.status(status).body(body);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResult<Void>> handleMethodArgumentNotValid(MethodArgumentNotValidException ex) {
        String traceId = TraceIdUtils.getTraceId();

        String message = ex.getBindingResult()
            .getFieldErrors()
            .stream()
            .findFirst()
            .map(error -> error.getField() + " " + error.getDefaultMessage())
            .orElse(CommonErrorCode.PARAM_VALIDATION_FAILED.getMessage());

        log.warn("Method argument validation failed, message={}, traceId={}", message, traceId);

        ApiResult<Void> body = ApiResult
            .<Void>fail(CommonErrorCode.PARAM_VALIDATION_FAILED, message)
            .traceId(traceId);

        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(body);
    }

    @ExceptionHandler(BindException.class)
    public ResponseEntity<ApiResult<Void>> handleBindException(BindException ex) {
        String traceId = TraceIdUtils.getTraceId();

        String message = ex.getBindingResult()
            .getFieldErrors()
            .stream()
            .findFirst()
            .map(error -> error.getField() + " " + error.getDefaultMessage())
            .orElse(CommonErrorCode.PARAM_VALIDATION_FAILED.getMessage());

        log.warn("Bind validation failed, message={}, traceId={}", message, traceId);

        ApiResult<Void> body = ApiResult
            .<Void>fail(CommonErrorCode.PARAM_VALIDATION_FAILED, message)
            .traceId(traceId);

        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(body);
    }

    @ExceptionHandler(NotLoginException.class)
    public ResponseEntity<ApiResult<Void>> handleNotLoginException(NotLoginException ex) {
        String traceId = TraceIdUtils.getTraceId();

        log.warn("Sa-Token not login, type={}, traceId={}", ex.getType(), traceId);

        ApiResult<Void> body = ApiResult
            .<Void>fail(AuthErrorCode.NOT_LOGIN)
            .traceId(traceId);

        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(body);
    }

    @ExceptionHandler(NotPermissionException.class)
    public ResponseEntity<ApiResult<Void>> handleNotPermissionException(NotPermissionException ex) {
        String traceId = TraceIdUtils.getTraceId();

        log.warn("Sa-Token permission denied, permission={}, traceId={}",
            ex.getPermission(), traceId);

        ApiResult<Void> body = ApiResult
            .<Void>fail(PermissionErrorCode.PERMISSION_DENIED)
            .traceId(traceId);

        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(body);
    }

    @ExceptionHandler(SaTokenException.class)
    public ResponseEntity<ApiResult<Void>> handleSaTokenException(SaTokenException ex) {
        String traceId = TraceIdUtils.getTraceId();

        log.warn("Sa-Token exception, traceId={}", traceId, ex);

        ApiResult<Void> body = ApiResult
            .<Void>fail(AuthErrorCode.TOKEN_INVALID)
            .traceId(traceId);

        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(body);
    }

    @ExceptionHandler(DataAccessException.class)
    public ResponseEntity<ApiResult<Void>> handleDataAccessException(DataAccessException ex) {
        String traceId = TraceIdUtils.getTraceId();

        log.error("Database exception, traceId={}", traceId, ex);

        ApiResult<Void> body = ApiResult
            .<Void>fail(SystemErrorCode.INTERNAL_ERROR)
            .traceId(traceId);

        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(body);
    }

    @ExceptionHandler(RedisConnectionFailureException.class)
    public ResponseEntity<ApiResult<Void>> handleRedisException(RedisConnectionFailureException ex) {
        String traceId = TraceIdUtils.getTraceId();

        log.error("Redis exception, traceId={}", traceId, ex);

        ApiResult<Void> body = ApiResult
            .<Void>fail(SystemErrorCode.INTERNAL_ERROR)
            .traceId(traceId);

        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(body);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResult<Void>> handleUnknownException(Exception ex) {
        String traceId = TraceIdUtils.getTraceId();

        log.error("Unknown exception, traceId={}", traceId, ex);

        ApiResult<Void> body = ApiResult
            .<Void>fail(SystemErrorCode.INTERNAL_ERROR)
            .traceId(traceId);

        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(body);
    }
}
```

## 13. 安全要求

错误信息必须区分“对外提示”和“内部日志”。

登录失败时，不要告诉前端：

```text
用户不存在
密码错误
```

统一返回：

```text
账号或密码错误
```

但是后端日志可以记录真实原因：

```text
login failed: user not found, username=xxx, traceId=...
login failed: password invalid, userId=xxx, traceId=...
```

数据库异常也不要直接返回：

```text
Duplicate entry xxx for key xxx
```

应该返回：

```text
系统繁忙，请稍后重试
```

详细异常只记录到日志中，并通过 `traceId` 串联排查。

## 14. 落地建议

当前单体阶段：

- 所有错误码枚举先放在 `common.error` 包下。
- 业务代码只抛 `BusinessException`。
- Controller 不写大量 try-catch。
- 前端只根据 `code` 做统一处理。
- 日志中必须带 `traceId`。

未来微服务阶段：

- 每个服务维护自己的错误码枚举。
- 服务编号统一登记，不允许重复。
- 公共接口 `ErrorCode`、`ApiResult`、`BusinessException` 可以抽到公共依赖包。
- 网关只透传业务错误码，不重新发明一套错误码。
- 链路追踪系统统一接管 `traceId`。

这套设计对当前 AuthX 单体足够简单，对未来微服务拆分也保留了服务编号和错误类别边界。
