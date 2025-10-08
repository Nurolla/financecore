# FinanceCore Makefile

.PHONY: help build up down logs clean test migrate seed dev-setup prod-setup

# Default target
help:
	@echo "FinanceCore - Available commands:"
	@echo "  make setup          - Initial project setup"
	@echo "  make build          - Build all services"
	@echo "  make up             - Start all services"
	@echo "  make down           - Stop all services"
	@echo "  make restart        - Restart all services"
	@echo "  make logs           - Show logs for all services"
	@echo "  make logs-f         - Follow logs for all services"
	@echo "  make clean          - Clean up containers and volumes"
	@echo "  make migrate        - Run database migrations"
	@echo "  make seed           - Seed databases with sample data"
	@echo "  make test           - Run all tests"
	@echo "  make dev-setup      - Setup development environment"
	@echo "  make prod-setup     - Setup production environment"
	@echo "  make health-check   - Check health of all services"
	@echo "  make monitoring     - Open monitoring dashboards"

# Initial setup
setup:
	@echo "Setting up FinanceCore..."
	@cp .env.example .env
	@echo "Environment file created. Please edit .env with your configuration."
	@chmod +x infrastructure/scripts/setup.sh
	@./infrastructure/scripts/setup.sh
	@echo "Setup complete!"

# Development setup
dev-setup:
	@echo "Setting up development environment..."
	@make build
	@make up
	@sleep 30
	@make migrate
	@make seed
	@echo "Development environment ready!"

# Production setup
prod-setup:
	@echo "Setting up production environment..."
	@docker-compose -f docker-compose.yml -f docker-compose.prod.yml build
	@docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
	@sleep 60
	@make migrate
	@echo "Production environment ready!"

# Build all services
build:
	@echo "Building all services..."
	@docker-compose build --parallel

# Start services
up:
	@echo "Starting all services..."
	@docker-compose up -d

# Stop services
down:
	@echo "Stopping all services..."
	@docker-compose down

# Restart services
restart:
	@echo "Restarting all services..."
	@make down
	@make up

# Show logs
logs:
	@docker-compose logs

# Follow logs
logs-f:
	@docker-compose logs -f

# Show logs for specific service
logs-service:
	@echo "Usage: make logs-service SERVICE=service-name"
	@docker-compose logs -f $(SERVICE)

# Clean up
clean:
	@echo "Cleaning up containers and volumes..."
	@docker-compose down -v --remove-orphans
	@docker system prune -f
	@docker volume prune -f

# Deep clean (including images)
clean-all:
	@echo "Deep cleaning containers, volumes, and images..."
	@docker-compose down -v --remove-orphans --rmi all
	@docker system prune -a -f
	@docker volume prune -f

# Database migrations
migrate:
	@echo "Running database migrations..."
	@docker-compose exec auth-service java -jar app.jar --migrate
	@docker-compose exec account-service java -jar app.jar --migrate
	@docker-compose exec user-service ./app migrate
	@docker-compose exec transaction-service ./app migrate
	@docker-compose exec payment-service python -m alembic upgrade head

# Seed databases
seed:
	@echo "Seeding databases with sample data..."
	@docker-compose exec postgresql psql -U financecore -d auth -f /docker-entrypoint-initdb.d/seed.sql
	@docker-compose exec mongodb mongosh financecore --eval "load('/docker-entrypoint-initdb.d/seed.js')"

# Run tests
test:
	@echo "Running all tests..."
	@docker-compose exec auth-service mvn test
	@docker-compose exec account-service mvn test
	@docker-compose exec user-service go test ./...
	@docker-compose exec transaction-service go test ./...
	@docker-compose exec payment-service python -m pytest
	@docker-compose exec audit-service python -m pytest
	@docker-compose exec analytics-service python -m pytest
	@docker-compose exec api-gateway npm test
	@docker-compose exec notification-service npm test
	@docker-compose exec web-app npm test

