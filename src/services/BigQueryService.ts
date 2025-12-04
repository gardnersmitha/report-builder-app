import type { QueryResult } from '../types/query';
import { mcpClient } from './MCPClient';
import { mockDataService } from './MockDataService';
import { bigQueryAPIService } from './BigQueryAPIService';
import type { BigQueryConfig } from '../types/bigquery';

export class BigQueryService {
  private useMockData: boolean = true; // Start with mock data
  private queryCache: Map<string, QueryResult> = new Map();
  private config: BigQueryConfig | null = null;

  constructor(useMockData: boolean = true) {
    this.useMockData = useMockData;
  }

  setConfig(config: BigQueryConfig | null) {
    this.config = config;
    bigQueryAPIService.setConfig(config);
  }

  async executeQuery(sql: string, queryId?: string): Promise<QueryResult> {
    // Check cache first
    if (queryId && this.queryCache.has(queryId)) {
      return this.queryCache.get(queryId)!;
    }

    try {
      let result: QueryResult;

      if (this.useMockData) {
        result = await mockDataService.executeQuery(sql);
      } else if (this.config) {
        // Use real BigQuery REST API
        result = await bigQueryAPIService.executeQuery(sql, this.config.projectId);
      } else {
        // Fallback to MCP if configured
        result = await mcpClient.executeQuery(sql);
      }

      // Cache the result
      if (queryId) {
        this.queryCache.set(queryId, result);
      }

      return result;
    } catch (error) {
      console.error('BigQuery execution error:', error);
      throw error;
    }
  }

  async validateQuery(sql: string): Promise<{ valid: boolean; error?: string }> {
    // Basic SQL validation
    if (!sql || sql.trim().length === 0) {
      return { valid: false, error: 'Query cannot be empty' };
    }

    const upperSql = sql.toUpperCase().trim();
    if (!upperSql.startsWith('SELECT')) {
      return { valid: false, error: 'Query must start with SELECT' };
    }

    return { valid: true };
  }

  setUseMockData(useMock: boolean): void {
    this.useMockData = useMock;
  }

  clearCache(): void {
    this.queryCache.clear();
  }

  getCacheSize(): number {
    return this.queryCache.size;
  }

  /**
   * List all datasets in the project
   */
  async listDatasets(projectId?: string): Promise<Array<{ id: string; friendlyName?: string; location?: string }>> {
    if (this.useMockData) {
      // Return mock datasets for development
      return [
        { id: 'sales_data', friendlyName: 'Sales Data', location: 'US' },
        { id: 'user_analytics', friendlyName: 'User Analytics', location: 'US' },
        { id: 'product_inventory', friendlyName: 'Product Inventory', location: 'US' },
      ];
    }

    if (!this.config) {
      throw new Error('BigQuery configuration not set');
    }

    return await bigQueryAPIService.listDatasets(projectId || this.config.projectId);
  }

  /**
   * List all tables in a dataset
   */
  async listTables(datasetId: string, projectId?: string): Promise<Array<{ id: string; friendlyName?: string; type?: string }>> {
    if (this.useMockData) {
      // Return mock tables based on dataset
      const mockTables: Record<string, Array<{ id: string; friendlyName?: string; type?: string }>> = {
        sales_data: [
          { id: 'monthly_sales', friendlyName: 'Monthly Sales', type: 'TABLE' },
          { id: 'sales_by_region', friendlyName: 'Sales by Region', type: 'TABLE' },
        ],
        user_analytics: [
          { id: 'user_data', friendlyName: 'User Data', type: 'TABLE' },
          { id: 'user_events', friendlyName: 'User Events', type: 'TABLE' },
        ],
        product_inventory: [
          { id: 'products', friendlyName: 'Products', type: 'TABLE' },
          { id: 'inventory', friendlyName: 'Inventory', type: 'TABLE' },
        ],
      };
      return mockTables[datasetId] || [];
    }

    if (!this.config) {
      throw new Error('BigQuery configuration not set');
    }

    return await bigQueryAPIService.listTables(datasetId, projectId || this.config.projectId);
  }

  /**
   * Get schema for a specific table
   */
  async getTableSchema(
    datasetId: string,
    tableId: string,
    projectId?: string
  ): Promise<{
    tableId: string;
    datasetId: string;
    schema: Array<{
      name: string;
      type: string;
      mode?: string;
      description?: string;
    }>;
    numRows?: number;
    numBytes?: number;
  }> {
    if (this.useMockData) {
      // Return mock schema based on table
      const mockSchemas: Record<string, any> = {
        'sales_data.monthly_sales': {
          tableId: 'monthly_sales',
          datasetId: 'sales_data',
          schema: [
            { name: 'month', type: 'STRING', mode: 'REQUIRED' },
            { name: 'revenue', type: 'FLOAT', mode: 'NULLABLE' },
            { name: 'orders', type: 'INTEGER', mode: 'NULLABLE' },
            { name: 'profit', type: 'FLOAT', mode: 'NULLABLE' },
          ],
        },
        'user_analytics.user_data': {
          tableId: 'user_data',
          datasetId: 'user_analytics',
          schema: [
            { name: 'region', type: 'STRING', mode: 'REQUIRED' },
            { name: 'total_users', type: 'INTEGER', mode: 'NULLABLE' },
            { name: 'active_users', type: 'INTEGER', mode: 'NULLABLE' },
            { name: 'engagement_rate', type: 'FLOAT', mode: 'NULLABLE' },
          ],
        },
      };
      return mockSchemas[`${datasetId}.${tableId}`] || {
        tableId,
        datasetId,
        schema: [],
      };
    }

    if (!this.config) {
      throw new Error('BigQuery configuration not set');
    }

    return await bigQueryAPIService.getTableSchema(datasetId, tableId, projectId || this.config.projectId);
  }
}

export const bigQueryService = new BigQueryService(true);

