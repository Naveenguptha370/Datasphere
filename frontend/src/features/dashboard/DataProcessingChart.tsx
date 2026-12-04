import { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import { BarChart3 } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { EChart } from '@/components/ui/EChart';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import type { ProcessingSeriesPoint } from '@/types/api';

interface DataProcessingChartProps {
  data: ProcessingSeriesPoint[];
  isLoading: boolean;
}

export function DataProcessingChart({ data, isLoading }: DataProcessingChartProps) {
  const option: EChartsOption = useMemo(
    () => ({
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#FFFFFF',
        borderColor: '#EAE6F2',
        borderWidth: 1,
        textStyle: { color: '#292438', fontSize: 12 },
      },
      legend: {
        top: 0,
        right: 0,
        textStyle: { color: '#817B91', fontSize: 11 },
      },
      grid: { left: 42, right: 44, top: 36, bottom: 28 },
      xAxis: {
        type: 'category',
        data: data.map((point) => point.date),
        axisLine: { lineStyle: { color: '#EAE6F2' } },
        axisLabel: { color: '#817B91', fontSize: 11 },
      },
      yAxis: [
        {
          type: 'value',
          name: 'GB',
          nameTextStyle: { color: '#817B91', fontSize: 11 },
          splitLine: { lineStyle: { color: '#F2EFF8' } },
          axisLabel: { color: '#817B91', fontSize: 11 },
        },
        {
          type: 'value',
          name: 'Records',
          nameTextStyle: { color: '#817B91', fontSize: 11 },
          splitLine: { show: false },
          axisLabel: {
            color: '#817B91',
            fontSize: 11,
            formatter: (val: number) => (val >= 1_000_000 ? `${(val / 1_000_000).toFixed(1)}M` : `${val}`),
          },
        },
      ],
      series: [
        {
          name: 'Volume (GB)',
          type: 'bar',
          barMaxWidth: 26,
          itemStyle: {
            color: '#B9A5F2',
            borderRadius: [4, 4, 0, 0],
          },
          data: data.map((point) => point.volume_gb),
        },
        {
          name: 'Records Processed',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: { color: '#8B70D6', width: 2.5 },
          itemStyle: { color: '#8B70D6' },
          areaStyle: { color: 'rgba(139, 112, 214, 0.12)' },
          data: data.map((point) => point.records_processed),
        },
      ],
    }),
    [data],
  );

  return (
    <Card className="h-full">
      <CardHeader>
        <div>
          <CardTitle>Data Processing Activity</CardTitle>
          <CardDescription>
            Historical data volume (GB) and record throughput from pipeline runs
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-[260px] w-full" />
        ) : data.length === 0 ? (
          <EmptyState
            icon={<BarChart3 className="h-5 w-5" />}
            title="No processing history recorded"
            description="Once ETL pipelines run or development demo data is seeded, throughput trends will appear here."
          />
        ) : (
          <EChart option={option} height={260} />
        )}
      </CardContent>
    </Card>
  );
}
