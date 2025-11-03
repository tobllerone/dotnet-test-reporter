import { context, getOctokit } from '@actions/github/lib/github';
import type { ICoverage, IResult } from '../data';
import { log } from './action';

interface IContext {
  owner: string;
  repo: string;
  sha: string;
}

export const createTestStatusCheck = async (
  token: string,
  result: IResult,
  title: string
): Promise<void> => {
  const { owner, repo, sha } = getContext();

  if (!token || !owner || !repo || !sha) {
    log('Failed to create status check - missing required context');
    return;
  }

  const octokit = getOctokit(token);
  const { total, passed, failed, skipped, success } = result;

  const conclusion = success ? 'success' : 'failure';
  const status = 'completed';
  const name = `${title} - Tests`;
  
  const summary = `${passed} passed, ${failed} failed, ${skipped} skipped`;
  const text = failed > 0 
    ? `❌ ${failed} test${failed === 1 ? '' : 's'} failed out of ${total} total`
    : `✅ All ${total} test${total === 1 ? '' : 's'} passed`;

  try {
    log(`Creating test status check: ${name}`);
    await octokit.rest.checks.create({
      owner,
      repo,
      name,
      head_sha: sha,
      status,
      conclusion,
      output: {
        title: `Test Results - ${summary}`,
        summary: text
      }
    });
    log(`Successfully created test status check`);
  } catch (error) {
    log(`Failed to create test status check: ${(error as Error).message}`);
  }
};

export const createCoverageStatusCheck = async (
  token: string,
  coverage: ICoverage,
  threshold: number,
  title: string
): Promise<void> => {
  const { owner, repo, sha } = getContext();

  if (!token || !owner || !repo || !sha) {
    log('Failed to create coverage status check - missing required context');
    return;
  }

  const octokit = getOctokit(token);
  const { totalCoverage, linesCovered, linesTotal, branchesCovered, branchesTotal, success } = coverage;

  const conclusion = success ? 'success' : 'failure';
  const status = 'completed';
  const name = `${title} - Coverage`;
  
  const summary = `${totalCoverage}% coverage (${linesCovered}/${linesTotal} lines, ${branchesCovered}/${branchesTotal} branches)`;
  const text = threshold > 0 
    ? success 
      ? `✅ Coverage ${totalCoverage}% meets threshold of ${threshold}%`
      : `❌ Coverage ${totalCoverage}% below threshold of ${threshold}%`
    : `📊 Coverage: ${totalCoverage}%`;

  try {
    log(`Creating coverage status check: ${name}`);
    await octokit.rest.checks.create({
      owner,
      repo,
      name,
      head_sha: sha,
      status,
      conclusion,
      output: {
        title: `Coverage Results - ${summary}`,
        summary: text
      }
    });
    log(`Successfully created coverage status check`);
  } catch (error) {
    log(`Failed to create coverage status check: ${(error as Error).message}`);
  }
};

const getContext = (): IContext => {
  log(`Reading context for status checks...`);

  const {
    payload: { pull_request, repository, after }
  } = context;

  // For PR events, use the head SHA; for push events, use the after SHA  
  const sha = pull_request?.head?.sha || after || context.sha;
  const [owner, repo] = repository?.full_name?.split('/') || [];

  return { owner, repo, sha };
};