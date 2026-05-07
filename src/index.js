import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';

const resolver = new Resolver();

const DEFAULT_GOAL_DATA = {
  goalName: 'No Goal Set',
  progress: '0%',
  labels: [],
  mlPrediction: 'On Track',
};

const normalizeProgress = (rawProgress) => {
  const numericProgress = Number.parseInt(rawProgress, 10);

  if (Number.isNaN(numericProgress)) {
    return 0;
  }

  return Math.min(Math.max(numericProgress, 0), 100);
};

const normalizeLabels = (rawLabels) => {
  if (!Array.isArray(rawLabels)) {
    return [];
  }

  return rawLabels.filter((label) => typeof label === 'string' && label.trim().length > 0);
};

const normalizeGoalName = (rawGoalName) => {
  if (typeof rawGoalName === 'string' && rawGoalName.trim().length > 0) {
    return rawGoalName;
  }

  if (rawGoalName && typeof rawGoalName === 'object' && typeof rawGoalName.value === 'string') {
    return rawGoalName.value;
  }

  return DEFAULT_GOAL_DATA.goalName;
};

const predictGoalRisk = ({ progress, labels }) => {
  const normalizedLabels = labels.map((label) => label.toLowerCase());

  if (normalizedLabels.includes('delayed') || normalizedLabels.includes('blocked') || progress < 50) {
    return 'At Risk';
  }

  return 'On Track';
};

const getIssueKey = (req) => req?.context?.extension?.issue?.key;

resolver.define('fetchGoalData', async (req) => {
  const issueKey = getIssueKey(req);

  if (!issueKey) {
    console.warn('Cannot fetch goal data: missing issue key in Forge context');
    return DEFAULT_GOAL_DATA;
  }

  try {
    const res = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}?fields=customfield_12345,customfield_67890,labels`);

    if (!res.ok) {
      console.warn(`Failed to fetch data for issue ${issueKey}: ${res.status}`);
      return {
        ...DEFAULT_GOAL_DATA,
        goalName: 'Unavailable',
        mlPrediction: 'Unavailable',
      };
    }

    const data = await res.json();
    const fields = data?.fields || {};
    const labels = normalizeLabels(fields.labels);
    const progress = normalizeProgress(fields.customfield_67890);

    return {
      goalName: normalizeGoalName(fields.customfield_12345),
      progress: `${progress}%`,
      labels,
      mlPrediction: predictGoalRisk({ progress, labels }),
    };
  } catch (error) {
    console.error(`Error fetching goal data for issue ${issueKey}:`, error);
    return {
      ...DEFAULT_GOAL_DATA,
      goalName: 'Unavailable',
      mlPrediction: 'Unavailable',
    };
  }
});

export const handler = resolver.getDefinitions();
