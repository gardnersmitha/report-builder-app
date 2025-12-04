export type ChartType = 'line' | 'bar' | 'pie' | 'area' | 'scatter';

export interface ReportWidget {
  id: string;
  type: 'grid' | 'chart';
  title: string;
  chartType?: ChartType;
  queryId: string;
  config: {
    columns?: string[];
    xAxis?: string;
    yAxis?: string[];
    [key: string]: any;
  };
}

export interface Report {
  id: string;
  name: string;
  widgets: ReportWidget[];
  createdAt: string;
  updatedAt: string;
}

export interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  widgets: Omit<ReportWidget, 'id' | 'queryId'>[];
}

