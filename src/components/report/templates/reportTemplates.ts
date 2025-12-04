import type { ReportTemplate } from '../../../types/report';

export const reportTemplates: ReportTemplate[] = [
  {
    id: 'sales-dashboard',
    name: 'Sales Dashboard',
    description: 'A comprehensive sales dashboard with revenue charts and order tables',
    widgets: [
      {
        type: 'chart',
        title: 'Monthly Revenue',
        chartType: 'line',
        config: {
          xAxis: 'Month',
          yAxis: ['Revenue'],
        },
      },
      {
        type: 'chart',
        title: 'Orders by Month',
        chartType: 'bar',
        config: {
          xAxis: 'Month',
          yAxis: ['Orders'],
        },
      },
      {
        type: 'grid',
        title: 'Sales Data Table',
        config: {
          columns: ['Month', 'Revenue', 'Orders', 'Profit'],
        },
      },
    ],
  },
  {
    id: 'user-analytics',
    name: 'User Analytics',
    description: 'User engagement and growth metrics',
    widgets: [
      {
        type: 'chart',
        title: 'Users by Region',
        chartType: 'pie',
        config: {
          xAxis: 'Region',
          yAxis: ['Total Users'],
        },
      },
      {
        type: 'chart',
        title: 'Engagement Rate',
        chartType: 'bar',
        config: {
          xAxis: 'Region',
          yAxis: ['Engagement Rate'],
        },
      },
    ],
  },
  {
    id: 'product-overview',
    name: 'Product Overview',
    description: 'Product performance and inventory metrics',
    widgets: [
      {
        type: 'chart',
        title: 'Units Sold by Product',
        chartType: 'bar',
        config: {
          xAxis: 'Product',
          yAxis: ['Units Sold'],
        },
      },
      {
        type: 'grid',
        title: 'Product Inventory',
        config: {
          columns: ['Product', 'Units Sold', 'Stock', 'Price'],
        },
      },
    ],
  },
];