# Run specific service tests
test-service:
	@echo "Usage: make test-service SERVICE=service-name"
	@docker-compose exec $(SERVICE) make test

# Health check
health-check:
	@echo "Checking health of all services..."
	@curl -s http://localhost/health || echo "API Gateway: DOWN"
	@curl -s http://localhost:8080/actuator/health || echo "Auth Service: DOWN"
	@curl -s http://localhost:8081/health || echo "User Service: DOWN"
	@curl -s http://localhost:8082/actuator/health || echo "Account Service: DOWN"
	@curl -s http://localhost:8083/health || echo "Transaction Service: DOWN"
	@curl -s http://localhost:8084/health || echo "Payment Service: DOWN"
	@curl -s http://localhost:8085/health || echo "Notification Service: DOWN"
	@curl -s http://localhost:8086/health || echo "Audit Service: DOWN"
	@curl -s http://localhost:8087/health || echo "Analytics Service: DOWN"

# Open monitoring dashboards
monitoring:
	@echo "Opening monitoring dashboards..."
	@echo "Prometheus: http://localhost:9090"
	@echo "Grafana: http://localhost:3001 (admin/admin)"
	@echo "Kibana: http://localhost:5601"
	@echo "RabbitMQ: http://localhost:15672 (financecore/financecore123)"

# Database access
db-auth:
	@docker-compose exec postgresql psql -U financecore -d auth

db-users:
	@docker-compose exec postgresql psql -U financecore -d users

db-accounts:
	@docker-compose exec postgresql psql -U financecore -d accounts

db-transactions:
	@docker-compose exec postgresql psql -U financecore -d transactions

db-payments:
	@docker-compose exec postgresql psql -U financecore -d payments

db-mongo:
	@docker-compose exec mongodb mongosh -u financecore -p financecore123

# Redis access
redis-cli:
	@docker-compose exec redis redis-cli -a financecore123

# Scale services
scale:
	@echo "Usage: make scale SERVICE=service-name REPLICAS=3"
	@docker-compose up -d --scale $(SERVICE)=$(REPLICAS)

# Generate API documentation
docs:
	@echo "Generating API documentation..."
	@docker-compose exec auth-service mvn spring-boot:run -Dspring-boot.run.arguments=--generate-docs
	@docker-compose exec account-service mvn spring-boot:run -Dspring-boot.run.arguments=--generate-docs

# Backup databases
backup:
	@echo "Backing up databases..."
	@mkdir -p backups
	@docker-compose exec postgresql pg_dumpall -U financecore > backups/postgres_backup_$(shell date +%Y%m%d_%H%M%S).sql
	@docker-compose exec mongodb mongodump --username financecore --password financecore123 --out backups/mongodb_backup_$(shell date +%Y%m%d_%H%M%S)

# Restore databases
restore:
	@echo "Usage: make restore BACKUP_FILE=path/to/backup"
	@echo "Please specify the backup file to restore"

# Performance testing
perf-test:
	@echo "Running performance tests..."
	@docker run --rm --network financecore_financecore-network \
		-v $(PWD)/tests/performance:/tests \
		loadimpact/k6 run /tests/load-test.js

# Security scan
security-scan:
	@echo "Running security scans..."
	@docker run --rm -v $(PWD):/app clair-scanner:latest --ip="$(shell docker network inspect financecore_financecore-network | jq -r '.[0].IPAM.Config[0].Gateway')" financecore_api_gateway

# Update dependencies
update-deps:
	@echo "Updating dependencies..."
	@docker-compose exec auth-service mvn versions:use-latest-versions
	@docker-compose exec account-service mvn versions:use-latest-versions
	@docker-compose exec user-service go get -u ./...
	@docker-compose exec transaction-service go get -u ./...
	@docker-compose exec api-gateway npm update
	@docker-compose exec notification-service npm update
	@docker-compose exec web-app npm update

# Development shortcuts
dev:
	@make dev-setup

prod:
	@make prod-setup

start:
	@make up

stop:
	@make down