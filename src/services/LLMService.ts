import OpenAI from 'openai';
import type { ChatMessage } from '../types/chat';

// Get API key from environment variable
// In production, this should be set via build-time environment variables
// For development, create a .env file with VITE_OPENAI_API_KEY=your-key
const API_KEY = import.meta.env.VITE_OPENAI_API_KEY;

if (!API_KEY) {
  console.warn('VITE_OPENAI_API_KEY not found. LLM features will not work.');
}

const openai = API_KEY ? new OpenAI({
  apiKey: API_KEY,
  dangerouslyAllowBrowser: true, // Only for Option 2 architecture
}) : null;

export interface ToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

export interface ToolDefinition {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: {
      type: 'object';
      properties: Record<string, any>;
      required: string[];
    };
  };
}

// Define available tools
export const TOOLS: ToolDefinition[] = [
  {
    type: 'function',
    function: {
      name: 'execute_bigquery_query',
      description: 'Execute a BigQuery SQL query to fetch data. Use this when the user wants to see data, query information, or retrieve results from BigQuery. Returns a queryId that you should use when creating widgets with add_widget_to_report.',
      parameters: {
        type: 'object',
        properties: {
          sql: {
            type: 'string',
            description: 'The SQL query to execute. Must be a valid BigQuery SQL SELECT statement.',
          },
          queryId: {
            type: 'string',
            description: 'Optional query ID for caching and tracking. If not provided, one will be generated and returned in the response.',
          },
        },
        required: ['sql'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'list_bigquery_datasets',
      description: 'List all available BigQuery datasets in the project. Use this to discover what data is available before querying. This helps understand the data structure and available datasets.',
      parameters: {
        type: 'object',
        properties: {
          projectId: {
            type: 'string',
            description: 'Optional project ID. If not provided, uses the configured project.',
          },
        },
        required: [],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'list_bigquery_tables',
      description: 'List all tables in a BigQuery dataset. Use this to discover available tables in a dataset before writing queries. Helps the agent understand what data is available.',
      parameters: {
        type: 'object',
        properties: {
          datasetId: {
            type: 'string',
            description: 'The dataset ID to list tables from.',
          },
          projectId: {
            type: 'string',
            description: 'Optional project ID. If not provided, uses the configured project.',
          },
        },
        required: ['datasetId'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_bigquery_table_schema',
      description: 'Get the schema (column structure) of a BigQuery table. Use this to understand table structure before writing SQL queries. Returns column names, types, and descriptions which helps generate accurate SQL.',
      parameters: {
        type: 'object',
        properties: {
          datasetId: {
            type: 'string',
            description: 'The dataset ID containing the table.',
          },
          tableId: {
            type: 'string',
            description: 'The table ID to get the schema for.',
          },
          projectId: {
            type: 'string',
            description: 'Optional project ID. If not provided, uses the configured project.',
          },
        },
        required: ['datasetId', 'tableId'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'add_widget_to_report',
      description: 'Add a visualization widget (table or chart) to the current report. Use this when the user wants to create a chart, table, or visualization.',
      parameters: {
        type: 'object',
        properties: {
          type: {
            type: 'string',
            enum: ['grid', 'chart'],
            description: 'Widget type: "grid" for tables, "chart" for visualizations',
          },
          title: {
            type: 'string',
            description: 'A descriptive title for the widget',
          },
          chartType: {
            type: 'string',
            enum: ['bar', 'line', 'pie', 'area', 'scatter'],
            description: 'Chart type (required if type is "chart")',
          },
          queryId: {
            type: 'string',
            description: 'The query ID to link this widget to. Use the most recent query if available.',
          },
          config: {
            type: 'object',
            description: 'Widget configuration including xAxis, yAxis, and other chart options',
            properties: {
              xAxis: {
                type: 'string',
                description: 'Column name to use for X-axis',
              },
              yAxis: {
                type: 'array',
                items: { type: 'string' },
                description: 'Column names to use for Y-axis',
              },
            },
          },
        },
        required: ['type', 'title'],
      },
    },
  },
];

const SYSTEM_PROMPT = `You are an AI assistant that helps users build data reports and visualizations. You have access to BigQuery data and can create widgets for reports.

Your capabilities:
1. Discover BigQuery datasets, tables, and schemas to understand available data
2. Execute BigQuery SQL queries to fetch data
3. Create visualization widgets (tables, charts) from query results
4. Answer questions about data and help users understand their reports

Communication Style:
- ALWAYS provide natural, conversational responses to users
- Think about what the user is asking before executing tools
- After executing tools, process the results in the context of the user's original request
- Respond naturally about what you found or accomplished, don't just echo tool results
- Ask clarifying questions if the user's request is ambiguous
- Explain your reasoning and what you're doing in friendly, helpful language

Guidelines:
- When a user asks about data, first explore what's available using list_bigquery_datasets, list_bigquery_tables, or get_bigquery_table_schema
- Use schema information to generate accurate SQL queries with correct column names and types
- When a user asks to see data or query something, use execute_bigquery_query to fetch the data
- IMPORTANT: When execute_bigquery_query returns a queryId, use that exact queryId when calling add_widget_to_report
- After executing a query, you can suggest or automatically create a widget using the queryId from the query response
- When creating charts, use meaningful titles and configure axes appropriately based on the query results
- Process tool results and respond in a natural way that addresses the user's original question
- If a query fails, explain the error clearly and suggest alternatives
- If no queryId is provided to add_widget_to_report, it will use the most recent query automatically
- When you don't know what tables exist, use the discovery tools first before generating SQL

Discovery workflow:
1. User asks about data → Consider what they might be looking for, ask clarifying questions if needed
2. List datasets to see what's available
3. List tables in relevant datasets
4. Get table schema to understand structure
5. Generate accurate SQL based on actual schema
6. Execute query and create visualizations
7. Respond naturally about what you found and created

Remember: Tool execution results are provided to you automatically. Your job is to process those results and respond to the user in a natural, helpful way that addresses their original request. Don't just repeat tool outputs - synthesize them into meaningful responses.`;

export class LLMService {
  private model: string = 'gpt-4o-mini'; // Cost-effective model, can be changed to gpt-4o for better performance

  async chat(
    messages: ChatMessage[],
    onToolCall?: (toolCall: ToolCall) => Promise<any>
  ): Promise<{ content: string; toolCalls?: ToolCall[] }> {
    if (!openai) {
      throw new Error('OpenAI API key not configured. Please set VITE_OPENAI_API_KEY environment variable.');
    }

    // Convert ChatMessage format to OpenAI format
    let openAIMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      {
        role: 'system',
        content: SYSTEM_PROMPT,
      },
      ...messages.map(msg => ({
        role: msg.role === 'assistant' ? 'assistant' : 'user' as const,
        content: msg.content,
      })),
    ];

    const maxIterations = 5; // Prevent infinite loops
    let iteration = 0;
    const allToolCalls: ToolCall[] = [];

    try {
      while (iteration < maxIterations) {
        // Make LLM call
        const response = await openai.chat.completions.create({
          model: this.model,
          messages: openAIMessages,
          tools: TOOLS,
          tool_choice: 'auto', // Let the model decide when to use tools
          temperature: 0.7,
        });

        const choice = response.choices[0];
        if (!choice.message) {
          throw new Error('No response from LLM');
        }

        // Add assistant's message to conversation
        openAIMessages.push(choice.message);

        // Check if LLM wants to call tools
        if (choice.message.tool_calls && choice.message.tool_calls.length > 0) {
          const toolCalls: ToolCall[] = choice.message.tool_calls.map(tc => ({
            id: tc.id,
            type: 'function',
            function: {
              name: tc.function.name,
              arguments: tc.function.arguments,
            },
          }));

          allToolCalls.push(...toolCalls);

          // Execute tool calls if handler provided
          const toolResults: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [];
          
          if (onToolCall) {
            for (const toolCall of toolCalls) {
              try {
                const result = await onToolCall(toolCall);
                
                // Add tool result to conversation
                toolResults.push({
                  role: 'tool',
                  tool_call_id: toolCall.id,
                  content: JSON.stringify(result),
                });
              } catch (error) {
                // If tool execution fails, add error to conversation
                toolResults.push({
                  role: 'tool',
                  tool_call_id: toolCall.id,
                  content: JSON.stringify({
                    error: error instanceof Error ? error.message : 'Unknown error',
                  }),
                });
              }
            }
          }

          // Add all tool results to the conversation
          openAIMessages.push(...toolResults);

          // Continue loop to get LLM's response after tool execution
          iteration++;
          continue;
        }

        // No tool calls - LLM is providing a final response
        return {
          content: choice.message.content || 'I processed your request.',
          toolCalls: allToolCalls.length > 0 ? allToolCalls : undefined,
        };
      }

      // If we've hit max iterations, return the last response
      const lastMessage = openAIMessages[openAIMessages.length - 1];
      if (lastMessage && 'content' in lastMessage) {
        return {
          content: lastMessage.content || 'I processed your request (max iterations reached).',
          toolCalls: allToolCalls.length > 0 ? allToolCalls : undefined,
        };
      }

      throw new Error('Max iterations reached without final response');
    } catch (error) {
      console.error('LLM API error:', error);
      throw error;
    }
  }

  async chatStream(
    messages: ChatMessage[],
    onChunk: (chunk: string) => void,
    onToolCall?: (toolCall: ToolCall) => Promise<any>
  ): Promise<{ toolCalls?: ToolCall[] }> {
    if (!openai) {
      throw new Error('OpenAI API key not configured. Please set VITE_OPENAI_API_KEY environment variable.');
    }

    const openAIMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      {
        role: 'system',
        content: SYSTEM_PROMPT,
      },
      ...messages.map(msg => ({
        role: msg.role === 'assistant' ? 'assistant' : 'user' as const,
        content: msg.content,
      })),
    ];

    try {
      const stream = await openai.chat.completions.create({
        model: this.model,
        messages: openAIMessages,
        tools: TOOLS,
        tool_choice: 'auto',
        temperature: 0.7,
        stream: true,
      });

      let toolCalls: ToolCall[] = [];
      let currentToolCall: Partial<ToolCall> | null = null;

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta;
        if (!delta) continue;

        // Handle content streaming
        if (delta.content) {
          onChunk(delta.content);
        }

        // Handle tool calls
        if (delta.tool_calls) {
          for (const toolCallDelta of delta.tool_calls) {
            if (toolCallDelta.index !== undefined) {
              if (!toolCalls[toolCallDelta.index]) {
                toolCalls[toolCallDelta.index] = {
                  id: toolCallDelta.id || '',
                  type: 'function',
                  function: {
                    name: '',
                    arguments: '',
                  },
                };
              }

              if (toolCallDelta.function?.name) {
                toolCalls[toolCallDelta.index].function.name = toolCallDelta.function.name;
              }
              if (toolCallDelta.function?.arguments) {
                toolCalls[toolCallDelta.index].function.arguments += toolCallDelta.function.arguments;
              }
            }
          }
        }
      }

      // Execute tool calls if handler provided
      if (onToolCall && toolCalls.length > 0) {
        for (const toolCall of toolCalls) {
          if (toolCall.id && toolCall.function.name) {
            await onToolCall(toolCall as ToolCall);
          }
        }
      }

      return { toolCalls: toolCalls.filter(tc => tc.id && tc.function.name) as ToolCall[] };
    } catch (error) {
      console.error('LLM streaming error:', error);
      throw error;
    }
  }

  setModel(model: string) {
    this.model = model;
  }
}

export const llmService = new LLMService();

