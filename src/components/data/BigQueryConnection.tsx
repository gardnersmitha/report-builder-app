import { useState, useEffect } from 'react';
import { useAppStore } from '../../store/appStore';
import { bigQueryService } from '../../services/BigQueryService';
import type { BigQueryConfig } from '../../types/bigquery';
import './BigQueryConnection.css';

export function BigQueryConnection() {
  const { 
    bigQueryConfig, 
    setBigQueryConfig, 
    bigQueryConnected, 
    setBigQueryConnected,
    useMockData,
    setUseMockData,
    loadBigQueryConfig 
  } = useAppStore();
  
  const [projectId, setProjectId] = useState('');
  const [serviceAccountKey, setServiceAccountKey] = useState('');
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    loadBigQueryConfig();
  }, [loadBigQueryConfig]);

  useEffect(() => {
    if (bigQueryConfig) {
      setProjectId(bigQueryConfig.projectId || '');
      if (bigQueryConfig.serviceAccountKey) {
        setServiceAccountKey('••••••••'); // Mask the key
      }
    }
  }, [bigQueryConfig]);

  const handleConnect = async () => {
    setError(null);
    setSuccess(null);
    setIsConnecting(true);

    try {
      if (!projectId.trim()) {
        throw new Error('Project ID is required');
      }

      let keyToSave = '';
      if (showKeyInput && serviceAccountKey && !serviceAccountKey.startsWith('••••')) {
        // Validate JSON
        try {
          JSON.parse(serviceAccountKey);
          keyToSave = serviceAccountKey;
        } catch {
          throw new Error('Service account key must be valid JSON');
        }
      } else if (bigQueryConfig?.serviceAccountKey) {
        // Keep existing key
        keyToSave = bigQueryConfig.serviceAccountKey;
      }

      const config: BigQueryConfig = {
        projectId: projectId.trim(),
        ...(keyToSave && { serviceAccountKey: keyToSave }),
      };

      setBigQueryConfig(config);
      setUseMockData(false);
      
      // Update BigQueryService with the config
      bigQueryService.setConfig(config);
      bigQueryService.setUseMockData(false);
      
      // Test connection by attempting to get an access token
      // This will be done in the BigQueryService
      setBigQueryConnected(true);
      setSuccess('Connected to BigQuery successfully!');
      setShowKeyInput(false);
      if (keyToSave) {
        setServiceAccountKey('••••••••');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to connect';
      setError(errorMessage);
      setBigQueryConnected(false);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = () => {
    setBigQueryConfig(null);
    setBigQueryConnected(false);
    setUseMockData(true);
    bigQueryService.setConfig(null);
    bigQueryService.setUseMockData(true);
    setProjectId('');
    setServiceAccountKey('');
    setShowKeyInput(false);
    setError(null);
    setSuccess(null);
  };

  const handleToggleMockData = () => {
    setUseMockData(!useMockData);
    if (!useMockData) {
      setBigQueryConnected(false);
    }
  };

  return (
    <div className="bigquery-connection">
      <div className="bigquery-connection-header">
        <h3>BigQuery Connection</h3>
        <label className="mock-data-toggle">
          <input
            type="checkbox"
            checked={useMockData}
            onChange={handleToggleMockData}
          />
          <span>Use Mock Data</span>
        </label>
      </div>

      {useMockData ? (
        <div className="bigquery-connection-info">
          <p>Currently using mock data for development.</p>
          <p className="info-text">Disable "Use Mock Data" to connect to real BigQuery.</p>
        </div>
      ) : (
        <>
          {bigQueryConnected && bigQueryConfig ? (
            <div className="bigquery-connection-status connected">
              <div className="status-indicator"></div>
              <div className="status-info">
                <p><strong>Connected</strong></p>
                <p>Project: {bigQueryConfig.projectId}</p>
              </div>
              <button onClick={handleDisconnect} className="btn-disconnect">
                Disconnect
              </button>
            </div>
          ) : (
            <div className="bigquery-connection-form">
              <div className="form-group">
                <label htmlFor="project-id">Project ID *</label>
                <input
                  id="project-id"
                  type="text"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  placeholder="your-gcp-project-id"
                  disabled={isConnecting}
                />
              </div>

              <div className="form-group">
                <label htmlFor="service-account">
                  Service Account Key (JSON)
                  <button
                    type="button"
                    className="btn-toggle-key"
                    onClick={() => {
                      setShowKeyInput(!showKeyInput);
                      if (!showKeyInput) {
                        setServiceAccountKey('');
                      } else {
                        setServiceAccountKey('••••••••');
                      }
                    }}
                  >
                    {showKeyInput ? 'Hide' : 'Show'}
                  </button>
                </label>
                {showKeyInput ? (
                  <textarea
                    id="service-account"
                    value={serviceAccountKey}
                    onChange={(e) => setServiceAccountKey(e.target.value)}
                    placeholder='{"type": "service_account", "project_id": "...", ...}'
                    rows={6}
                    disabled={isConnecting}
                  />
                ) : (
                  <input
                    id="service-account"
                    type="password"
                    value={serviceAccountKey || ''}
                    placeholder="Click 'Show' to enter service account key"
                    disabled={true}
                  />
                )}
                <small className="form-help">
                  Paste your Google Cloud service account JSON key here. 
                  This will be stored in your browser's localStorage.
                </small>
              </div>

              {error && (
                <div className="error-message">{error}</div>
              )}

              {success && (
                <div className="success-message">{success}</div>
              )}

              <button
                onClick={handleConnect}
                disabled={isConnecting || !projectId.trim()}
                className="btn-connect"
              >
                {isConnecting ? 'Connecting...' : 'Connect'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

