import type { QueryResult } from '../types/query';

export class MockDataService {
  private static delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async executeQuery(sql: string): Promise<QueryResult> {
    // Simulate network delay
    await MockDataService.delay(500 + Math.random() * 1000);

    // Simple SQL parsing to generate appropriate mock data
    const lowerSql = sql.toLowerCase();
    
    if (lowerSql.includes('sales') || lowerSql.includes('revenue')) {
      return this.generateSalesData();
    } else if (lowerSql.includes('user') || lowerSql.includes('customer')) {
      return this.generateUserData();
    } else if (lowerSql.includes('product')) {
      return this.generateProductData();
    } else {
      return this.generateGenericData();
    }
  }

  private generateSalesData(): QueryResult {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const rows = months.map((month) => [
      month,
      Math.floor(Math.random() * 100000) + 50000,
      Math.floor(Math.random() * 1000) + 100,
      Math.floor(Math.random() * 50000) + 20000
    ]);

    return {
      columns: ['Month', 'Revenue', 'Orders', 'Profit'],
      rows,
      rowCount: rows.length,
      executionTime: Math.random() * 500 + 200
    };
  }

  private generateUserData(): QueryResult {
    const regions = ['North America', 'Europe', 'Asia', 'South America', 'Africa', 'Oceania'];
    const rows = regions.map(region => [
      region,
      Math.floor(Math.random() * 50000) + 10000,
      Math.floor(Math.random() * 10000) + 2000,
      (Math.random() * 0.3 + 0.5).toFixed(2)
    ]);

    return {
      columns: ['Region', 'Total Users', 'Active Users', 'Engagement Rate'],
      rows,
      rowCount: rows.length,
      executionTime: Math.random() * 500 + 200
    };
  }

  private generateProductData(): QueryResult {
    const products = ['Product A', 'Product B', 'Product C', 'Product D', 'Product E', 'Product F'];
    const rows = products.map(product => [
      product,
      Math.floor(Math.random() * 10000) + 1000,
      Math.floor(Math.random() * 500) + 50,
      `$${(Math.random() * 100 + 10).toFixed(2)}`
    ]);

    return {
      columns: ['Product', 'Units Sold', 'Stock', 'Price'],
      rows,
      rowCount: rows.length,
      executionTime: Math.random() * 500 + 200
    };
  }

  private generateGenericData(): QueryResult {
    const rows = Array.from({ length: 10 }, (_, i) => [
      `Item ${i + 1}`,
      Math.floor(Math.random() * 1000),
      Math.floor(Math.random() * 100),
      (Math.random() * 100).toFixed(2)
    ]);

    return {
      columns: ['Name', 'Value1', 'Value2', 'Value3'],
      rows,
      rowCount: rows.length,
      executionTime: Math.random() * 500 + 200
    };
  }
}

export const mockDataService = new MockDataService();

