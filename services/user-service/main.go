package main

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"time"
)

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8081"
	}

	// Health check endpoint
	http.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		response := map[string]interface{}{
			"status":    "healthy",
			"service":   "user-service",
			"version":   "1.0.0",
			"timestamp": time.Now().Unix(),
		}
		json.NewEncoder(w).Encode(response)
	})

	// Basic user endpoints
	http.HandleFunc("/api/v1/users", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

		if r.Method == "OPTIONS" {
			w.WriteHeader(http.StatusOK)
			return
		}

		switch r.Method {
		case "GET":
			response := map[string]interface{}{
				"message": "User service is running",
				"data":    []interface{}{},
			}
			json.NewEncoder(w).Encode(response)
		case "POST":
			w.WriteHeader(http.StatusCreated)
			response := map[string]interface{}{
				"message": "User created successfully",
				"id":      fmt.Sprintf("user_%d", time.Now().Unix()),
			}
			json.NewEncoder(w).Encode(response)
		default:
			http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		}
	})

	// Root endpoint
	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		response := map[string]interface{}{
			"service": "FinanceCore User Service",
			"version": "1.0.0",
			"status":  "running",
		}
		json.NewEncoder(w).Encode(response)
	})

	log.Printf("User Service starting on port %s", port)
	if err := http.ListenAndServe(":"+port, nil); err != nil {
		log.Fatal("Server failed to start:", err)
	}
}