---
title: AuthX 统一异常处理机制
---

# AuthX 统一异常处理机制

这份设计用于 AuthX 项目，技术栈为 **Spring Boot + Sa-Token**。目标是让 Controller 保持干净，业务问题由 Service 直接抛出业务异常，所有异常最终由全局异常处理器统一转换成 `ApiResult`。

:::info

本文延续 [AuthX 统一错误码规范](./authx-error-code-design.md) 的结论：业务错误码使用 `String`，例如 `"0103001"`，避免 JSON number 导致前导 `0` 丢失。

:::

## 1. 整体异常处理流程

整体流程如下：

```text
HTTP 请求进入
  ↓
TraceIdFilter 生成 traceId 并写入 MDC
  ↓
Controller 接收请求
  ↓
参数校验 / 调用 Service
  ↓
Service 遇到业务问题抛 BusinessException
  ↓
框架、Sa-Token、数据库、Redis 等异常向外抛出
  ↓
GlobalExceptionHandler 统一捕获
  ↓
记录日志，内部日志保留完整异常
  ↓
转换成 ApiResult
  ↓
按异常类型返回合适 HTTP Status
  ↓
响应中携带 traceId
  ↓
请求结束，清理 MDC
```

Controller 不写大量 `try-catch`。Controller 只负责参数接收和调用业务服务，异常全部交给 `GlobalExceptionHandler`。

## 2. 推荐目录结构

推荐保持简单，不做过度抽象：

```text
com.xxx.authx
├── common
│   ├── api
│   │   └── ApiResult.java
│   ├── error
│   │   ├── ErrorCode.java
│   │   ├── CommonErrorCode.java
│   │   └── SystemErrorCode.java
│   ├── exception
│   │   ├── BusinessException.java
│   │   └── GlobalExceptionHandler.java
│   └── trace
│       ├── TraceIdFilter.java
│       └── TraceIdUtils.java
├── auth
│   ├── controller
│   │   └── AuthController.java
│   ├── service
│   │   └── AuthService.java
│   └── error
│       └── AuthErrorCode.java
├── user
│   └── error
│       └── UserErrorCode.java
└── permission
    └── error
        └── PermissionErrorCode.java
```

当前单体项目可以直接这样放。未来拆分微服务时，`common` 包可以抽成公共依赖。

## 3. ApiResult

```java
package com.xxx.authx.common.api;

import com.xxx.authx.common.error.CommonErrorCode;
import com.xxx.authx.common.error.ErrorCode;
import com.xxx.authx.common.trace.TraceIdUtils;

/**
 * 统一 API 返回结构。
 *
 * code 使用 String，避免 0103001 被 JSON number 转成 103001。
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
        result.traceId = TraceIdUtils.getTraceId();
        return result;
    }

    public static <T> ApiResult<T> fail(ErrorCode errorCode) {
        ApiResult<T> result = new ApiResult<>();
        result.code = errorCode.getCode();
        result.message = errorCode.getMessage();
        result.data = null;
        result.traceId = TraceIdUtils.getTraceId();
        return result;
    }

    public static <T> ApiResult<T> fail(String code, String message) {
        ApiResult<T> result = new ApiResult<>();
        result.code = code;
        result.message = message;
        result.data = null;
        result.traceId = TraceIdUtils.getTraceId();
        return result;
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

## 4. ErrorCode

```java
package com.xxx.authx.common.error;

/**
 * 统一错误码接口。
 */
public interface ErrorCode {

    /**
     * 业务错误码。
     *
     * 成功为 "0"，失败为 7 位字符串，例如 "0103001"。
     */
    String getCode();

    /**
     * 对外展示的安全错误信息。
     */
    String getMessage();
}
```

## 5. 各模块 ErrorCode 示例

### CommonErrorCode

```java
package com.xxx.authx.common.error;

/**
 * 通用错误码。
 */
public enum CommonErrorCode implements ErrorCode {

    SUCCESS("0", "success"),

