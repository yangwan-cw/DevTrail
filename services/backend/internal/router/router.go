package router

import (
	"github.com/gin-gonic/gin"
	"github.com/yangwan-cw/DevTrail/services/backend/internal/handler"
)

// 统一设置路由
func SetupRouter() *gin.Engine {

	router := gin.Default()

	apis := router.Group("/apis")
	{
		apis.GET("/health", handler.Health)
	}

	return router
}
