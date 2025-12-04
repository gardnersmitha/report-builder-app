# LLM Integration Setup Guide

## Quick Start

The chat agent now uses OpenAI's GPT models to understand natural language and execute BigQuery queries and create widgets.

### 1. Get an OpenAI API Key

1. Go to [OpenAI Platform](https://platform.openai.com/api-keys)
2. Sign up or log in
3. Create a new API key
4. Copy the key (you won't be able to see it again!)

### 2. Configure the API Key

Create a `.env` file in the root of the project:

```bash
VITE_OPENAI_API_KEY=sk-your-actual-api-key-here
```

**Important:** 
- The `.env` file is already in `.gitignore` and won't be committed
- Never commit your API key to version control
- The API key will be visible in the browser bundle (this is expected for Option 2 architecture)

### 3. Restart the Dev Server

After creating the `.env` file, restart your development server:

```bash
npm run dev
```

## How It Works

### Tool Calling

The LLM has access to two tools:

1. **`execute_bigquery_query`** - Executes SQL queries against BigQuery
   - Parameters: `sql` (required), `queryId` (optional)
   - Returns: Query results with row count and columns

2. **`add_widget_to_report`** - Creates visualization widgets
   - Parameters: `type` (grid/chart), `title`, `chartType` (if chart), `queryId`, `config`
   - Returns: Created widget information

### Example Conversations

**User:** "Show me sales data by month"
- LLM calls `execute_bigquery_query` with appropriate SQL
- Results appear in the data preview panel

**User:** "Add a bar chart of that data"
- LLM calls `add_widget_to_report` with chart configuration
- Widget appears in the report panel

**User:** "Show user analytics and create a pie chart"
- LLM executes query first, then creates widget
- Both actions happen automatically

## Configuration

### Change the Model

Edit `src/services/LLMService.ts`:

```typescript
private model: string = 'gpt-4o-mini'; // Change to 'gpt-4o' for better performance
```

Available models:
- `gpt-4o-mini` - Fast and cost-effective (default)
- `gpt-4o` - More capable, higher cost
- `gpt-4-turbo` - Previous generation
- `gpt-3.5-turbo` - Cheapest option

### Adjust Temperature

In `LLMService.ts`, modify the `temperature` parameter:

```typescript
temperature: 0.7, // Lower = more deterministic, Higher = more creative
```

## Troubleshooting

### "OpenAI API key not configured"

- Make sure you created a `.env` file in the project root
- Check that the variable name is exactly `VITE_OPENAI_API_KEY`
- Restart the dev server after creating/modifying `.env`

### API Errors

- Check your API key is valid
- Ensure you have credits in your OpenAI account
- Check rate limits in OpenAI dashboard

### Tool Calls Not Working

- Verify the tool definitions match your use case
- Check browser console for errors
- Ensure BigQuery service is properly configured

## Security Notes

⚠️ **Important for Option 2 Architecture:**

- API keys are visible in the browser bundle
- Anyone can view your API key in the browser dev tools
- Consider implementing usage limits in OpenAI dashboard
- For production, consider migrating to Option 1 (Backend API Proxy)

## Cost Management

- Monitor usage in [OpenAI Usage Dashboard](https://platform.openai.com/usage)
- Set up usage limits to prevent unexpected charges
- `gpt-4o-mini` is very cost-effective (~$0.15 per 1M input tokens)
- Consider implementing rate limiting for production use

## Next Steps

- Add streaming support for better UX (see `chatStream` method in LLMService)
- Implement conversation memory/context
- Add more tools (e.g., update widget, delete widget)
- Add error recovery and retry logic

