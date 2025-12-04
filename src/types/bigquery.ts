export interface BigQueryConfig {
  projectId: string;
  serviceAccountKey?: string; // JSON string of service account key
  useApplicationDefaultCredentials?: boolean;
}

export interface BigQueryConnectionStatus {
  connected: boolean;
  projectId?: string;
  error?: string;
}




