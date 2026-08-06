package response

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

// 常用业务状态码
const (
	CodeSuccess          = 0
	CodeInvalidParameter = 10001
	CodeUnauthorized     = 10002
	CodeForbidden        = 10003
	CodeNotFound         = 10004
	CodeInternalError    = 50000
)

// Response 统一响应结构
type Response struct {
	Code    int    `json:"code"`
	Message string `json:"message"`
	Data    any    `json:"data"`
}

// JSON 统一返回方法
func JSON(
	c *gin.Context,
	httpStatus int,
	code int,
	message string,
	data any,
) {
	c.JSON(httpStatus, Response{
		Code:    code,
		Message: message,
		Data:    data,
	})
}

// Success 成功响应
func Success(c *gin.Context, data any) {
	JSON(
		c,
		http.StatusOK,
		CodeSuccess,
		"success",
		data,
	)
}

// SuccessWithMessage 自定义成功消息
func SuccessWithMessage(
	c *gin.Context,
	message string,
	data any,
) {
	JSON(
		c,
		http.StatusOK,
		CodeSuccess,
		message,
		data,
	)
}

// Fail 通用失败响应
func Fail(
	c *gin.Context,
	httpStatus int,
	code int,
	message string,
) {
	JSON(
		c,
		httpStatus,
		code,
		message,
		nil,
	)
}

// BadRequest 参数错误
func BadRequest(c *gin.Context, message string) {
	Fail(
		c,
		http.StatusBadRequest,
		CodeInvalidParameter,
		message,
	)
}

// Unauthorized 未登录或登录失效
func Unauthorized(c *gin.Context, message string) {
	Fail(
		c,
		http.StatusUnauthorized,
		CodeUnauthorized,
		message,
	)
}

// Forbidden 无权限
func Forbidden(c *gin.Context, message string) {
	Fail(
		c,
		http.StatusForbidden,
		CodeForbidden,
		message,
	)
}

// NotFound 数据不存在
func NotFound(c *gin.Context, message string) {
	Fail(
		c,
		http.StatusNotFound,
		CodeNotFound,
		message,
	)
}

// InternalError 服务器内部错误
func InternalError(c *gin.Context, message string) {
	Fail(
		c,
		http.StatusInternalServerError,
		CodeInternalError,
		message,
	)
}