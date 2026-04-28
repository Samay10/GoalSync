import React, { useEffect, useState } from 'react';
import { invoke } from '@forge/bridge'; // Import the bridge module for invoking backend functions

function GoalSyncApp() {
  // State to hold the data fetched from the backend and UI status
  const [goalData, setGoalData] = useState(null);
  const [status, setStatus] = useState('idle'); // 'idle' | 'loading' | 'success' | 'error'
  const [errorMsg, setErrorMsg] = useState('');

  // Fetch data from the backend resolver when the component mounts
  useEffect(() => {
    const fetchGoalData = async () => {
      setStatus('loading');
      try {
        // Use invoke to call the backend resolver function 'fetchGoalData'
        const data = await invoke('fetchGoalData');
        // basic validation of expected shape
        if (!data || typeof data.goalName !== 'string') {
          throw new Error('Invalid data from backend');
        }
        setGoalData(data); // Update state with the fetched data
        setStatus('success');
      } catch (error) {
        console.error('Error fetching goal data:', error);
        setErrorMsg(error?.message || 'Unknown error');
        setStatus('error');
      }
    };

    fetchGoalData();
  }, []);

  return (
    <div style={{ padding: '12px', fontFamily: 'Arial, sans-serif', maxWidth: 520 }}>
      <h1 style={{ marginBottom: 6 }}>GoalSync Panel</h1>

      {status === 'loading' && (
        <div aria-live="polite">
          <p>Loading goal information…</p>
        </div>
      )}

      {status === 'error' && (
        <div role="alert" style={{ color: '#c00' }}>
          <p>Failed to load goal data: {errorMsg}</p>
          <p>
            <button onClick={() => { setStatus('idle'); setErrorMsg(''); (async () => { setStatus('loading'); try { const data = await invoke('fetchGoalData'); if (!data || typeof data.goalName !== 'string') throw new Error('Invalid data from backend'); setGoalData(data); setStatus('success'); } catch (e) { setErrorMsg(e?.message || 'Unknown error'); setStatus('error'); } })(); }}>
              Retry
            </button>
          </p>
        </div>
      )}

      {status === 'success' && goalData && (
        <>
          <h2 style={{ marginTop: 8 }}>Goal: {goalData.goalName}</h2>
          <p>Progress: {goalData.progress}</p>
          <h3>Labels:</h3>
          <ul>
            {Array.isArray(goalData.labels) && goalData.labels.length > 0 ? (
              goalData.labels.map((label, index) => <li key={index}>{label}</li>)
            ) : (
              <li style={{ color: '#666' }}>No labels available for this goal.</li>
            )}
          </ul>
        </>
      )}

      {status === 'idle' && (
        <div>
          <p>Initializing…</p>
        </div>
      )}
    </div>
  );
}

export default GoalSyncApp;
