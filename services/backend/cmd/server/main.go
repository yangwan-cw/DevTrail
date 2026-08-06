package main

import (
	"log"
	"os"

	"github.com/yangwan-cw/DevTrail/services/backend/internal/router"
)

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	r := router.SetupRouter()
	if err := r.Run(":" + port); err != nil {
		log.Fatalf("启动 DevTrail Server 失败: %v", err)
	}
}
