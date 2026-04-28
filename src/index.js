import { Resolver } from '@forge/bridge';
import api, { route } from '@forge/api';
import { execFile } from 'child_process';
import path from 'path';

const resolver = new Resolver();

// Helper: emit structured telemetry via console (Forge captures logs)
const emitTelemetry = (event, payload = {}) => {
  try {
    // Keep telemetry payload small and JSON-serializable
    const out = { ts: new Date().toISOString(), event, payload };
    console.log(JSON.stringify({ telemetry: out }));
  } catch (e) {
    // Ensure telemetry failures never crash the resolver
    console.warn('Telemetry emit failed', e && e.message);
  }
};

// Helper function to call the ML model
const runMLModel = (inputData) => {
  return new Promise((resolve, reject) => {
    // Correct ML script filename
    const scriptPath = path.join(__dirname, 'ml', 'issueDExt.py'); // Path to the ML model script
    const child = execFile('python', [scriptPath], { input: JSON.stringify(inputData) }, (error, stdout, stderr) => {
      if (error) {
        console.error('Error executing ML script:', error);
        emitTelemetry('landing.ml_error', { message: (stderr || error.message).toString() });
        reject(stderr || error.message);
      } else {
        try {
          resolve(JSON.parse(stdout));
        } catch (e) {
          emitTelemetry('landing.ml_error', { message: 'invalid_ml_output', raw: stdout });
          reject(e.message || 'invalid ML output');
        }
      }
    });
  });
};

// Define the resolver to fetch goal data from Jira and run ML predictions
resolver.define('fetchGoalData', async (req) => {
  const issueKey = req && req.context && req.context.extension && req.context.extension.issue && req.context.extension.issue.key;
  console.log('fetchGoalData called for issue:', issueKey);

  // Telemetry for incoming request
  emitTelemetry('landing.fetch.request', { issueKey, payload: req.payload || {} });

  try {
    if (!issueKey) {
      emitTelemetry('landing.fetch.error', { reason: 'missing_issue_key' });
      return { error: 'missing_issue_key' };
    }

    // Make an API call to Jira to fetch custom goal-related fields (goal name, progress, and labels)
    const res = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}?fields=customfield_12345,customfield_67890,labels`);
    console.log('Jira API Response status:', res && res.status);

    if (!res.ok) {
      console.warn(`Failed to fetch data for issue ${issueKey}: ${res.status}`);
      emitTelemetry('landing.fetch.error', { issueKey, status: res.status });
      return { goalName: 'Error', progress: '0%', labels: [], mlPrediction: 'Error' };
    }

    // Parse the response to JSON
    const data = await res.json();
    console.log('Fetched Data keys:', data && Object.keys(data || {}));

    // Extract the goal-related fields and validate
    const rawGoalName = data && data.fields && data.fields.customfield_12345;
    const rawProgress = data && data.fields && data.fields.customfield_67890;
    const labels = (data && data.fields && data.fields.labels) || [];

    const goalName = typeof rawGoalName === 'string' ? rawGoalName.trim() : '';
    // progress may be stored as string or number in Jira custom field
    const progressNum = Number(rawProgress || 0);

    // Business rules validation
    const validationErrors = [];
    if (!goalName) validationErrors.push('goalName_missing');
    if (Number.isNaN(progressNum)) validationErrors.push('progress_not_number');
    if (!Number.isNaN(progressNum) && (progressNum < 0 || progressNum > 100)) validationErrors.push('progress_out_of_range');

    if (validationErrors.length) {
      emitTelemetry('landing.fetch.validation_error', { issueKey, errors: validationErrors });
      return { error: 'validation_failed', details: validationErrors };
    }

    // Prepare input for ML model
    const mlInput = {
      progress: Math.round(progressNum), // Ensure integer
      isDelayed: labels.includes('Delayed') ? 1 : 0,
    };

    // Allow caller to disable ML prediction via payload (backwards compatible; default = true)
    const includeML = req && req.payload && (req.payload.includeML === false ? false : true);
    let mlPredictionLabel = 'Unavailable';
    if (includeML) {
      try {
        const mlResult = await runMLModel(mlInput);
        console.log('ML Prediction:', mlResult);
        mlPredictionLabel = mlResult && mlResult.prediction === 1 ? 'At Risk' : 'On Track';
        emitTelemetry('landing.fetch.ml_success', { issueKey, mlInput, mlPrediction: mlPredictionLabel });
      } catch (mlErr) {
        // ML failure should not block the response; emit telemetry and continue
        emitTelemetry('landing.fetch.ml_failure', { issueKey, message: (mlErr && mlErr.toString()) || 'ml_error' });
        mlPredictionLabel = 'Error';
      }
    }

    // Return the goal data along with the ML prediction
    const response = {
      goalName,
      progress: `${Math.round(progressNum)}%`,
      labels,
      mlPrediction: mlPredictionLabel,
      includeML,
    };

    emitTelemetry('landing.fetch.success', { issueKey, includeML });
    return response;
  } catch (error) {
    console.error(`Error fetching goal data for issue ${issueKey}:`, error);
    emitTelemetry('landing.fetch.exception', { issueKey, message: (error && error.toString()) || 'unknown_error' });
    return { goalName: 'Error', progress: '0%', labels: [], mlPrediction: 'Error' };
  }
});

// Export the resolver definitions, which will be used by Forge for the panel behavior
export const handler = resolver.getDefinitions();
