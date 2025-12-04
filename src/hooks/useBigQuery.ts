import { useState, useCallback, useEffect } from 'react';
import type { Query, QueryResult } from '../types/query';
import { bigQueryService } from '../services/BigQueryService';
import { useAppStore } from '../store/appStore';

export function useBigQuery() {
  const [loading, setLoading] = useState(false);
  const { setActiveQuery, addQuery, updateQuery, bigQueryConfig, useMockData } = useAppStore();

  // Sync config with BigQueryService when it changes
  useEffect(() => {
    bigQueryService.setConfig(bigQueryConfig);
    bigQueryService.setUseMockData(useMockData);
  }, [bigQueryConfig, useMockData]);

  const executeQuery = useCallback(async (sql: string, queryId?: string): Promise<QueryResult> => {
    setLoading(true);
    const id = queryId || `query-${Date.now()}`;
    
    const query: Query = {
      id,
      sql,
      status: 'running',
    };

    setActiveQuery(query);
    addQuery(query);

    try {
      // Validate query first
      const validation = await bigQueryService.validateQuery(sql);
      if (!validation.valid) {
        throw new Error(validation.error || 'Invalid query');
      }

      // Execute query
      const result = await bigQueryService.executeQuery(sql, id);
      
      const successQuery: Query = {
        ...query,
        status: 'success',
        result,
        executedAt: new Date().toISOString(),
      };

      updateQuery(id, successQuery);
      setActiveQuery(successQuery);

      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const errorQuery: Query = {
        ...query,
        status: 'error',
        error: errorMessage,
      };

      updateQuery(id, errorQuery);
      setActiveQuery(errorQuery);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [setActiveQuery, addQuery, updateQuery]);

  return {
    executeQuery,
    loading,
  };
}

