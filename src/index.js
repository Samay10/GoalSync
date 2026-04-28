import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';

const resolver = new Resolver();

// Lightweight JS-based heuristic instead of running an external Python ML script.
// This is safe to run in Forge and avoids child processes which aren't supported.
const computeMLPrediction = (input) => {
  const progress = Number(input.progress) || 0;
  const isDelayed = Number(input.isDelayed) ? 1 : 0;
  // Simple rule: if progress < 30% or a 'Delayed' label exists => At Risk
  const prediction = progress < 30 || isDelayed === 1 ? 1 : 0;
  return { prediction };
};

resolver.define('fetchGoalData', async (req) => {
  const issueKey = req.context?.extension?.issue?.key;
  console.log('Fetching data for issue:', issueKey);

  if (!issueKey) {
    console.warn('No issue key present in request context.');
    return { goalName: 'No issue context', progress: '0%', labels: [], mlPrediction: 'N/A' };
  }

  try {
    const res = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}?fields=customfield_12345,customfield_67890,labels`);
    console.log('Jira API Response status:', res.status);

    if (!res.ok) {
      console.warn(`Failed to fetch data for issue ${issueKey}: ${res.status}`);
      return { goalName: 'Error', progress: '0%', labels: [], mlPrediction: 'Error' };
    }

    const data = await res.json();
    console.log('Fetched Data:', data);

    const goalName = data.fields?.customfield_12345 || 'No Goal Set';
    const progress = data.fields?.customfield_67890 || '0';
    const labels = data.fields?.labels || [];

    const mlInput = {
      progress: Number(progress),
      isDelayed: labels.includes('Delayed') ? 1 : 0,
    };

    const mlResult = computeMLPrediction(mlInput);
    console.log('ML Prediction:', mlResult);

    return {
      goalName,
      progress: `${progress}%`,
      labels,
      mlPrediction: mlResult.prediction === 1 ? 'At Risk' : 'On Track',
    };
  } catch (error) {
    console.error(`Error fetching goal data for issue ${issueKey}:`, error);
    return { goalName: 'Error', progress: '0%', labels: [], mlPrediction: 'Error' };
  }
});

export const handler = resolver.getDefinitions();