    REQUEST_PARAM_ERROR("0101001", "请求参数错误"),
    PARAM_VALIDATION_FAILED("0101002", "参数校验失败"),
    REQUEST_BODY_INVALID("0101003", "请求参数格式错误"),
    MISSING_REQUEST_PARAMETER("0101004", "缺少必填请求参数"),
    PARAM_TYPE_MISMATCH("0101005", "参数类型错误"),
    METHOD_NOT_SUPPORTED("0101006", "请求方法不支持"),
    API_NOT_FOUND("0101007", "接口不存在");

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
package com.xxx.authx.auth.error;

import com.xxx.authx.common.error.ErrorCode;

/**
 * auth-service 错误码。
 */
public enum AuthErrorCode implements ErrorCode {

    AUTH_CREDENTIAL_INVALID("0103001", "账号或密码错误"),
    AUTH_NOT_LOGIN("0103002", "用户未登录"),
    AUTH_TOKEN_INVALID("0103003", "Token 无效"),
    AUTH_TOKEN_EXPIRED("0103004", "Token 已过期"),
    AUTH_LOGIN_STATE_EXPIRED("0103005", "登录状态失效，请重新登录"),
    AUTH_ORIGINAL_PASSWORD_INVALID("0103006", "原密码错误"),
    AUTH_KICKED_OUT("0103007", "登录状态已失效，请重新登录"),
    AUTH_REPLACED("0103008", "账号已在其他设备登录"),
    AUTH_USER_DISABLED("0103009", "用户已禁用"),

    AUTH_INTERNAL_ERROR("0105001", "系统繁忙，请稍后重试");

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
package com.xxx.authx.user.error;

import com.xxx.authx.common.error.ErrorCode;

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
package com.xxx.authx.permission.error;

import com.xxx.authx.common.error.ErrorCode;

/**
 * permission-service 错误码。
 */
public enum PermissionErrorCode implements ErrorCode {

    PERMISSION_DENIED("0404001", "无访问权限"),
    PERMISSION_INSUFFICIENT("0404002", "权限不足"),
    ROLE_NOT_FOUND("0404003", "角色不存在"),
    ROLE_REQUIRED("0404004", "当前用户缺少所需角色");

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
package com.xxx.authx.common.error;

/**
 * 系统错误码。
 */
public enum SystemErrorCode implements ErrorCode {

