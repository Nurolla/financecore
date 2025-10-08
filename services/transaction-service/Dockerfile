# Multi-stage build for Go Transaction Service
FROM golang:1.21-alpine AS base
RUN apk add --no-cache git ca-certificates tzdata
WORKDIR /app

# Copy go.mod first (go.sum might not exist yet)
COPY go.mod ./
RUN go mod download
RUN go mod tidy

FROM base AS development
COPY . .
EXPOSE 8083
CMD ["go", "run", "main.go"]

FROM base AS build
COPY . .
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build \
    -ldflags='-w -s -extldflags "-static"' \
    -a -installsuffix cgo \
    -o main .

FROM alpine:latest AS production
RUN apk --no-cache add ca-certificates curl
RUN addgroup -g 1001 -S appgroup && adduser -u 1001 -S appuser -G appgroup
WORKDIR /app
COPY --from=build --chown=appuser:appgroup /app/main .
RUN mkdir -p logs && chown appuser:appgroup logs
USER appuser
EXPOSE 8083
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8083/health || exit 1
CMD ["./main"]