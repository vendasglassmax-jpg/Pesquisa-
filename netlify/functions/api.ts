import { connectLambda } from '@netlify/blobs';
import serverless from 'serverless-http';
import { createApiApp } from '../../src/server/api.ts';

const app = createApiApp();
const serverlessHandler = serverless(app);

export const handler = async (event: unknown, context: unknown) => {
  try {
    connectLambda(event as Parameters<typeof connectLambda>[0]);
  } catch {
    // Ignore when not invoked with Netlify Lambda event envelope
  }
  return serverlessHandler(
    event as Record<string, unknown>,
    context as Record<string, unknown>
  );
};
