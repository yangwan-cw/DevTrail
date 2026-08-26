package handler

import (
	"github.com/gin-gonic/gin"
)

type AuthService interface {
	GetWechatQRCode() (string, error)
}

type AuthHandler struct {
	authService AuthService
}

func NewAuthHandler(authService AuthService) *AuthHandler {
	return &AuthHandler{
		authService: authService,
	}
}

// 获取微信二维码
func (h *AuthHandler) GetWechatQRCode(c *gin.Context) {


	// 
}

// 获取微信登录状态
func (h *AuthHandler) GetWechatLoginStatus(c *gin.Context) {

}

// 退出登陆
func (h *AuthHandler) Logout(c *gin.Context) {

}
