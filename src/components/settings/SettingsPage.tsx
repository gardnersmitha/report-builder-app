import { BigQueryConnection } from '../data/BigQueryConnection';
import { Panel } from '../layout/Panel';
import './SettingsPage.css';

export function SettingsPage() {
  return (
    <Panel title="Settings" className="settings-page">
      <div className="settings-content">
        <section className="settings-section">
          <h3>BigQuery Connection</h3>
          <p className="settings-description">
            Configure your Google Cloud BigQuery connection to query real data.
          </p>
          <BigQueryConnection />
        </section>
      </div>
    </Panel>
  );
}




