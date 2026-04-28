import React, { useEffect, useState } from 'react';
import { invoke } from '@forge/bridge'; // Import the bridge module for invoking backend functions

function GoalSyncApp() {
  // State to hold the data fetched from the backend
  const [goalData, setGoalData] = useState({
    goalName: 'Loading...',
    progress: '0%',
    labels: [],
    mlPrediction: 'Unknown',
  });

  const [featureFlags, setFeatureFlags] = useState({ landing: false });

  // Fetch data from the backend resolver when the component mounts
  useEffect(() => {
    const init = async () => {
      try {
        // Fetch feature flags first
        const flags = await invoke('fetchFeatureFlags');
        setFeatureFlags(flags || { landing: false });

        // Use invoke to call the backend resolver function 'fetchGoalData'
        const data = await invoke('fetchGoalData');
        setGoalData(data); // Update state with the fetched data

        // Emit tracking event for panel open
        if (flags && flags.landing) {
          // invoke tracking resolver to record the view
          await invoke('trackEvent', { action: 'landing_panel_view', meta: { issue: data.issueKey || null } });
        }
      } catch (error) {
        console.error('Error initializing GoalSyncApp:', error);
        setGoalData({
          goalName: 'Error',
          progress: 'N/A',
          labels: ['Failed to load data'],
          mlPrediction: 'Error',
        });
      }
    };

    init();
  }, []);

  const handleTakeAction = async () => {
    try {
      const res = await invoke('createLandingAction', { action: 'remediate', note: 'User clicked remediate' });
      // Track the action
      await invoke('trackEvent', { action: 'landing_action_click', meta: { result: res && res.status } });
      // Optionally refresh data
      const updated = await invoke('fetchGoalData');
      setGoalData(updated);
    } catch (err) {
      console.error('Action failed:', err);
      await invoke('trackEvent', { action: 'landing_action_failed', meta: { error: String(err) } });
    }
  };

  return (
    <div style={{ padding: '10px', fontFamily: 'Arial, sans-serif' }}>
      <h1>GoalSync Panel</h1>
      <h2>Goal: {goalData.goalName}</h2>
      <p>Progress: {goalData.progress}</p>
      <p>Prediction: {goalData.mlPrediction}</p>
      <h3>Labels:</h3>
      <ul>
        {goalData.labels.length > 0 ? (
          goalData.labels.map((label, index) => <li key={index}>{label}</li>)
        ) : (
          <li>No labels available</li>
        )}
      </ul>

      {featureFlags.landing ? (
        <div style={{ marginTop: '12px' }}>
          <button onClick={handleTakeAction}>Take Recommended Action</button>
        </div>
      ) : (
        <div style={{ marginTop: '12px', color: '#666' }}>
          Landing features are not enabled for your account.
        </div>
      )}
    </div>
  );
}

export default GoalSyncApp;
