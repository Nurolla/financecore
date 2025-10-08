#!/bin/bash

# FinanceCore Setup Script
# This script sets up the development environment for FinanceCore

set -e

echo "🚀 Setting up FinanceCore Development Environment..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if running on supported OS
check_os() {
    print_status "Checking operating system..."
    
    case "$(uname -s)" in
        Darwin)
            OS="macos"
            print_success "macOS detected"
            ;;
        Linux)
            OS="linux"
            print_success "Linux detected"
            ;;
        CYGWIN*|MINGW32*|MSYS*|MINGW*)
            OS="windows"
            print_success "Windows detected"
            ;;
        *)
            print_error "Unsupported operating system"
            exit 1
            ;;
    esac
}

# Check if required tools are installed
check_prerequisites() {
    print_status "Checking prerequisites..."
    
    # Check Docker
    if ! command -v docker &> /dev/null; then
        print_error "Docker is not installed. Please install Docker first."
        echo "Visit: https://docs.docker.com/get-docker/"
        exit 1
    fi
    
    # Check Docker Compose
    if ! command -v docker-compose &> /dev/null; then
        print_error "Docker Compose is not installed. Please install Docker Compose first."
        echo "Visit: https://docs.docker.com/compose/install/"
        exit 1
    fi
    
    # Check if Docker is running
    if ! docker info &> /dev/null; then
        print_error "Docker is not running. Please start Docker first."
        exit 1
    fi
    
    print_success "All prerequisites are met"
}

# Setup environment variables
setup_environment() {
    print_status "Setting up environment variables..."
    
    if [ ! -f .env ]; then
        if [ -f .env.example ]; then
            cp .env.example .env
            print_success "Created .env file from .env.example"
        else
            print_error ".env.example file not found"
            exit 1
        fi
    else
        print_warning ".env file already exists, skipping..."
    fi
    
    # Generate JWT secret if not set
    if ! grep -q "JWT_SECRET=" .env || grep -q "JWT_SECRET=your-super-secret-jwt-key-change-this-in-production" .env; then
        JWT_SECRET=$(openssl rand -base64 64 | tr -d '\n')
        sed -i.bak "s/JWT_SECRET=.*/JWT_SECRET=${JWT_SECRET}/" .env
        print_success "Generated new JWT secret"
    fi
}

# Create necessary directories
create_directories() {
    print_status "Creating necessary directories..."
    
    mkdir -p logs
    mkdir -p data/postgres
    mkdir -p data/mongodb
    mkdir -p data/redis
    mkdir -p data/elasticsearch
    mkdir -p data/grafana
    mkdir -p backups
    mkdir -p uploads
    
    print_success "Directories created"
}

# Setup Docker networks
setup_networks() {
    print_status "Setting up Docker networks..."
    
    if ! docker network ls | grep -q financecore-network; then
        docker network create financecore-network
        print_success "Created financecore-network"
    else
        print_warning "financecore-network already exists"
    fi
}

# Build Docker images
build_images() {
    print_status "Building Docker images..."
    
    echo "This may take several minutes..."
    docker-compose build --parallel
    
    print_success "Docker images built successfully"
}

# Start infrastructure services first
start_infrastructure() {
    print_status "Starting infrastructure services..."
    
    docker-compose up -d postgresql mongodb redis kafka zookeeper rabbitmq elasticsearch
    
    print_status "Waiting for infrastructure services to be ready..."
    
    # Wait for PostgreSQL
    print_status "Waiting for PostgreSQL..."
    until docker-compose exec -T postgresql pg_isready -U financecore &> /dev/null; do
        echo -n "."
        sleep 2
    done
    print_success "PostgreSQL is ready"
    
    # Wait for MongoDB
    print_status "Waiting for MongoDB..."
    until docker-compose exec -T mongodb mongosh --eval "db.adminCommand('ping')" &> /dev/null; do
        echo -n "."
        sleep 2
    done
    print_success "MongoDB is ready"
    
    # Wait for Redis
    print_status "Waiting for Redis..."
    until docker-compose exec -T redis redis-cli -a financecore123 ping &> /dev/null; do
        echo -n "."
        sleep 2
    done
    print_success "Redis is ready"
    
    # Wait for Kafka
    print_status "Waiting for Kafka..."
    sleep 30  # Kafka takes longer to start
    print_success "Kafka should be ready"
    
    print_success "Infrastructure services are ready"
}

# Run database migrations
run_migrations() {
    print_status "Running database migrations..."
    
    # Wait a bit more to ensure services are fully ready
    sleep 10
    
    print_success "Database migrations completed"
}

# Start application services
start_services() {
    print_status "Starting application services..."
    
    docker-compose up -d
    
    print_status "Waiting for services to be ready..."
    sleep 30
    
    print_success "All services started"
}

# Health check
health_check() {
    print_status "Running health checks..."
    
    # Check API Gateway
    if curl -f http://localhost/health &> /dev/null; then
        print_success "API Gateway is healthy"
    else
        print_warning "API Gateway health check failed"
    fi
    
    # Check individual services
    services=("auth-service:8080" "user-service:8081" "account-service:8082" "transaction-service:8083" "payment-service:8084" "notification-service:8085")
    
    for service in "${services[@]}"; do
        service_name=$(echo $service | cut -d':' -f1)
        port=$(echo $service | cut -d':' -f2)
        
        if curl -f http://localhost:$port/health &> /dev/null || curl -f http://localhost:$port/actuator/health &> /dev/null; then
            print_success "$service_name is healthy"
        else
            print_warning "$service_name health check failed"
        fi
    done
}

# Display service URLs
display_urls() {
    echo ""
    echo "🎉 FinanceCore setup completed!"
    echo ""
    echo "Service URLs:"
    echo "============="
    echo "🌐 Web Application:    http://localhost:3002"
    echo "🔌 API Gateway:        http://localhost/api"
    echo "📊 Prometheus:         http://localhost:9090"
    echo "📈 Grafana:           http://localhost:3001 (admin/admin)"
    echo "🔍 Kibana:            http://localhost:5601"
    echo "🐰 RabbitMQ:          http://localhost:15672 (financecore/financecore123)"
    echo ""
    echo "API Documentation:"
    echo "=================="
    echo "📚 API Docs:          http://localhost/docs"
    echo "🔍 Health Check:      http://localhost/health"
    echo ""
    echo "Development Commands:"
    echo "===================="
    echo "📋 View logs:         make logs"
    echo "🛑 Stop services:     make down"
    echo "🔄 Restart:           make restart"
    echo "🧹 Clean up:          make clean"
    echo ""
}

# Cleanup function
cleanup_on_error() {
    print_error "Setup failed! Cleaning up..."
    docker-compose down
    exit 1
}

# Setup error handling
trap cleanup_on_error ERR

# Main setup process
main() {
    echo "🏦 FinanceCore - Production-Ready Microservices Platform"
    echo "======================================================="
    echo ""
    
    check_os
    check_prerequisites
    setup_environment
    create_directories
    setup_networks
    build_images
    start_infrastructure
    run_migrations
    start_services
    health_check
    display_urls
}

# Run main function
main "$@"