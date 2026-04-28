import React, { useEffect, useState } from 'react';
import { invoke } from '@forge/bridge'; // Import the bridge module for invoking backend functions

function GoalSyncApp() {
  // UI state: loading, error, empty, and data
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [goalData, setGoalData] = useState(null);

  useEffect(() => {
    let mounted = true;
    const fetchGoalData = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await invoke('fetchGoalData');
        if (!mounted) return;

        // Normalize data and handle missing fields explicitly
        const normalized = {
          goalName: data?.goalName || null,
          progress: data?.progress || null,
          labels: Array.isArray(data?.labels) ? data.labels : [],
          mlPrediction: data?.mlPrediction || null,
        };

        setGoalData(normalized);
      } catch (err) {
        console.error('Error fetching goal data:', err);
        if (!mounted) return;
        setError({ message: 'Failed to load goal data.' });
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchGoalData();
    return () => {
      mounted = false;
    };
  }, []);

  // Render variants for loading / error / empty / success
  return (
    <div style={{ padding: '12px', fontFamily: 'Arial, sans-serif' }}>
      <h1>GoalSync Panel</h1>

      {loading && (
        <div aria-busy="true" aria-live="polite">
          <p>Loading goal information…</p>
        </div>
      )}

      {error && !loading && (
        <div role="alert" style={{ color: '#b00020' }}>
          <p>{error.message}</p>
          <button onClick={() => {
            // simple retry: re-run effect by toggling a state (quick workaround)
            setLoading(true);
            setError(null);
            invoke('fetchGoalData').then((d) => setGoalData(d)).catch((e) => setError({ message: 'Retry failed.' })).finally(() => setLoading(false));
          }}>Retry</button>
        </div>
      )}

      {!loading && !error && (!goalData || !goalData.goalName) && (
        <div>
          <h2>No goal found</h2>
          <p>This issue doesn't have a Goal configured yet.</p>
          <ul>
            <li>Action: Add a goal in the issue fields.</li>
            <li>Tip: Use the custom field labeled "Goal" to link progress.</li>
          </ul>
        </div>
      )}

      {!loading && !error && goalData && goalData.goalName && (
        <section>
          <h2>Goal: {goalData.goalName}</h2>
          <p>Progress: {goalData.progress ?? 'N/A'}</p>
          <h3>Labels:</h3>
          <ul>
            {goalData.labels.length > 0 ? (
              goalData.labels.map((label, index) => <li key={index}>{label}</li>)
            ) : (
              <li>No labels available</li>
            )}

          </ul>
          {goalData.mlPrediction && (
            <p>ML Status: <strong>{goalData.mlPrediction}</strong></p>
          )}
        </section>
      )}
    </div>
  );
}

export default GoalSyncApp;
