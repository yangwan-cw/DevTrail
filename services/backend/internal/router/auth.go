package router

import (
	"github.com/gin-gonic/gin"
	"github.com/yangwan-cw/DevTrail/services/backend/internal/handler"
)

func RegisterAdminRouter(router *gin.Engine, authHandler *handler.AuthHandler) {

	auth := router.Group("/admin")
	{
		auth.GET("/wechat/qrcode", authHandler.GetWechatQRCode)
		auth.GET("/wechat/status", authHandler.GetWechatLoginStatus)
		auth.POST("/logout", authHandler.Logout)

	}
}
