export type Fact = string | number | boolean | null;
export type CentreRecord = {
  id: string; code: string; name: string; district: string;
  typology: 'T1' | 'T2' | 'Unknown'; originalUse: string; designation: string;
  assessedAt: string | null; submittedAt: string | null;
  lat: number | null; lon: number | null; source: string;
  sourceRecordId: string; sourceHash?: string; sourceValidation: string;
  visitCount: number; photoUrl?: string | null; notes: string;
  facts: Record<string, Fact>; dataIssues: string[];
};
