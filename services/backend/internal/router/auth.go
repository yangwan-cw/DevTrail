package router


import (
	"github.com/gin-gonic/gin"
	"github.com/yangwan-cw/DevTrail/services/backend/internal/handler"
)

func RegisterAdminRouter(router *gin.Engine) {
	
	auth:= router.Group("/admin")
	{
		auth.GET("/wechat/qrcode", handler.GetWechatQRCode)
		auth.GET("/wechat/status", handler.GetWechatLoginStatus)
		auth.POST("/logout", handler.Logout)

	}
}