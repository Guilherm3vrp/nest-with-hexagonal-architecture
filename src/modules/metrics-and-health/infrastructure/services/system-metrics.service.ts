import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { DiskHealthIndicator, HealthCheckService } from '@nestjs/terminus';
import { InjectMetric } from '@willsoto/nestjs-prometheus';
import * as os from 'node:os';
import { Counter, Gauge } from 'prom-client';
import { CpuIndicator } from '../indicators/cpu.indicator';
import { DatabaseIndicator } from '../indicators/database.indicator';
import { MemoryIndicator } from '../indicators/memory.indicator';

@Injectable()
export class SystemMetricsService implements OnModuleInit, OnModuleDestroy {
  private interval: NodeJS.Timeout | null = null;

  constructor(
    @InjectMetric('system_cpu_usage_percent') private cpuUsageGauge: Gauge<string>,
    @InjectMetric('system_cpu_cores') private cpuCoresGauge: Gauge<string>,
    @InjectMetric('system_load_average_1m') private loadAvg1Gauge: Gauge<string>,
    @InjectMetric('system_load_average_5m') private loadAvg5Gauge: Gauge<string>,
    @InjectMetric('system_load_average_15m') private loadAvg15Gauge: Gauge<string>,
    @InjectMetric('system_memory_total_bytes') private memTotalGauge: Gauge<string>,
    @InjectMetric('system_memory_used_bytes') private memUsedGauge: Gauge<string>,
    @InjectMetric('system_memory_free_bytes') private memFreeGauge: Gauge<string>,
    @InjectMetric('process_memory_rss_bytes') private rssGauge: Gauge<string>,
    @InjectMetric('process_memory_heap_used_bytes') private heapUsedGauge: Gauge<string>,
    @InjectMetric('process_memory_heap_total_bytes') private heapTotalGauge: Gauge<string>,
    @InjectMetric('process_memory_external_bytes') private externalGauge: Gauge<string>,
    @InjectMetric('process_uptime_seconds') private uptimeGauge: Gauge<string>,

    // gauges de health check
    @InjectMetric('health_check_status') private healthStatusGauge: Gauge<string>,
    @InjectMetric('health_check_total') private healthCheckCounter: Counter<string>,

    // indicators e health service
    private healthService: HealthCheckService,
    private disk: DiskHealthIndicator,
    private cpu: CpuIndicator,
    private memory: MemoryIndicator,
    private db: DatabaseIndicator,
  ) {}

  onModuleInit() {
    void this.collect();
    this.interval = setInterval(() => {
      void this.collect();
    }, 15_000);
  }

  onModuleDestroy() {
    if (this.interval) clearInterval(this.interval);
  }

  private async collect() {
    this.updateMemory();
    this.updateProcess();
    await this.updateCpu();
    await this.updateHealthChecks();
  }

  private async updateHealthChecks() {
    try {
      const result = await this.healthService.check([
        () => this.db.isHealthy('database'),
        () => this.disk.checkStorage('disk', { path: '/', thresholdPercent: 0.8 }),
        () => this.cpu.isHealthy('cpu', 90),
        () => this.memory.isHealthy('memory', 85),
      ]);

      for (const [checkName] of Object.entries(result.info ?? {})) {
        this.healthStatusGauge.set({ check: checkName }, 1);
        this.healthCheckCounter.inc({ check: checkName, status: 'success' });
      }
    } catch (err: unknown) {
      // o terminus lança HealthCheckError com .causes contendo o resultado completo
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
      // checks que passaram
      for (const [checkName] of Object.entries(info)) {
        this.healthStatusGauge.set({ check: checkName }, 1);
        this.healthCheckCounter.inc({ check: checkName, status: 'success' });
      }

      // checks que falharam
      for (const [checkName] of Object.entries(error)) {
        this.healthStatusGauge.set({ check: checkName }, 0);
        this.healthCheckCounter.inc({ check: checkName, status: 'failure' });
      }
    }
  }

  private updateMemory() {
    const total = os.totalmem();
    const free = os.freemem();
    const used = total - free;

    this.memTotalGauge.set(total);
    this.memUsedGauge.set(used);
    this.memFreeGauge.set(free);

    const [avg1, avg5, avg15] = os.loadavg();
    this.loadAvg1Gauge.set(avg1);
    this.loadAvg5Gauge.set(avg5);
    this.loadAvg15Gauge.set(avg15);

    this.cpuCoresGauge.set(os.cpus().length);
  }

  private updateProcess() {
    const mem = process.memoryUsage();
    this.rssGauge.set(mem.rss);
    this.heapUsedGauge.set(mem.heapUsed);
    this.heapTotalGauge.set(mem.heapTotal);
    this.externalGauge.set(mem.external);
    this.uptimeGauge.set(Math.floor(process.uptime()));
  }

  private updateCpu(): Promise<void> {
    return new Promise((resolve) => {
      const start = os.cpus();
      setTimeout(() => {
        const end = os.cpus();
        let idleDiff = 0;
        let totalDiff = 0;

        for (let i = 0; i < start.length; i++) {
          const startTotal = Object.values(start[i].times).reduce((a, b) => a + b, 0);
          const endTotal = Object.values(end[i].times).reduce((a, b) => a + b, 0);
          idleDiff += end[i].times.idle - start[i].times.idle;
          totalDiff += endTotal - startTotal;
        }

        const usage = 100 - (idleDiff / totalDiff) * 100;
        this.cpuUsageGauge.set(parseFloat(usage.toFixed(2)));
        resolve();
      }, 100);
    });
  }
}
