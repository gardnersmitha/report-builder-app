import { useState, useCallback } from 'react';
import type { ChatMessage } from '../types/chat';
import { useAppStore } from '../store/appStore';
import { useBigQuery } from './useBigQuery';
import { useReport } from './useReport';
import { llmService, type ToolCall } from '../services/LLMService';
import { bigQueryService } from '../services/BigQueryService';
import type { ReportWidget } from '../types/report';

export function useChat() {
  const { messages, addMessage, clearMessages, activeQuery, currentReport } = useAppStore();
  const { executeQuery } = useBigQuery();
  const { addWidget } = useReport();
  const [isProcessing, setIsProcessing] = useState(false);

  const sendMessage = useCallback(async (content: string) => {
    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content,
      timestamp: new Date().toISOString(),
    };

    addMessage(userMessage);
    setIsProcessing(true);

    try {
      // Call LLM with current conversation history
      const response = await llmService.chat(
        messages.concat(userMessage),
        async (toolCall: ToolCall) => {
          // Handle tool execution
          return await executeToolCall(toolCall);
        }
      );

      // Add assistant response
      const assistantMessage: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        role: 'assistant',
        content: response.content || 'I processed your request.',
        timestamp: new Date().toISOString(),
        metadata: response.toolCalls ? {
          action: 'tool_call',
        } : undefined,
      };

      addMessage(assistantMessage);
    } catch (error) {
      console.error('Chat error:', error);
      const errorMessage: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        role: 'assistant',
        content: `Sorry, I encountered an error: ${error instanceof Error ? error.message : 'Unknown error'}. Please check your API key configuration.`,
        timestamp: new Date().toISOString(),
      };
      addMessage(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  }, [messages, addMessage, executeQuery, addWidget, activeQuery, currentReport]);

  /**
   * Execute a tool call from the LLM
   */
  const executeToolCall = async (toolCall: ToolCall): Promise<any> => {
    const { name, arguments: argsStr } = toolCall.function;
    let args: any;
    
    try {
      args = JSON.parse(argsStr);
    } catch (error) {
      throw new Error(`Invalid tool arguments: ${argsStr}`);
    }

    switch (name) {
      case 'execute_bigquery_query': {
        const { sql, queryId } = args;
        if (!sql) {
          throw new Error('SQL query is required');
        }

        try {
          const result = await executeQuery(sql, queryId);
          
          // Get the actual query ID from the store after execution
          // The executeQuery function sets activeQuery, so get it from store
          const { activeQuery: currentActiveQuery } = useAppStore.getState();
          const actualQueryId = currentActiveQuery?.id || queryId;
          
          if (!actualQueryId) {
            throw new Error('Failed to get query ID after execution');
          }

          // Return tool result - LLM will process this and generate natural response
          // Don't add message directly - let LLM handle the response
          return {
            success: true,
            queryId: actualQueryId,
            rowCount: result.rowCount,
            columns: result.columns,
            message: `Query executed successfully and returned ${result.rowCount} rows with columns: ${result.columns.join(', ')}`,
          };
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : 'Unknown error';
          throw new Error(`Query execution failed: ${errorMsg}`);
        }
      }

      case 'list_bigquery_datasets': {
        const { projectId } = args;
        
        try {
          const datasets = await bigQueryService.listDatasets(projectId);

          // Return tool result - LLM will process this and generate natural response
          return {
            success: true,
            datasets: datasets.map(d => ({
              id: d.id,
              friendlyName: d.friendlyName,
              location: d.location,
            })),
            message: `Found ${datasets.length} dataset(s): ${datasets.map(d => d.id).join(', ')}`,
          };
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : 'Unknown error';
          throw new Error(`Failed to list datasets: ${errorMsg}`);
        }
      }

      case 'list_bigquery_tables': {
        const { datasetId, projectId } = args;
        
        if (!datasetId) {
          throw new Error('Dataset ID is required');
        }

        try {
          const tables = await bigQueryService.listTables(datasetId, projectId);

          // Return tool result - LLM will process this and generate natural response
          return {
            success: true,
            tables: tables.map(t => ({
              id: t.id,
              friendlyName: t.friendlyName,
              type: t.type,
            })),
            message: `Found ${tables.length} table(s) in dataset "${datasetId}": ${tables.map(t => t.id).join(', ')}`,
          };
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : 'Unknown error';
          throw new Error(`Failed to list tables: ${errorMsg}`);
        }
      }

      case 'get_bigquery_table_schema': {
        const { datasetId, tableId, projectId } = args;
        
        if (!datasetId || !tableId) {
          throw new Error('Dataset ID and Table ID are required');
        }

        try {
          const schema = await bigQueryService.getTableSchema(datasetId, tableId, projectId);

          // Return tool result - LLM will process this and generate natural response
          return {
            success: true,
            tableId: schema.tableId,
            datasetId: schema.datasetId,
            schema: schema.schema,
            numRows: schema.numRows,
            numBytes: schema.numBytes,
            message: `Table "${datasetId}.${tableId}" has ${schema.schema.length} columns: ${schema.schema.map(f => `${f.name} (${f.type})`).join(', ')}`,
          };
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : 'Unknown error';
          throw new Error(`Failed to get table schema: ${errorMsg}`);
        }
      }

      case 'add_widget_to_report': {
        const { type, title, chartType, queryId, config } = args;
        
        if (!type || !title) {
          throw new Error('Widget type and title are required');
        }

        // Use provided queryId, or fall back to activeQuery
        // IMPORTANT: Don't generate a new queryId - it must match an existing query
        const widgetQueryId = queryId || activeQuery?.id;
        if (!widgetQueryId) {
          throw new Error('No query available. Please execute a query first, or provide a queryId.');
        }

        // Verify the query exists in the queries array
        const { queries } = useAppStore.getState();
        const queryExists = queries.some(q => q.id === widgetQueryId) || activeQuery?.id === widgetQueryId;
        if (!queryExists) {
          throw new Error(`Query with ID "${widgetQueryId}" not found. Please execute a query first.`);
        }

        const widgetPayload: Omit<ReportWidget, 'id'> = {
          type: type as 'grid' | 'chart',
          title,
          queryId: widgetQueryId, // Use the verified queryId
          chartType: chartType as any,
          config: config || {},
        };

        try {
          const widget = addWidget(widgetPayload);

          // Return tool result - LLM will process this and generate natural response
          return {
            success: true,
            widgetId: widget?.id,
            widgetType: type,
            chartType: chartType,
            title: title,
            message: `Successfully added ${type === 'grid' ? 'table' : chartType || 'chart'} widget "${title}" to the report`,
          };
        } catch (error) {
          throw new Error(`Failed to add widget: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  };

  return {
    messages,
    sendMessage,
    clearMessages,
    isProcessing,
  };
}
