import { validateRules, type Rules } from './aca-engine';
import type { CentreRecord } from './aca-types';

export type StaticSnapshot = {
  schemaVersion: 1;
  sourceDate: string;
  publishedAt: string;
  sourceLabel: string;
  programmeCentreCount: number;
  records: CentreRecord[];
  rules: Rules;
};

/** Works at a repository Pages path, a custom domain, or the local preview. */
export function assetPath(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`;
}

export async function loadSnapshot(): Promise<StaticSnapshot> {
  const response = await fetch(assetPath('data/snapshot.json'), { cache: 'no-cache' });
  if (!response.ok) throw new Error('The published assessment data could not be loaded. Please try again.');
  const snapshot = await response.json() as StaticSnapshot;
  if (snapshot.schemaVersion !== 1 || !Array.isArray(snapshot.records) || !snapshot.sourceDate || !snapshot.publishedAt) {
    throw new Error('The published data file has an unsupported format.');
  }
  if (validateRules(snapshot.rules).length) throw new Error('The published assessment rules could not be read.');
  return snapshot;
}