    SYSTEM_INTERNAL_ERROR("0105001", "系统繁忙，请稍后重试"),
    DATA_ALREADY_EXISTS("0106001", "数据已存在"),
    DATA_OPERATION_FAILED("0106002", "数据操作失败"),
    REDIS_UNAVAILABLE("0105002", "服务暂时不可用，请稍后重试"),
    EXTERNAL_SERVICE_UNAVAILABLE("0107001", "服务暂时不可用，请稍后重试");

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

## 6. BusinessException

```java
package com.xxx.authx.common.exception;

import com.xxx.authx.common.error.ErrorCode;

/**
 * 统一业务异常。
 *
 * 用于表达可预期的业务失败，例如用户不存在、账号禁用、权限不足等。
 */
public class BusinessException extends RuntimeException {

    private final String code;

    public BusinessException(ErrorCode errorCode) {
        super(errorCode.getMessage());
        this.code = errorCode.getCode();
    }

    public BusinessException(ErrorCode errorCode, String message) {
        super(message);
        this.code = errorCode.getCode();
    }

    public BusinessException(ErrorCode errorCode, String message, Throwable cause) {
        super(message, cause);
        this.code = errorCode.getCode();
    }

    public String getCode() {
        return code;
    }
}
```

## 7. GlobalExceptionHandler 完整代码

```java
package com.xxx.authx.common.exception;

import cn.dev33.satoken.exception.DisableServiceException;
import cn.dev33.satoken.exception.NotLoginException;
import cn.dev33.satoken.exception.NotPermissionException;
import cn.dev33.satoken.exception.NotRoleException;
import cn.dev33.satoken.exception.SaTokenException;
import com.xxx.authx.auth.error.AuthErrorCode;
import com.xxx.authx.common.api.ApiResult;
import com.xxx.authx.common.error.CommonErrorCode;
import com.xxx.authx.common.error.SystemErrorCode;
import com.xxx.authx.common.trace.TraceIdUtils;
import com.xxx.authx.permission.error.PermissionErrorCode;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.RedisSystemException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.client.RestClientException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.NoHandlerFoundException;

/**
 * 全局异常处理器。
 *
 * 负责把所有异常转换成统一 ApiResult。
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ApiResult<Void>> handleBusinessException(
            BusinessException ex,
            HttpServletRequest request) {

        String traceId = TraceIdUtils.getTraceId();

        log.warn("BusinessException: traceId={}, method={}, uri={}, code={}, message={}",
                traceId, request.getMethod(), request.getRequestURI(), ex.getCode(), ex.getMessage());

        HttpStatus status = resolveHttpStatus(ex.getCode());
        return ResponseEntity.status(status)
                .body(ApiResult.fail(ex.getCode(), ex.getMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResult<Void>> handleMethodArgumentNotValidException(
            MethodArgumentNotValidException ex,
            HttpServletRequest request) {

        String traceId = TraceIdUtils.getTraceId();
        String message = ex.getBindingResult()
                .getFieldErrors()
                .stream()
                .findFirst()
                .map(error -> error.getDefaultMessage())
                .orElse(CommonErrorCode.PARAM_VALIDATION_FAILED.getMessage());

        log.warn("RequestBody validation failed: traceId={}, method={}, uri={}, message={}",
                traceId, request.getMethod(), request.getRequestURI(), message);

        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ApiResult.fail(CommonErrorCode.PARAM_VALIDATION_FAILED.getCode(), message));
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ApiResult<Void>> handleConstraintViolationException(
            ConstraintViolationException ex,
            HttpServletRequest request) {

        String traceId = TraceIdUtils.getTraceId();
        String message = ex.getConstraintViolations()
                .stream()
                .findFirst()
                .map(ConstraintViolation::getMessage)
                .orElse(CommonErrorCode.PARAM_VALIDATION_FAILED.getMessage());

        log.warn("RequestParam or PathVariable validation failed: traceId={}, method={}, uri={}, message={}",
                traceId, request.getMethod(), request.getRequestURI(), message);

        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ApiResult.fail(CommonErrorCode.PARAM_VALIDATION_FAILED.getCode(), message));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiResult<Void>> handleHttpMessageNotReadableException(
            HttpMessageNotReadableException ex,
            HttpServletRequest request) {

        String traceId = TraceIdUtils.getTraceId();

        log.warn("Request body not readable: traceId={}, method={}, uri={}",
                traceId, request.getMethod(), request.getRequestURI(), ex);

        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ApiResult.fail(CommonErrorCode.REQUEST_BODY_INVALID));
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<ApiResult<Void>> handleMissingServletRequestParameterException(
            MissingServletRequestParameterException ex,
            HttpServletRequest request) {

        String traceId = TraceIdUtils.getTraceId();

        log.warn("Missing request parameter: traceId={}, method={}, uri={}, parameter={}",
                traceId, request.getMethod(), request.getRequestURI(), ex.getParameterName());

        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ApiResult.fail(
                        CommonErrorCode.MISSING_REQUEST_PARAMETER.getCode(),
                        "缺少必填请求参数：" + ex.getParameterName()
                ));
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ApiResult<Void>> handleMethodArgumentTypeMismatchException(
            MethodArgumentTypeMismatchException ex,
            HttpServletRequest request) {

        String traceId = TraceIdUtils.getTraceId();

        log.warn("Method argument type mismatch: traceId={}, method={}, uri={}, parameter={}, value={}",
                traceId, request.getMethod(), request.getRequestURI(), ex.getName(), ex.getValue());

        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ApiResult.fail(CommonErrorCode.PARAM_TYPE_MISMATCH));
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ApiResult<Void>> handleHttpRequestMethodNotSupportedException(
            HttpRequestMethodNotSupportedException ex,
            HttpServletRequest request) {

        String traceId = TraceIdUtils.getTraceId();

        log.warn("HTTP method not supported: traceId={}, method={}, uri={}, supported={}",
                traceId, request.getMethod(), request.getRequestURI(), ex.getSupportedHttpMethods());

        return ResponseEntity.status(HttpStatus.METHOD_NOT_ALLOWED)
                .body(ApiResult.fail(CommonErrorCode.METHOD_NOT_SUPPORTED));
    }

    @ExceptionHandler(NoHandlerFoundException.class)
    public ResponseEntity<ApiResult<Void>> handleNoHandlerFoundException(
            NoHandlerFoundException ex,
            HttpServletRequest request) {

        String traceId = TraceIdUtils.getTraceId();

        log.warn("API not found: traceId={}, method={}, uri={}",
                traceId, request.getMethod(), request.getRequestURI());

        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(ApiResult.fail(CommonErrorCode.API_NOT_FOUND));
    }

    @ExceptionHandler(NotLoginException.class)
    public ResponseEntity<ApiResult<Void>> handleNotLoginException(
            NotLoginException ex,
            HttpServletRequest request) {

        String traceId = TraceIdUtils.getTraceId();
        AuthErrorCode errorCode = resolveNotLoginErrorCode(ex);

        log.warn("Sa-Token not login: traceId={}, method={}, uri={}, type={}",
                traceId, request.getMethod(), request.getRequestURI(), ex.getType());

        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(ApiResult.fail(errorCode));
    }

    @ExceptionHandler(NotPermissionException.class)
    public ResponseEntity<ApiResult<Void>> handleNotPermissionException(
            NotPermissionException ex,
            HttpServletRequest request) {

        String traceId = TraceIdUtils.getTraceId();

        log.warn("Permission denied: traceId={}, method={}, uri={}, permission={}",
                traceId, request.getMethod(), request.getRequestURI(), ex.getPermission());

        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(ApiResult.fail(PermissionErrorCode.PERMISSION_DENIED));
    }

    @ExceptionHandler(NotRoleException.class)
    public ResponseEntity<ApiResult<Void>> handleNotRoleException(
            NotRoleException ex,
            HttpServletRequest request) {

        String traceId = TraceIdUtils.getTraceId();

        log.warn("Role required: traceId={}, method={}, uri={}, role={}",
                traceId, request.getMethod(), request.getRequestURI(), ex.getRole());

        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(ApiResult.fail(PermissionErrorCode.ROLE_REQUIRED));
    }

    @ExceptionHandler(DisableServiceException.class)
    public ResponseEntity<ApiResult<Void>> handleDisableServiceException(
            DisableServiceException ex,
            HttpServletRequest request) {

        String traceId = TraceIdUtils.getTraceId();

        log.warn("Account disabled by Sa-Token: traceId={}, method={}, uri={}",
                traceId, request.getMethod(), request.getRequestURI());

        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(ApiResult.fail(AuthErrorCode.AUTH_USER_DISABLED));
    }

    @ExceptionHandler(SaTokenException.class)
    public ResponseEntity<ApiResult<Void>> handleSaTokenException(
            SaTokenException ex,
            HttpServletRequest request) {

        String traceId = TraceIdUtils.getTraceId();

        log.warn("Sa-Token exception: traceId={}, method={}, uri={}",
                traceId, request.getMethod(), request.getRequestURI(), ex);

        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(ApiResult.fail(AuthErrorCode.AUTH_TOKEN_INVALID));
    }

    @ExceptionHandler({DuplicateKeyException.class, DataIntegrityViolationException.class})
    public ResponseEntity<ApiResult<Void>> handleDataIntegrityException(
            Exception ex,
            HttpServletRequest request) {

        String traceId = TraceIdUtils.getTraceId();

        log.error("Database integrity exception: traceId={}, method={}, uri={}",
                traceId, request.getMethod(), request.getRequestURI(), ex);

        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(ApiResult.fail(SystemErrorCode.DATA_ALREADY_EXISTS));
    }

    @ExceptionHandler({RedisConnectionFailureException.class, RedisSystemException.class})
    public ResponseEntity<ApiResult<Void>> handleRedisException(
            Exception ex,
            HttpServletRequest request) {

        String traceId = TraceIdUtils.getTraceId();

        log.error("Redis exception: traceId={}, method={}, uri={}",
                traceId, request.getMethod(), request.getRequestURI(), ex);

        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(ApiResult.fail(SystemErrorCode.REDIS_UNAVAILABLE));
    }

    @ExceptionHandler(RestClientException.class)
    public ResponseEntity<ApiResult<Void>> handleRestClientException(
            RestClientException ex,
            HttpServletRequest request) {

        String traceId = TraceIdUtils.getTraceId();

        log.error("External service exception: traceId={}, method={}, uri={}",
                traceId, request.getMethod(), request.getRequestURI(), ex);

        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(ApiResult.fail(SystemErrorCode.EXTERNAL_SERVICE_UNAVAILABLE));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResult<Void>> handleException(
            Exception ex,
            HttpServletRequest request) {

        String traceId = TraceIdUtils.getTraceId();

        log.error("Unknown exception: traceId={}, method={}, uri={}",
                traceId, request.getMethod(), request.getRequestURI(), ex);

        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ApiResult.fail(SystemErrorCode.SYSTEM_INTERNAL_ERROR));
    }

    private AuthErrorCode resolveNotLoginErrorCode(NotLoginException ex) {
        String type = ex.getType();

        if (NotLoginException.NOT_TOKEN.equals(type)) {
            return AuthErrorCode.AUTH_NOT_LOGIN;
        }
        if (NotLoginException.INVALID_TOKEN.equals(type)) {
            return AuthErrorCode.AUTH_TOKEN_INVALID;
        }
        if (NotLoginException.TOKEN_TIMEOUT.equals(type)) {
            return AuthErrorCode.AUTH_TOKEN_EXPIRED;
        }
        if (NotLoginException.BE_REPLACED.equals(type)) {
            return AuthErrorCode.AUTH_REPLACED;
        }
        if (NotLoginException.KICK_OUT.equals(type)) {
            return AuthErrorCode.AUTH_KICKED_OUT;
        }

        return AuthErrorCode.AUTH_NOT_LOGIN;
    }

    private HttpStatus resolveHttpStatus(String code) {
        if (code == null || code.length() < 4) {
            return HttpStatus.INTERNAL_SERVER_ERROR;
        }

        String category = code.substring(2, 4);

        return switch (category) {
            case "01", "02" -> HttpStatus.BAD_REQUEST;
            case "03" -> HttpStatus.UNAUTHORIZED;
            case "04" -> HttpStatus.FORBIDDEN;
            case "05" -> HttpStatus.INTERNAL_SERVER_ERROR;
            case "06" -> HttpStatus.CONFLICT;
            case "07" -> HttpStatus.SERVICE_UNAVAILABLE;
            default -> HttpStatus.INTERNAL_SERVER_ERROR;
        };
    }
}
```

## 8. 参数校验异常处理

参数校验分两类：

| 异常 | 场景 |
| --- | --- |
| `MethodArgumentNotValidException` | `@Valid @RequestBody` |
| `ConstraintViolationException` | `@RequestParam`、`@PathVariable` |

当前设计优先返回第一个字段错误，例如：

```json
{
  "code": "0101002",
  "message": "账号不能为空",
  "data": null,
  "traceId": "01K5QJ8E7F3M2X"
}
```

如果未来需要一次返回全部字段错误，可以扩展 `ApiResult`：

```java
private Map<String, String> errors;
```

或者单独设计：

```java
public class ValidationError {
    private String field;
    private String message;
}
```

然后返回：

```json
{
  "code": "0101002",
  "message": "参数校验失败",
  "data": null,
  "traceId": "01K5QJ8E7F3M2X",
  "errors": [
    {
      "field": "username",
      "message": "账号不能为空"
    }
  ]
}
```

当前中小型项目建议先返回第一个错误，简单、直接、前端处理成本低。

## 9. Sa-Token 异常处理

Sa-Token 异常不要全部返回同一个“未登录”。

`NotLoginException` 根据 `type` 做细分：

| Sa-Token 状态 | AuthX 错误码 | HTTP Status |
| --- | --- | --- |
| 未提供 Token | `AUTH_NOT_LOGIN` | `401` |
| Token 无效 | `AUTH_TOKEN_INVALID` | `401` |
| Token 过期 | `AUTH_TOKEN_EXPIRED` | `401` |
| 被顶下线 | `AUTH_REPLACED` | `401` |
| 被踢下线 | `AUTH_KICKED_OUT` | `401` |

权限和角色：

| 异常 | 错误码 | HTTP Status |
| --- | --- | --- |
| `NotPermissionException` | `PERMISSION_DENIED` | `403` |
| `NotRoleException` | `ROLE_REQUIRED` | `403` |
| `DisableServiceException` | `AUTH_USER_DISABLED` | `403` |

## 10. 数据库异常处理

需要处理：

```text
DataIntegrityViolationException
DuplicateKeyException
```

前端不能看到：

```text
Duplicate entry ...
SQLIntegrityConstraintViolationException
constraint xxx
```

统一返回：

```json
{
  "code": "0106001",
  "message": "数据已存在",
  "data": null,
  "traceId": "..."
}
```

详细异常使用 `log.error(...)` 记录到服务端日志。

## 11. Redis / 外部服务异常处理

Redis 异常：

```text
RedisConnectionFailureException
RedisSystemException
```

外部服务异常：

```text
RestClientException
FeignException
```

如果项目使用 OpenFeign，可以额外增加：

```java
@ExceptionHandler(feign.FeignException.class)
public ResponseEntity<ApiResult<Void>> handleFeignException(
        feign.FeignException ex,
        HttpServletRequest request) {

    String traceId = TraceIdUtils.getTraceId();

    log.error("Feign exception: traceId={}, method={}, uri={}",
            traceId, request.getMethod(), request.getRequestURI(), ex);

    return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
            .body(ApiResult.fail(SystemErrorCode.EXTERNAL_SERVICE_UNAVAILABLE));
}
```

前端统一看到：

```text
服务暂时不可用，请稍后重试
```

不要返回：

```text
Connection refused
192.168.x.x
Redis timeout
```

## 12. 未知异常兜底

必须保留最终兜底：

```java
@ExceptionHandler(Exception.class)
```

规则：

```text
未知异常
↓
记录完整 ERROR 日志和堆栈
↓
返回 SYSTEM_INTERNAL_ERROR
```

前端只看到：

```json
{
  "code": "0105001",
  "message": "系统繁忙，请稍后重试",
  "data": null,
  "traceId": "..."
}
```

不要把 `e.getMessage()` 作为系统异常的前端 message。

## 13. TraceIdFilter

### TraceIdUtils

```java
package com.xxx.authx.common.trace;

import org.slf4j.MDC;

import java.util.UUID;

/**
 * TraceId 工具类。
 */
public final class TraceIdUtils {

    public static final String TRACE_ID = "traceId";
    public static final String TRACE_ID_HEADER = "X-Trace-Id";

    private TraceIdUtils() {
    }

    public static String getTraceId() {
        String traceId = MDC.get(TRACE_ID);
        if (traceId == null || traceId.isBlank()) {
            traceId = generateTraceId();
            MDC.put(TRACE_ID, traceId);
        }
        return traceId;
    }

    public static String generateTraceId() {
        return UUID.randomUUID().toString().replace("-", "");
    }
}
```

### TraceIdFilter

```java
package com.xxx.authx.common.trace;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.MDC;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * TraceId 过滤器。
 *
 * 每个请求进入时生成 traceId，并写入 MDC。
 * 请求结束后必须清理 MDC，避免线程复用导致 traceId 串号。
 */
@Component
public class TraceIdFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        String traceId = request.getHeader(TraceIdUtils.TRACE_ID_HEADER);
        if (traceId == null || traceId.isBlank()) {
            traceId = TraceIdUtils.generateTraceId();
        }

        try {
            MDC.put(TraceIdUtils.TRACE_ID, traceId);
            response.setHeader(TraceIdUtils.TRACE_ID_HEADER, traceId);
            filterChain.doFilter(request, response);
        } finally {
            MDC.remove(TraceIdUtils.TRACE_ID);
        }
    }
}
```

日志格式可以配置输出 `%X{traceId}`，例如 Logback：

```xml
<pattern>%d{yyyy-MM-dd HH:mm:ss.SSS} [%thread] %-5level traceId=%X{traceId} %logger{36} - %msg%n</pattern>
```

## 14. Controller 示例

```java
package com.xxx.authx.auth.controller;

import com.xxx.authx.auth.service.AuthService;
import com.xxx.authx.auth.vo.LoginVO;
import com.xxx.authx.auth.web.LoginRequest;
import com.xxx.authx.common.api.ApiResult;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 认证接口。
 */
@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ApiResult<LoginVO> login(@Valid @RequestBody LoginRequest request) {
        return ApiResult.success(authService.login(request));
    }
}
```

Controller 不写：

```java
try {
    ...
} catch (Exception e) {
    ...
}
```

## 15. Service 抛异常示例

```java
package com.xxx.authx.auth.service;

import com.xxx.authx.auth.error.AuthErrorCode;
import com.xxx.authx.auth.vo.LoginVO;
import com.xxx.authx.auth.web.LoginRequest;
import com.xxx.authx.common.exception.BusinessException;
import com.xxx.authx.user.error.UserErrorCode;
import org.springframework.stereotype.Service;

/**
 * 认证服务。
 */
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            TokenService tokenService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenService = tokenService;
    }

    public LoginVO login(LoginRequest request) {
        User user = userRepository.findByUsername(request.getUsername());

        if (user == null) {
            // 登录接口不要暴露“用户不存在”，统一返回账号或密码错误。
            throw new BusinessException(AuthErrorCode.AUTH_CREDENTIAL_INVALID);
        }

        if (user.isDisabled()) {
            throw new BusinessException(UserErrorCode.USER_DISABLED);
        }

        boolean passwordMatched = passwordEncoder.matches(
                request.getPassword(),
                user.getPasswordHash()
        );

        if (!passwordMatched) {
            // 登录接口不要暴露“密码错误”，统一返回账号或密码错误。
            throw new BusinessException(AuthErrorCode.AUTH_CREDENTIAL_INVALID);
        }

        String token = tokenService.createToken(user.getId());

        return new LoginVO(user.getId(), user.getUsername(), token);
    }
}
```

示例中的 `UserRepository`、`PasswordEncoder`、`TokenService`、`User` 可按项目实际实现替换。

`LoginRequest` 示例：

```java
package com.xxx.authx.auth.web;

import jakarta.validation.constraints.NotBlank;

public class LoginRequest {

    @NotBlank(message = "账号不能为空")
    private String username;

    @NotBlank(message = "密码不能为空")
    private String password;

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }
}
```

## 16. 最终一次完整请求的异常流转示例

以登录失败为例：

```text
POST /auth/login
  ↓
TraceIdFilter 生成 traceId
  ↓
Controller 接收 LoginRequest
  ↓
@Valid 校验通过
  ↓
AuthService.login
  ↓
查询用户
  ↓
密码不正确
  ↓
throw new BusinessException(AuthErrorCode.AUTH_CREDENTIAL_INVALID)
  ↓
GlobalExceptionHandler 捕获 BusinessException
  ↓
记录 WARN 日志
  ↓
返回 HTTP 401
  ↓
返回 ApiResult
```

响应：

```json
{
  "code": "0103001",
  "message": "账号或密码错误",
  "data": null,
  "traceId": "01K5QJ8E7F3M2X"
}
```

服务端日志可以记录真实原因，例如：

```text
login failed: password invalid, userId=10001, traceId=01K5QJ8E7F3M2X
```

但前端永远只看到：

```text
账号或密码错误
```

这样既保证了用户体验统一，也避免泄露内部细节。

## 17. HTTP Status 实现方式选择

推荐使用：

```java
ResponseEntity<ApiResult<Void>>
```

原因：

- 不同异常可以返回不同 HTTP Status。
- 逻辑集中在 `GlobalExceptionHandler`。
- 比 `@ResponseStatus` 更灵活。
- 适合业务错误码和 HTTP Status 分离的设计。

`@ResponseStatus` 更适合固定异常固定状态码，但 AuthX 需要根据错误码类别、Sa-Token 状态、数据库异常、外部服务异常动态返回状态码，因此选择 `ResponseEntity`。

## 18. 日志要求

建议日志级别：

| 异常类型 | 日志级别 |
| --- | --- |
| 参数校验失败 | `WARN` |
| `BusinessException` | `WARN` |
| 未登录 | `INFO` 或 `WARN` |
| 权限不足 | `WARN` |
| 数据库异常 | `ERROR` |
| Redis 异常 | `ERROR` |
| 外部服务异常 | `ERROR` |
| 未知异常 | `ERROR` |

日志至少记录：

- `traceId`
- `URI`
- `HTTP method`
- `userId`，如果存在
- `errorCode`
- `exception`

禁止记录：

- 明文密码
- `passwordHash`
- 完整 Token
- `Authorization` Header
- 数据库连接密码
- 内网敏感地址

## 19. 404 配置说明

如果希望 `NoHandlerFoundException` 进入全局异常处理器，Spring Boot 需要开启对应配置。

Spring Boot 2 常见配置：

```yaml
spring:
  mvc:
    throw-exception-if-no-handler-found: true
  web:
    resources:
      add-mappings: false
```

Spring Boot 3 项目中，如果静态资源和错误处理链路行为不同，需要结合项目实际测试。至少应保证接口不存在时，前端能拿到统一结构：

```json
{
  "code": "0101007",
  "message": "接口不存在",
  "data": null,
  "traceId": "..."
}
```
