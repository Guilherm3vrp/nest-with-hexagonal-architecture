import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { DiskHealthIndicator, HealthCheck, HealthCheckService } from '@nestjs/terminus';
import { InjectMetric } from '@willsoto/nestjs-prometheus';
import * as os from 'node:os';
import { Counter, Gauge } from 'prom-client';
import { CpuIndicator } from '../../infrastructure/indicators/cpu.indicator';
import { DatabaseIndicator } from '../../infrastructure/indicators/database.indicator';
import { MemoryIndicator } from '../../infrastructure/indicators/memory.indicator';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private health: HealthCheckService,
    private disk: DiskHealthIndicator,
    private db: DatabaseIndicator,
    private cpu: CpuIndicator,
    private memory: MemoryIndicator,

    @InjectMetric('system_memory_used_bytes')
    private memUsedGauge: Gauge<string>,

    @InjectMetric('system_memory_total_bytes')
    private memTotalGauge: Gauge<string>,

    @InjectMetric('health_check_status') private healthStatusGauge: Gauge<string>,
    @InjectMetric('health_check_total') private healthCheckCounter: Counter<string>,
  ) {}

  @ApiOperation({ summary: 'Run health checks (database, disk, CPU, memory)' })
  @Get()
  @HealthCheck()
  async check() {
    console.log(this.health);
    try {
      const result = await this.health.check([
        () => this.db.isHealthy('database'),
        () => this.disk.checkStorage('disk', { path: '/', thresholdPercent: 0.8 }),
        () => this.cpu.isHealthy('cpu', 75),
        () => this.memory.isHealthy('memory', 75),
      ]);

      for (const [checkName] of Object.entries(result.info ?? {})) {
        this.healthStatusGauge.set({ check: checkName }, 1);
        this.healthCheckCounter.inc({ check: checkName, status: 'success' });
      }

      return result;
    } catch (err: unknown) {
      let info: Record<string, any> = {};
      let error: Record<string, any> = {};
      if (typeof err === 'object' && err !== null && 'causes' in err) {
        if (
          err.causes !== null &&
          typeof err.causes === 'object' &&
          !Array.isArray(err.causes) &&
          'info' in err.causes
        ) {
          info = err.causes.info as Record<string, any>;
        }
        if (
          err.causes !== null &&
          typeof err.causes === 'object' &&
          !Array.isArray(err.causes) &&
          'error' in err.causes
        ) {
          error = err.causes.error as Record<string, any>;
        }
      }

      for (const [checkName] of Object.entries(info)) {
        this.healthStatusGauge.set({ check: checkName }, 1);
        this.healthCheckCounter.inc({ check: checkName, status: 'success' });
      }

      for (const [checkName] of Object.entries(error)) {
        this.healthStatusGauge.set({ check: checkName }, 0);
        this.healthCheckCounter.inc({ check: checkName, status: 'failure' });
      }

      return {
        info,
        error,
      };
    }
  }

  @ApiOperation({ summary: 'Get detailed process and OS info' })
  @Get('details')
  details() {
    const uptimeSeconds = process.uptime();
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;

    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV ?? 'development',
      version: process.env.npm_package_version ?? '0.0.0',
      process: {
        pid: process.pid,
        uptime: `${Math.floor(uptimeSeconds / 3600)}h ${Math.floor((uptimeSeconds % 3600) / 60)}m`,
        uptimeSeconds: Math.floor(uptimeSeconds),
        nodeVersion: process.version,
        memoryUsage: {
          rss: `${(process.memoryUsage().rss / 1024 / 1024).toFixed(1)} MB`,
          heapUsed: `${(process.memoryUsage().heapUsed / 1024 / 1024).toFixed(1)} MB`,
          heapTotal: `${(process.memoryUsage().heapTotal / 1024 / 1024).toFixed(1)} MB`,
          external: `${(process.memoryUsage().external / 1024 / 1024).toFixed(1)} MB`,
        },
      },
      os: {
        platform: os.platform(),
        arch: os.arch(),
        hostname: os.hostname(),
        totalMemory: `${(totalMem / 1024 / 1024).toFixed(0)} MB`,
        freeMemory: `${(freeMem / 1024 / 1024).toFixed(0)} MB`,
        usedMemory: `${(usedMem / 1024 / 1024).toFixed(0)} MB`,
        cpuCores: os.cpus().length,
        loadAverage: os.loadavg().map((v) => v.toFixed(2)),
      },
    };
  }

  private updateSystemMetrics() {
    const total = os.totalmem();
    const used = total - os.freemem();
    this.memUsedGauge.set(used);
    this.memTotalGauge.set(total);
  }
}
