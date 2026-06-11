# Module: health

## Purpose

Exposes health check and Prometheus metrics endpoints for monitoring. Health checks cover database connectivity, disk space, CPU load, and memory usage. Results are pushed to Prometheus gauges/counters.

## HTTP routes

### `/health`

| Method | Path              | Description                                              |
| ------ | ----------------- | -------------------------------------------------------- |
| GET    | `/health`         | Run all health checks; returns `{ status, info, error }` |
| GET    | `/health/details` | Process + OS details: uptime, memory, CPU, Node version  |

### `/metrics`

| Method | Path       | Guard     | Description                       |
| ------ | ---------- | --------- | --------------------------------- |
| GET    | `/metrics` | `@Public` | Prometheus metrics in text format |

## Health indicators

| Indicator  | Class                 | What it checks          |
| ---------- | --------------------- | ----------------------- |
| `database` | `DatabaseIndicator`   | PostgreSQL connectivity |
| `disk`     | `DiskHealthIndicator` | Disk usage < 80% on `/` |
| `cpu`      | `CpuIndicator`        | CPU load < 75%          |
| `memory`   | `MemoryIndicator`     | Memory usage < 75%      |

## Prometheus metrics registered

| Metric                      | Type    | Labels          |
| --------------------------- | ------- | --------------- |
| `system_memory_used_bytes`  | Gauge   | —               |
| `system_memory_total_bytes` | Gauge   | —               |
| `health_check_status`       | Gauge   | `check`         |
| `health_check_total`        | Counter | `check, status` |

## Key files

| File                                              | Role                                |
| ------------------------------------------------- | ----------------------------------- |
| `infrastructure/indicators/cpu.indicator.ts`      | Custom `HealthIndicator` for CPU    |
| `infrastructure/indicators/database.indicator.ts` | Custom `HealthIndicator` for DB     |
| `infrastructure/indicators/memory.indicator.ts`   | Custom `HealthIndicator` for memory |
| `presentation/controllers/health.controller.ts`   | Health + details endpoints          |
| `presentation/controllers/metrics.controller.ts`  | Prometheus scrape endpoint          |

## Dependencies

- `@nestjs/terminus` — `HealthCheckService`, `DiskHealthIndicator`
- `@willsoto/nestjs-prometheus` — `InjectMetric`, Prometheus integration
- `prom-client` — `Gauge`, `Counter`, `register`
