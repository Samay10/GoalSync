import React, { useEffect, useState } from 'react';
import { invoke } from '@forge/bridge';

const DEFAULT_GOAL_DATA = {
  goalName: 'Loading...',
  progress: '0%',
  labels: [],
  mlPrediction: 'Loading...',
};

const ERROR_GOAL_DATA = {
  goalName: 'Unavailable',
  progress: '0%',
  labels: [],
  mlPrediction: 'Unavailable',
};

const normalizeText = (value, fallback) => (typeof value === 'string' && value.trim().length > 0 ? value : fallback);

const normalizeGoalData = (data) => ({
  goalName: normalizeText(data?.goalName, 'No Goal Set'),
  progress: normalizeText(data?.progress, '0%'),
  labels: Array.isArray(data?.labels) ? data.labels : [],
  mlPrediction: normalizeText(data?.mlPrediction, 'Unavailable'),
});

function GoalSyncApp() {
  const [goalData, setGoalData] = useState(DEFAULT_GOAL_DATA);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const fetchGoalData = async () => {
      try {
        const data = await invoke('fetchGoalData');
        if (isMounted) {
          setGoalData(normalizeGoalData(data));
        }
      } catch (error) {
        console.error('Error fetching goal data:', error);
        if (isMounted) {
          setGoalData(ERROR_GOAL_DATA);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchGoalData();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div style={{ padding: '10px', fontFamily: 'Arial, sans-serif' }}>
      <h1>GoalSync Panel</h1>
      <h2>Goal: {goalData.goalName}</h2>
      <p>Progress: {goalData.progress}</p>
      <p>Risk: {goalData.mlPrediction}</p>
      <h3>Labels:</h3>
      <ul>
        {goalData.labels.length > 0 ? (
          goalData.labels.map((label, index) => <li key={`${label}-${index}`}>{label}</li>)
        ) : (
          <li>{isLoading ? 'Loading labels...' : 'No labels available'}</li>
        )}
      </ul>
    </div>
  );
}

export default GoalSyncApp;
