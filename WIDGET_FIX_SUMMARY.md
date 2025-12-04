# Widget Data Display Fix Summary

## Problem Identified

Widgets were being created but displaying as blank because the `queryId` in the widget didn't match any query in the queries array.

### Root Cause

1. **Query ID Mismatch**: When `execute_bigquery_query` was called, a query ID was generated internally but not returned to the LLM
2. **Widget Creation**: When `add_widget_to_report` was called, if no `queryId` was provided, it would:
   - Try to use `activeQuery?.id` (could work)
   - Fall back to generating a NEW query ID: `query-${Date.now()}` (WRONG!)
3. **Result**: Widget created with a queryId that doesn't exist → `ReportWidget` can't find the query → shows empty

## Fixes Implemented

### 1. Return Query ID from execute_bigquery_query ✅

**File**: `src/hooks/useChat.ts`

**Change**: Now returns the actual `queryId` that was used/created:
```typescript
return {
  success: true,
  queryId: actualQueryId, // NEW: Return the actual query ID
  rowCount: result.rowCount,
  columns: result.columns,
  message: `Query returned ${result.rowCount} rows. Use queryId "${actualQueryId}" when creating widgets.`,
};
```

**How it works**:
- After `executeQuery` completes, gets the `activeQuery` from the store
- Uses that query's ID (which was set by `executeQuery`)
- Returns it to the LLM so it knows what queryId to use

### 2. Remove Fallback Query ID Generation ✅

**File**: `src/hooks/useChat.ts`

**Change**: Removed the dangerous fallback that generated new query IDs:
```typescript
// BEFORE (WRONG):
queryId: widgetQueryId || `query-${Date.now()}`

// AFTER (CORRECT):
queryId: widgetQueryId // Use verified queryId only
```

**Added validation**:
- Verifies the query exists in the queries array before creating widget
- Throws error if queryId doesn't exist (prevents silent failures)

### 3. Update System Prompt ✅

**File**: `src/services/LLMService.ts`

**Change**: Added explicit instructions:
- "IMPORTANT: When execute_bigquery_query returns a queryId, use that exact queryId when calling add_widget_to_report"
- "After executing a query, you can suggest or automatically create a widget using the queryId from the query response"

### 4. Update Tool Description ✅

**File**: `src/services/LLMService.ts`

**Change**: Updated `execute_bigquery_query` description:
- "Returns a queryId that you should use when creating widgets with add_widget_to_report"
- Clarifies that queryId is generated and returned if not provided

## How It Works Now

### Flow 1: Agent Provides Query ID

```
1. Agent: execute_bigquery_query(sql, queryId="my-query")
2. System: Executes query, stores with id="my-query"
3. System: Returns { queryId: "my-query", ... }
4. Agent: add_widget_to_report(queryId="my-query")
5. System: Verifies query exists, creates widget
6. Widget: Finds query by id="my-query", displays data ✅
```

### Flow 2: Agent Doesn't Provide Query ID (Most Common)

```
1. Agent: execute_bigquery_query(sql) // No queryId
2. System: Generates id="query-1234567890"
3. System: Stores query with that ID
4. System: Returns { queryId: "query-1234567890", ... }
5. Agent: add_widget_to_report(queryId="query-1234567890") // Uses returned ID
6. System: Verifies query exists, creates widget
7. Widget: Finds query by id="query-1234567890", displays data ✅
```

### Flow 3: Agent Doesn't Provide Query ID to Widget (Fallback)

```
1. Agent: execute_bigquery_query(sql)
2. System: Returns { queryId: "query-1234567890", ... }
3. Agent: add_widget_to_report() // No queryId provided
4. System: Uses activeQuery?.id (which is "query-1234567890")
5. System: Verifies query exists, creates widget
6. Widget: Finds query, displays data ✅
```

## Testing Checklist

- [ ] Execute a query via agent
- [ ] Verify query appears in Data Preview panel
- [ ] Create a widget (table) via agent
- [ ] Verify widget displays data (not blank)
- [ ] Create a widget (chart) via agent
- [ ] Verify chart displays data correctly
- [ ] Test with multiple queries (verify correct queryId is used)
- [ ] Test error case: try to create widget without query (should error gracefully)

## Files Modified

1. `src/hooks/useChat.ts`
   - Return queryId from execute_bigquery_query
   - Remove fallback queryId generation
   - Add query existence validation

2. `src/services/LLMService.ts`
   - Update system prompt with queryId instructions
   - Update tool description to mention queryId return

## Next Steps (Optional Enhancements)

1. **Better Error Messages**: If widget can't find query, show which queryId was used
2. **Query ID in UI**: Display queryId in widget header for debugging
3. **Auto-link Widgets**: Automatically link widget to most recent query if no queryId provided
4. **Query History**: Show list of available queries when creating widget

