# 🏦 FinanceCore - Production-Ready Microservices Platform

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Docker](https://img.shields.io/badge/Docker-20.10%2B-blue)](https://www.docker.com/)
[![Microservices](https://img.shields.io/badge/Architecture-Microservices-green)](https://microservices.io/)

A comprehensive, production-ready digital banking platform built with modern microservices architecture. FinanceCore demonstrates best practices in fintech application development, featuring multiple programming languages, robust security, and enterprise-grade infrastructure.

## 🌟 Key Features

- **🔐 Enterprise Security**: JWT authentication, MFA, role-based access control
- **💰 Financial Operations**: Account management, transactions, payments processing
- **🚀 High Performance**: Microservices with load balancing and caching
- **📊 Real-time Analytics**: Fraud detection, user behavior analysis
- **🔔 Smart Notifications**: Email, SMS, push, and in-app notifications
- **📈 Comprehensive Monitoring**: Metrics, logging, and health checks
- **🏗️ Production-Ready**: Docker containers, CI/CD, scalable architecture

## 🏛️ Architecture Overview

### Microservices Stack

| Service | Technology | Port | Purpose |
|---------|------------|------|---------|
| **API Gateway** | Node.js + Express | 3000 | Request routing, authentication, rate limiting |
| **Auth Service** | Java Spring Boot | 8080 | JWT, OAuth2, MFA, user authentication |
| **User Service** | Go + Gin | 8081 | User management, profiles, KYC |
| **Account Service** | Java Spring Boot | 8082 | Account CRUD, balance management |
| **Transaction Service** | Go + Fiber | 8083 | High-performance transaction processing |
| **Payment Service** | Python FastAPI | 8084 | Payment gateway integration |
| **Notification Service** | Node.js + Socket.io | 8085 | Real-time notifications |
| **Audit Service** | Python FastAPI | 8086 | Compliance, audit trails |
| **Analytics Service** | Python FastAPI | 8087 | Fraud detection, insights |

### Frontend

| Component | Technology | Port | Purpose |
|-----------|------------|------|---------|
| **Web App** | React + Next.js | 3002 | Modern responsive web interface |

### Infrastructure

| Component | Technology | Port | Purpose |
|-----------|------------|------|---------|
| **Load Balancer** | NGINX | 80/443 | Reverse proxy, SSL termination |
| **Database** | PostgreSQL | 5432 | ACID-compliant relational data |
| **Document Store** | MongoDB | 27017 | Notifications, logs, analytics |
| **Cache** | Redis | 6379 | Session storage, caching |
| **Message Queue** | Apache Kafka | 9092 | Event streaming |
| **Task Queue** | RabbitMQ | 5672 | Reliable messaging |
| **Search Engine** | Elasticsearch | 9200 | Log aggregation, search |
| **Monitoring** | Prometheus | 9090 | Metrics collection |
| **Visualization** | Grafana | 3001 | Dashboards and alerting |

## 🚀 Quick Start

### Prerequisites

- **Docker**: 20.10+ and Docker Compose
- **System**: 8GB RAM, 20GB free disk space
- **OS**: Linux, macOS, or Windows with WSL2

### One-Command Setup

```bash
# Clone the repository
git clone https://github.com/your-username/financecore.git
cd financecore

# Run the automated setup
make dev-setup
```

This command will:
1. ✅ Check prerequisites
2. 🔧 Setup environment variables
3. 🐳 Build Docker images
4. 🗄️ Initialize databases
5. 🚀 Start all services
6. 🔍 Run health checks

### Manual Setup (Alternative)

```bash
# 1. Copy environment variables
cp .env.example .env

# 2. Build and start services
make build
make up

# 3. Wait for services to be ready (about 2-3 minutes)
make health-check

# 4. Run database migrations
make migrate

# 5. Seed with sample data
make seed
```

## 🎯 Access the Platform

After setup completes, access these URLs:

### 🌐 Applications
- **Web App**: http://localhost:3002
- **API Gateway**: http://localhost/api
- **API Documentation**: http://localhost/docs

### 📊 Monitoring & Management
- **Grafana Dashboards**: http://localhost:3001 (admin/admin)
- **Prometheus Metrics**: http://localhost:9090
- **Kibana Logs**: http://localhost:5601
- **RabbitMQ Management**: http://localhost:15672 (financecore/financecore123)

### 🔍 Health Checks
- **Overall Health**: http://localhost/health
- **Service Status**: http://localhost/api/health/all

## 📖 API Documentation

### Authentication Endpoints

```bash
# Register new user
POST /api/auth/register
{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "firstName": "John",
  "lastName": "Doe"
}

# Login
POST /api/auth/login
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}

# Get user profile
GET /api/auth/me
Authorization: Bearer <jwt_token>
```

### Account Operations

```bash
# Create account
POST /api/accounts
Authorization: Bearer <jwt_token>
{
  "accountType": "CHECKING",
  "currency": "USD"
}

# Get account balance
GET /api/accounts/{accountId}
Authorization: Bearer <jwt_token>

# Transfer money
POST /api/transactions
Authorization: Bearer <jwt_token>
{
  "fromAccountId": "uuid",
  "toAccountId": "uuid",
  "amount": 100.00,
  "description": "Payment for services"
}
```

### Real-time Features

```javascript
// WebSocket connection for notifications
const socket = io('ws://localhost:8085');

socket.on('transaction_update', (data) => {
  console.log('Transaction updated:', data);
});

socket.on('balance_change', (data) => {
  console.log('Balance changed:', data);
});
```

## 🛠️ Development

### Available Commands

```bash
# Development
make dev           # Start development environment
make logs          # View service logs
make logs-f        # Follow logs in real-time

# Testing
make test          # Run all tests
make test-service SERVICE=auth-service  # Test specific service

# Database
make migrate       # Run database migrations
make seed          # Seed with sample data
make backup        # Backup databases
make db-auth       # Connect to auth database
make db-mongo      # Connect to MongoDB

# Monitoring
make monitoring    # Open monitoring dashboards
make health-check  # Check all service health

# Maintenance
make restart       # Restart all services
make clean         # Clean up containers and volumes
make update-deps   # Update all dependencies
```

### Service-Specific Development

```bash
# Work on specific services
cd services/auth-service
./mvnw spring-boot:run

cd services/user-service
go run main.go

cd services/payment-service
uvicorn main:app --reload

cd frontend/web-app
npm run dev
```

## 🔧 Configuration

### Environment Variables

Key configuration options in `.env`:

```bash
# Security
JWT_SECRET=your-super-secure-secret
JWT_EXPIRATION=86400
BCRYPT_ROUNDS=12

# Database
POSTGRES_USER=financecore
POSTGRES_PASSWORD=financecore123
MONGO_INITDB_ROOT_USERNAME=financecore
MONGO_INITDB_ROOT_PASSWORD=financecore123

# External Services
STRIPE_SECRET_KEY=sk_test_your_stripe_key
TWILIO_ACCOUNT_SID=your_twilio_sid
SMTP_HOST=smtp.gmail.com
SMTP_USER=your-email@gmail.com

# Features
ENABLE_MFA=true
ENABLE_FRAUD_DETECTION=true
ENABLE_ANALYTICS=true
```

### Service Configuration

Each service has its own configuration:

- **Java Services**: `application.yml`
- **Go Services**: Environment variables + config structs
- **Python Services**: Pydantic settings
- **Node.js Services**: dotenv + config files

## 🔒 Security Features

### Authentication & Authorization
- ✅ JWT tokens with refresh mechanism
- ✅ Multi-factor authentication (TOTP)
- ✅ Role-based access control (RBAC)
- ✅ API rate limiting
- ✅ Account lockout protection

### Data Protection
- ✅ Password hashing with bcrypt
- ✅ SQL injection prevention
- ✅ XSS protection
- ✅ CSRF tokens
- ✅ Input validation and sanitization

### Infrastructure Security
- ✅ HTTPS/TLS encryption
- ✅ Security headers
- ✅ Network isolation
- ✅ Secret management
- ✅ Audit logging

## 📊 Monitoring & Observability

### Metrics Collection
- **Application Metrics**: Response times, error rates, throughput
- **Infrastructure Metrics**: CPU, memory, disk, network
- **Business Metrics**: Transaction volumes, user activity

### Logging Strategy
- **Structured Logging**: JSON format with correlation IDs
- **Centralized Logs**: ELK stack (Elasticsearch, Logstash, Kibana)
- **Log Levels**: ERROR, WARN, INFO, DEBUG

### Alerting
- **Prometheus Alerts**: Service down, high error rates
- **Business Alerts**: Large transactions, fraud detection
- **Infrastructure Alerts**: Resource exhaustion

## 🧪 Testing

### Test Strategy

```bash
# Unit Tests
make test-service SERVICE=auth-service    # Java with JUnit
make test-service SERVICE=user-service    # Go with testify
make test-service SERVICE=payment-service # Python with pytest

# Integration Tests
make test-integration    # API integration tests

# Load Tests
make perf-test          # K6 performance tests

# Security Tests
make security-scan      # Container security scanning
```

### Test Coverage

- **Unit Tests**: 80%+ coverage target
- **Integration Tests**: API endpoint testing
- **E2E Tests**: Critical user journeys
- **Performance Tests**: Load and stress testing

## 🚀 Production Deployment

### Container Orchestration

```bash
# Kubernetes deployment
kubectl apply -f k8s/

# Docker Swarm
docker stack deploy -c docker-compose.prod.yml financecore
```

### CI/CD Pipeline

```yaml
# .github/workflows/ci.yml
name: CI/CD Pipeline
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - name: Test Services
        run: make test
      
  security:
    runs-on: ubuntu-latest
    steps:
      - name: Security Scan
        run: make security-scan
      
  deploy:
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to Production
        run: make prod-deploy
```

### Production Checklist

- [ ] SSL certificates configured
- [ ] Environment secrets secured
- [ ] Database backups scheduled
- [ ] Monitoring alerts configured
- [ ] Load testing completed
- [ ] Security audit passed
- [ ] Documentation updated
- [ ] Team training completed

## 📋 API Reference

### HTTP Status Codes

| Code | Meaning | Usage |
|------|---------|-------|
| 200 | OK | Successful request |
| 201 | Created | Resource created successfully |
| 400 | Bad Request | Invalid request parameters |
| 401 | Unauthorized | Authentication required |
| 403 | Forbidden | Insufficient permissions |
| 404 | Not Found | Resource not found |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Server-side error |

### Error Response Format

```json
{
  "error": "Authentication failed",
  "message": "Invalid credentials provided",
  "code": "AUTH_FAILED",
  "timestamp": 1672531200000,
  "requestId": "req_123456789"
}
```

## 🔧 Troubleshooting

### Common Issues

**Services won't start:**
```bash
# Check Docker resources
docker system df
docker system prune

# Check logs
make logs-service SERVICE=auth-service
```

**Database connection issues:**
```bash
# Reset databases
make clean
make dev-setup
```

**Port conflicts:**
```bash
# Check what's using ports
lsof -i :8080
sudo netstat -tulpn | grep :8080
```

### Performance Tuning

**Database optimization:**
- Indexes on frequently queried columns
- Connection pooling configuration
- Query optimization

**Cache optimization:**
- Redis memory management
- Cache hit ratio monitoring
- TTL configuration

**Application optimization:**
- JVM tuning for Java services
- Go garbage collection tuning
- Python async optimization

## 🤝 Contributing

### Development Workflow

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/amazing-feature`)
3. **Make** your changes
4. **Test** thoroughly (`make test`)
5. **Commit** with conventional commits (`git commit -m 'feat: add amazing feature'`)
6. **Push** to your branch (`git push origin feature/amazing-feature`)
7. **Open** a Pull Request

### Code Standards

**Java Services:**
```bash
# Format code
./mvnw spring-javaformat:apply

# Run static analysis
./mvnw spotbugs:check
```

**Go Services:**
```bash
# Format code
go fmt ./...
go vet ./...

# Run linter
golangci-lint run
```

**Python Services:**
```bash
# Format code
black .
isort .

# Type checking
mypy .

# Security check
bandit -r .
```

**JavaScript/TypeScript:**
```bash
# Format and lint
npm run lint:fix
npm run type-check
```

### Commit Message Format

```
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`

## 📚 Learning Resources

### Architecture Patterns
- [Microservices Patterns](https://microservices.io/patterns/) - Chris Richardson
- [Building Microservices](https://www.oreilly.com/library/view/building-microservices/9781491950340/) - Sam Newman
- [Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html) - Robert C. Martin

### Technology Deep Dives
- **Spring Boot**: [Official Documentation](https://spring.io/projects/spring-boot)
- **Go**: [Effective Go](https://golang.org/doc/effective_go.html)
- **FastAPI**: [FastAPI Documentation](https://fastapi.tiangolo.com/)
- **React/Next.js**: [Next.js Documentation](https://nextjs.org/docs)

### DevOps & Infrastructure
- **Docker**: [Docker Best Practices](https://docs.docker.com/develop/dev-best-practices/)
- **Kubernetes**: [Kubernetes Documentation](https://kubernetes.io/docs/home/)
- **Prometheus**: [Monitoring Best Practices](https://prometheus.io/docs/practices/)

## 🏢 Enterprise Features

### Multi-tenancy Support
```yaml
# tenant-config.yml
tenants:
  - id: "tenant-1"
    name: "Bank ABC"
    features: ["advanced-analytics", "white-label"]
    limits:
      users: 10000
      transactions_per_day: 100000
```

### Advanced Security
- **Zero Trust Architecture**: Identity verification for every request
- **Data Encryption**: AES-256 encryption at rest and in transit
- **Audit Compliance**: SOX, PCI-DSS, GDPR compliance features
- **Fraud Detection**: ML-based transaction monitoring

### Scalability Features
- **Horizontal Scaling**: Auto-scaling based on metrics
- **Database Sharding**: Distribute data across multiple databases
- **CDN Integration**: Global content delivery
- **Caching Strategy**: Multi-level caching (L1, L2, Redis)

### Disaster Recovery
```yaml
# disaster-recovery.yml
backup:
  schedule: "0 2 * * *"  # Daily at 2 AM
  retention: 30d
  destinations:
    - s3://financecore-backups/
    - azure://financecore-backup/

failover:
  regions: ["us-east-1", "eu-west-1"]
  rto: 15m  # Recovery Time Objective
  rpo: 5m   # Recovery Point Objective
```

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Spring Framework Team** - For the excellent Spring Boot ecosystem
- **Go Team** - For the powerful and efficient Go language
- **FastAPI** - For the modern Python web framework
- **React Team** - For the component-based UI library
- **Docker** - For containerization technology
- **Open Source Community** - For the amazing tools and libraries

## 📞 Support

### Getting Help

- **Documentation**: Check this README and service-specific docs
- **Issues**: [GitHub Issues](https://github.com/your-username/financecore/issues)
- **Discussions**: [GitHub Discussions](https://github.com/your-username/financecore/discussions)
- **Email**: support@financecore.com

### Commercial Support

For enterprise support, custom features, or consulting:
- **Email**: enterprise@financecore.com
- **Website**: https://financecore.com/enterprise

---

## 🎯 Next Steps

Now that you have FinanceCore running, here are some things to explore:

### 1. 🧪 Experiment with the APIs
```bash
# Register a new user
curl -X POST http://localhost/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john.doe@example.com",
    "password": "SecurePass123!",
    "firstName": "John",
    "lastName": "Doe"
  }'

# Login and get JWT token
curl -X POST http://localhost/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john.doe@example.com",
    "password": "SecurePass123!"
  }'
```

### 2. 📊 Explore the Monitoring Stack
- Open Grafana dashboards to see real-time metrics
- Check Prometheus targets and alerts
- Browse Kibana for application logs

### 3. 🔧 Customize for Your Needs
- Modify business logic in service layers
- Add new API endpoints
- Integrate with external payment providers
- Implement custom authentication providers

### 4. 🚀 Deploy to Production
- Review the production deployment guide
- Set up CI/CD pipelines
- Configure monitoring and alerting
- Implement backup and disaster recovery

---

**Made with ❤️ by the FinanceCore Team**

*"Building the future of financial technology, one microservice at a time."*