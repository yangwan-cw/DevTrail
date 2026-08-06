package handler

import (
	"github.com/gin-gonic/gin"
	"github.com/yangwan-cw/DevTrail/services/backend/pkg/response"
)

func Health(c *gin.Context) {
	response.Success(c, gin.H{
		"status":  "UP",
		"service": "devtrail-server",
	})
}
