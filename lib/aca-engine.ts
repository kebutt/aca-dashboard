import type { CentreRecord, Fact } from './aca-types';

/** ACA-specific decision rules. Weights, classes and gates are project proposals, not Sphere standards. */
export const FACT_FIELDS = [
  'declaredCapacity', 'coveredArea', 'landArea', 'floodProne', 'drainage', 'structure', 'roof',
  'shelterType', 'material', 'security', 'usableLatrines', 'latrinesSeparated', 'latrinesPrivate',
  'accessibleEntrance', 'accessiblePaths', 'accessibleLatrine', 'disruptsClasses', 'healthMinutes',
  'marketMinutes', 'waterSource', 'waterSourceLocation', 'waterWorking', 'waterDistance',
  'alternativeWaterDistance', 'waterLppd', 'reliableWaterLpd', 'handwashing', 'bathing',
  'yearRoundAccess', 'roadAccess', 'exits', 'lighting', 'femaleStaffAtNight', 'complaints',
  'communications', 'childSpace', 'operationalStatus',
] as const;

export type Rules = {
  version: string; status: 'Draft' | 'Approved'; minCoverage: number;
  weights: Record<string, number>;
  thresholds: { good: number; fair: number; poor: number };
  standards: { coveredAreaPerPerson: number; peoplePerLatrine: number; litresPerPersonPerDay: number; waterDistanceM: number; landAreaPerPerson: number };
  schoolDisruptionScores: { yes: number; no: number; nonSchool: number };
};

export const DEFAULT_RULES: Rules = {
  version: 'ACA-HYBRID-0.1-draft', status: 'Draft', minCoverage: 0.8,
  weights: { A1:20,A2:15,A3:10,A4:10,A5:15,A6:10,A7:10,A8:10,R1:10,R2:20,R3:20,R4:15,R5:10,R6:5,R7:10,R8:10 },
  thresholds: { good:75, fair:50, poor:25 },
  standards: { coveredAreaPerPerson:3.5, peoplePerLatrine:20, litresPerPersonPerDay:15, waterDistanceM:500, landAreaPerPerson:45 },
  schoolDisruptionScores: { yes:0, no:100, nonSchool:100 },
};

export type IndicatorResult = { code:string; label:string; weight:number; score:number|null; applicable:boolean; detail:string; fields:string[] };
export type DimensionResult = { score:number|null; coverage:number; class:number|null; label:string; indicators:IndicatorResult[] };
export type RiskFlag = { code:string; severity:'critical'|'unknown'|'attention'; label:string; detail:string };
export type PriorityAction = { code:string; priority:'Urgent'|'Before use'|'Verify'; title:string; detail:string };
export type CapacityResult = {
  supported:number|null; space:number|null; sanitation:number|null; water:number|null;
  landPotential:number|null; legacyScenario:number|null; legacyRatio:number|null;
  ratio:number|null; class:number|null; limitingFactors:string[]; status:string; notes:string[];
};
export type Assessment = {
  methodVersion:string; methodStatus:'Draft'|'Approved';
  appropriateness:DimensionResult; readiness:DimensionResult; capacity:CapacityResult;
  critical:RiskFlag[];
  evidence:{ coverage:number; knownIndicators:number; applicableIndicators:number; missingFields:string[] };
  priorities:PriorityAction[]; strengths:string[]; gaps:string[];
  status:{ label:string; tone:'critical'|'warning'|'neutral'|'good' };
};

function object(v:unknown):v is Record<string,unknown> { return !!v && typeof v==='object' && !Array.isArray(v); }
export function validateRules(value:unknown):string[] {
  if (!object(value)) return ['Rules must be an object.'];
  const errors:string[]=[];
  if(typeof value.version!=='string' || !value.version.trim() || value.version.length>100) errors.push('Provide a method version (1–100 characters).');
  if(!['Draft','Approved'].includes(String(value.status))) errors.push('Method status must be Draft or Approved.');
  if(typeof value.minCoverage!=='number' || !Number.isFinite(value.minCoverage) || value.minCoverage<0.5 || value.minCoverage>1) errors.push('Minimum evidence coverage must be between 0.50 and 1.00.');
  if(!object(value.weights)) errors.push('Indicator weights are required.');
  else {
    for(const code of Object.keys(DEFAULT_RULES.weights)) if(typeof value.weights[code]!=='number' || !Number.isFinite(value.weights[code]) || Number(value.weights[code])<0 || Number(value.weights[code])>100) errors.push(`${code}: use a weight between 0 and 100.`);
    for(const prefix of ['A','R']) {
      const total=Object.keys(DEFAULT_RULES.weights).filter(k=>k.startsWith(prefix)).reduce((sum,k)=>sum+Number((value.weights as Record<string,unknown>)[k]),0);
      if(!Number.isFinite(total) || Math.abs(total-100)>0.0001) errors.push(`${prefix==='A'?'Appropriateness':'Readiness'} weights must total 100%.`);
    }
  }
  if(!object(value.thresholds)) errors.push('Score thresholds are required.');
  else {
    const {good,fair,poor}=value.thresholds;
    if(![good,fair,poor].every(v=>typeof v==='number' && Number.isFinite(v)) || !(Number(good)<=100 && Number(good)>Number(fair) && Number(fair)>Number(poor) && Number(poor)>0)) errors.push('Thresholds must satisfy 100 ≥ good > fair > poor > 0.');
  }
  if(!object(value.standards)) errors.push('Capacity parameters are required.');
  else for(const key of Object.keys(DEFAULT_RULES.standards)) { const n=value.standards[key]; if(typeof n!=='number' || !Number.isFinite(n) || n<=0) errors.push(`${key} must be a positive number.`); }
  if(!object(value.schoolDisruptionScores)) errors.push('A7 proposed school-use rules are required.');
  else for(const k of ['yes','no','nonSchool']) { const n=value.schoolDisruptionScores[k]; if(typeof n!=='number'||!Number.isFinite(n)||n<0||n>100) errors.push(`A7 ${k} score must be from 0 to 100.`); }
  return errors;
}

function text(v:Fact|undefined):string { return typeof v==='string'?v.trim().toLowerCase():''; }
function numeric(v:Fact|undefined):number|null {
  if(v===null || v===undefined || v==='' || typeof v==='boolean') return null;
  if(typeof v==='string' && !v.trim()) return null;
  const n=Number(v); return Number.isFinite(n)&&n>=0?n:null;
}
function integer(v:Fact|undefined):number|null { const n=numeric(v); return n!==null&&Number.isInteger(n)?n:null; }
function yesno(v:Fact|undefined):number|null { if(v===true || text(v)==='yes')return 100; if(v===false || text(v)==='no')return 0; return null; }
function condition(v:Fact|undefined):number|null { return ({good:100,'minor problems':60,'serious problems':20,unsafe:0} as Record<string,number>)[text(v)]??null; }
function completeMean(values:(number|null)[]):number|null { return values.length && values.every(v=>v!==null)?values.reduce<number>((a,b)=>a+(b??0),0)/values.length:null; }
function round(n:number):number { return Math.round((n+Number.EPSILON)*100)/100; }
function scoreClass(score:number|null,rules:Rules):number|null { return score===null?null:score>=rules.thresholds.good?3:score>=rules.thresholds.fair?2:score>=rules.thresholds.poor?1:0; }
function classLabel(cls:number|null,readiness=false):string {
  if(cls===null)return 'Insufficient evidence';
  return readiness?['Critical readiness gaps','Substantial readiness gaps','Readiness gaps to address','Good reported readiness'][cls]:['Not recommended','Deficient','Suitable with conditions','Suitable'][cls];
}
function dimension(indicators:IndicatorResult[],rules:Rules,readiness=false):DimensionResult {
  const applicable=indicators.filter(i=>i.applicable);
  const possible=applicable.reduce((s,i)=>s+i.weight,0);
  const known=applicable.filter(i=>i.score!==null);
  const knownWeight=known.reduce((s,i)=>s+i.weight,0);
  const coverage=possible>0?knownWeight/possible:0;
  const raw=knownWeight>0?known.reduce((s,i)=>s+i.weight*(i.score??0),0)/knownWeight:null;
  const cls=raw!==null&&coverage+1e-10>=rules.minCoverage?scoreClass(raw,rules):null;
  return {score:raw===null?null:round(raw),coverage:round(coverage),class:cls,label:classLabel(cls,readiness),indicators};
}

export function assessCentre(centre:CentreRecord,rules:Rules=DEFAULT_RULES):Assessment {
  const errors=validateRules(rules); if(errors.length)throw new Error(`Invalid ACA rules: ${errors.join(' ')}`);
  const f=centre.facts;
  const n=(k:string)=>numeric(f[k]); const b=(k:string)=>yesno(f[k]); const c=(k:string)=>condition(f[k]);
  const building=centre.typology==='T1'; const open=centre.typology==='T2';
  const indicators:IndicatorResult[]=[];
  function add(code:string,label:string,score:number|null,fields:string[],detail:string,applicable=true) {
    indicators.push({code,label,score,fields,detail,applicable,weight:rules.weights[code]});
  }
  const flood=b('floodProne'),drainage=c('drainage'),latrines=integer(f.usableLatrines);
  let a1:number|null=null;
  if(flood===100 || drainage===20 || drainage===0)a1=0;
  else if(flood===0 && drainage===100)a1=100;
  else if(flood===0 && drainage===60)a1=60;
  add('A1','Flood exposure and drainage',a1,['floodProne','drainage'],'Reported flood exposure and drainage; a flood concern remains a separate critical flag.');
  add('A2','Structure',building?c('structure'):null,['structure'],open?'Not applicable to an open field.':'Observed condition; this is not an engineering certification.',!open);
  add('A3','Roof',building?c('roof'):null,['roof'],open?'Not applicable to an open field.':'Observed roof condition.',!open);
  let a4:number|null=null;
  const shelter=text(f.shelterType),material=text(f.material);
  if(building) {
    if(['permanent','permanent building'].includes(shelter))a4=({brick:100,'brick or concrete block':100,mixed:60,other:30} as Record<string,number>)[material]??null;
    else if(['temporary','temporary structure'].includes(shelter))a4=30;
    else if(['open space','open site'].includes(shelter))a4=0;
  }
  add('A4','Shelter and material',a4,['shelterType','material'],open?'Not applicable to an open field.':'Locally proposed material scores; material alone does not establish structural safety.',!open);
  const protectionFields=latrines===0?['security']:['security','latrinesSeparated','latrinesPrivate'];
  const a5=latrines===null?null:latrines===0?c('security'):completeMean([c('security'),b('latrinesSeparated'),b('latrinesPrivate')]);
  add('A5','Protection',a5,protectionFields,latrines===0?'No toilets recorded: toilet privacy items are inapplicable; the sanitation gap is retained under readiness.':'All applicable security and toilet-privacy answers are needed.');
  const accessFields=latrines===0?['accessibleEntrance','accessiblePaths']:['accessibleEntrance','accessiblePaths','accessibleLatrine'];
  add('A6','Accessibility',latrines===null?null:completeMean(accessFields.map(b)),accessFields,'Assesses the entry-to-facilities pathway; unknown answers do not count as accessible.');
  const use=centre.originalUse?.trim().toLowerCase();
  const school=!!use&&(use.includes('school')||use.includes('escola'));
  const knownUse=!!use&&!['unknown','not recorded','not available'].includes(use);
  const disruption=b('disruptsClasses');
  const a7=school?(disruption===null?null:disruption===100?rules.schoolDisruptionScores.yes:rules.schoolDisruptionScores.no):knownUse?rules.schoolDisruptionScores.nonSchool:null;
  add('A7','Compatibility with original use',a7,['disruptsClasses'],'Proposed completion of the incomplete source rule: school disruption 0, no disruption 100; other known uses 100. Requires partner agreement.');
  const travel=(v:number|null)=>v===null?null:v<=30?100:v<=60?60:v<=120?30:0;
  add('A8','Health and market proximity',completeMean([travel(n('healthMinutes')),travel(n('marketMinutes'))]),['healthMinutes','marketMinutes'],'Mean of recorded travel-time bands; mode and seasonal reliability still require context.');

  const designation=centre.designation?.trim().toLowerCase()||'';
  const r1=['reserve','reserve centre'].includes(designation)?60:['active','active centre','active / officially designated','officially designated'].includes(designation)?100:null;
  add('R1','Designation and availability',r1,[],'Source-method designation proxy; official designation does not prove availability or suitability.');
  const location=text(f.waterSourceLocation),working=b('waterWorking'),dist=n('waterDistance');
  let r2:number|null=null;
  if(location==='on-site') {
    if(working===0)r2=20;
    else if(working===100&&dist!==null)r2=dist<=rules.standards.waterDistanceM?100:60;
  } else if(location==='nearby off-site' && dist!==null && working===100) {
    r2=dist<=rules.standards.waterDistanceM?70:dist<=1000?40:15;
  } else if(location==='none' && (text(f.waterSource)==='none'||text(f.waterSource)==='no water source'))r2=0;
  add('R2','Water provision',r2,['waterSourceLocation','waterWorking','waterDistance'],'Requires source location and availability evidence. A nearby source is not proof of sufficient water volume.');
  const hw=b('handwashing'),bath=b('bathing');
  const r3=latrines!==null&&hw!==null&&bath!==null?(latrines>0?50:0)+(hw===100?30:0)+(bath===100?20:0):null;
  add('R3','Sanitation and hygiene',r3,['usableLatrines','handwashing','bathing'],open?'Open-field setup is still required: absent WASH services are recorded as gaps, not waived.':'Presence/functionality score; toilet numbers are separately checked against capacity.');
  const road=text(f.roadAccess),year=b('yearRoundAccess');
  let r4:number|null=null;
  if(road==='impassable')r4=0;
  else if(road==='limited'||year===0)r4=50;
  else if(road==='always passable'&&year===100)r4=100;
  add('R4','Rainy-season access',r4,['roadAccess','yearRoundAccess'],'Reported access only; no route is certified safe by this score.');
  const exits=integer(f.exits);
  add('R5','Evacuation routes',exits===null?null:exits>=3?100:exits===2?60:exits===1?20:0,['exits'],'Source-method count bands; exit width, capacity and safe destination need separate verification.');
  add('R6','Night lighting',b('lighting'),['lighting'],'Reported availability of adequate communal lighting.');
  add('R7','Night support and complaints',completeMean([b('femaleStaffAtNight'),b('complaints')]),['femaleStaffAtNight','complaints'],'The questionnaire asks about female staff at night; this does not establish a full security roster.');
  add('R8','Communications',b('communications'),['communications'],'Reported mobile or radio availability.');

  const appropriateness=dimension(indicators.filter(i=>i.code.startsWith('A')),rules);
  const readiness=dimension(indicators.filter(i=>i.code.startsWith('R')),rules,true);
  if(!building&&!open) { appropriateness.class=null;appropriateness.label='Typology unresolved'; }
  const critical:RiskFlag[]=[];
  const flag=(code:string,severity:RiskFlag['severity'],label:string,detail:string)=>critical.push({code,severity,label,detail});
  if(flood===100)flag('FLOOD','critical','Flood exposure reported','Review flood suitability and alternatives before considering use. An average score cannot cancel this concern.');
  else if(flood===null)flag('FLOOD_UNKNOWN','unknown','Flood exposure unverified','Confirm hazard exposure for the intended flood scenario.');
  if(drainage===0||drainage===20)flag('DRAINAGE','critical','Serious drainage concern','Check flood pathways, drainage and suitability with the responsible technical team.');
  else if(drainage===null)flag('DRAINAGE_UNKNOWN','unknown','Drainage unverified','Confirm drainage conditions before relying on the site assessment.');
  if(building)for(const key of ['structure','roof']) {
    if(c(key)===0)flag(key.toUpperCase(),'critical',`${key==='roof'?'Roof':'Structure'} recorded as unsafe`,'Specialist review is needed; favourable scores in other areas cannot compensate.');
    else if(c(key)===20)flag(key.toUpperCase(),'attention',`Serious ${key} problems`,'Obtain technical assessment and address conditions before use.');
    else if(c(key)===null)flag(`${key.toUpperCase()}_UNKNOWN`,'unknown',`${key==='roof'?'Roof':'Structure'} condition unverified`,'Confirm building safety observations and any required specialist checks.');
  }
  if(exits===0)flag('EXITS','critical','No usable evacuation route recorded','Verify a feasible evacuation route before considering activation.');
  else if(exits===null)flag('EXITS_UNKNOWN','unknown','Evacuation routes unverified','Record usable routes and check destination and accessibility.');
  if(!building&&!open)flag('TYPOLOGY_UNKNOWN','unknown','Accommodation type unresolved','Confirm building or open-field typology before classification.');
  if(school&&disruption===100)flag('EDUCATION','attention','Use would disrupt education','Agree an education-continuity arrangement; schools retain their primary education function.');

  const declared=n('declaredCapacity'),area=n('coveredArea'),land=n('landArea');
  const space=building&&area!==null?Math.floor(area/rules.standards.coveredAreaPerPerson):null;
  const sanitation=latrines!==null?Math.floor(latrines*rules.standards.peoplePerLatrine):null;
  const volume=n('reliableWaterLpd');
  const water=volume!==null?Math.floor(volume/rules.standards.litresPerPersonPerDay):null;
  const landPotential=land!==null?Math.floor(land/rules.standards.landAreaPerPerson):null;
  const supported=building&&space!==null&&sanitation!==null&&water!==null?Math.min(space,sanitation,water):null;
  const ratio=supported!==null&&declared!==null&&declared>0?supported/declared:null;
  const capacityClass=ratio===null?null:ratio>=0.8?3:ratio>=0.5?2:ratio>=0.25?1:0;
  const capacityNotes:string[]=[];
  if(open)capacityNotes.push('Land-based planning potential is not supported occupancy. Shelter, water, sanitation, layout and safety checks are still required.');
  if(volume===null)capacityNotes.push('Reliable water volume in litres/day is missing; water-point distance cannot confirm capacity.');
  if(building&&area===null)capacityNotes.push('Usable covered area is missing.');
  if(latrines===null)capacityNotes.push('The count of functional latrine cubicles is missing.');
  if(declared===0)capacityNotes.push('Declared capacity is zero, so a capacity ratio cannot be calculated.');
  if(land!==null&&land>0&&building)capacityNotes.push('Land is shown separately; it is not automatically added to building capacity.');
  capacityNotes.push('Resource estimates assume recorded quantities are usable and reliable. They do not certify structural safety or authorise activation.');
  const legacyWater=(()=>{
    if(declared===null)return null;
    if(location==='on-site'&&working===100) { const lppd=n('waterLppd'); return lppd!==null?Math.floor(declared*Math.min(1,lppd/rules.standards.litresPerPersonPerDay)):null; }
    const alt=n('alternativeWaterDistance');
    const distance=alt!==null?alt:location==='nearby off-site'?dist:null;
    if(distance===null)return null;
    return Math.floor(declared*(distance<=rules.standards.waterDistanceM?1:distance<=1000?0.5:0));
  })();
  const legacyScenario=open&&landPotential!==null&&declared!==null?Math.min(declared,landPotential):building&&declared!==null&&space!==null&&sanitation!==null&&legacyWater!==null?Math.min(declared,space,sanitation,legacyWater):null;
  if(legacyScenario!==null)capacityNotes.push('Legacy scenario uses the original declared-capacity/water proxy and is shown for comparison only; it is not verified supported capacity.');
  const limitingFactors=supported===null?[]:[['Covered space',space],['Sanitation',sanitation],['Water volume',water]].filter(([,v])=>v===supported).map(([label])=>String(label));
  const capacity:CapacityResult={supported,space,sanitation,water,landPotential,legacyScenario,legacyRatio:legacyScenario!==null&&declared!==null&&declared>0?legacyScenario/declared:null,ratio,class:capacityClass,limitingFactors,status:open?'Planning potential only':supported===null?'Capacity unconfirmed':'Provisional resource estimate',notes:capacityNotes};

  const priorities:PriorityAction[]=critical.map(x=>({code:x.code,priority:x.severity==='critical'?'Urgent':x.severity==='unknown'?'Verify':'Before use',title:x.label,detail:x.detail}));
  const action=(code:string,priority:PriorityAction['priority'],title:string,detail:string)=>priorities.push({code,priority,title,detail});
  if(latrines===0)action('WASH_TOILETS','Before use','Provide usable toilets','Verify accessible, private and appropriately separated sanitation before use.');
  if(latrines!==null&&latrines>0&&b('latrinesPrivate')===0)action('WASH_PRIVACY','Before use','Provide privacy in sanitation facilities','Review doors, locks and safe use of the available toilets.');
  if(latrines!==null&&latrines>0&&b('latrinesSeparated')===0)action('WASH_SEPARATION','Before use','Agree safe separation of sanitation facilities','Address the recorded absence of appropriate separation by sex.');
  if(working===0||location==='none'||volume===0)action('WATER_SUPPLY','Before use','Confirm a working, adequate water supply','Repair or arrange a reliable alternative and verify daily volume and water quality.');
  if(hw===0)action('WASH_HANDWASH','Before use','Provide handwashing facilities','Provide water and soap at appropriate points.');
  if(bath===0)action('WASH_BATH','Before use','Provide bathing facilities','Plan safe, private and accessible bathing arrangements.');
  if(b('lighting')===0)action('LIGHTING','Before use','Address night lighting','Prioritise communal areas, routes and sanitation facilities.');
  if(b('complaints')===0)action('COMPLAINTS','Before use','Establish a complaints mechanism','Agree accessible and confidential reporting and referral arrangements.');
  if(b('femaleStaffAtNight')===0)action('NIGHT_SUPPORT','Before use','Plan female staff presence at night','Agree the staffing arrangement and wider protection responsibilities.');
  if(accessFields.some(k=>b(k)===0))action('ACCESSIBILITY','Before use','Address breaks in the accessible pathway','Review entry, internal routes and usable sanitation together.');
  if(volume===null)action('WATER_VOLUME','Verify','Verify reliable daily water volume','Measure or confirm the available litres/day before presenting a supported capacity.');
  if(open)action('FIELD_SETUP','Before use','Confirm the open-field setup plan','Verify land area, shelter deployment, WASH, drainage and circulation before estimating occupancy.');
  if(centre.dataIssues.length)action('DATA','Verify','Resolve recorded data issues',centre.dataIssues.join(' '));
  const uniquePriorities=priorities.filter((x,i,a)=>a.findIndex(y=>y.code===x.code)===i).sort((a,b)=>['Urgent','Before use','Verify'].indexOf(a.priority)-['Urgent','Before use','Verify'].indexOf(b.priority));
  const strengths:string[]=[];
  if(flood===0&&drainage===100)strengths.push('No flood-prone location reported; drainage recorded as good.');
  if(building&&c('structure')===100)strengths.push('Structure reported in good condition.');
  if(working===100&&dist!==null&&dist<=rules.standards.waterDistanceM)strengths.push(`A working water source is reported within ${rules.standards.waterDistanceM} m.`);
  if(year===100&&road==='always passable')strengths.push('Year-round access reported.');
  if(accessFields.every(k=>b(k)===100)&&latrines!==null)strengths.push('All applicable accessibility items are reported as present.');
  if(b('communications')===100)strengths.push('Mobile or radio communication reported.');
  const applicable=indicators.filter(i=>i.applicable),known=applicable.filter(i=>i.score!==null);
  const missingFields=[...new Set(applicable.filter(i=>i.score===null).flatMap(i=>i.fields.filter(k=>f[k]===null||f[k]===undefined||f[k]===''||['unknown','not applicable','not verified'].includes(text(f[k])))))];
  const gaps=uniquePriorities.map(a=>a.title);
  let status:Assessment['status'];
  if(critical.some(x=>x.severity==='critical'))status={label:'Critical concern',tone:'critical'};
  else if(critical.some(x=>x.severity==='unknown')||appropriateness.class===null||readiness.class===null||centre.dataIssues.length)status={label:'Evidence review needed',tone:'neutral'};
  else if(critical.some(x=>x.severity==='attention')||appropriateness.class!<3||readiness.class!<3||open||uniquePriorities.some(x=>x.priority==='Before use'))status={label:'Conditions to address',tone:'warning'};
  else status={label:'Awaiting validation',tone:'neutral'};
  return {methodVersion:rules.version,methodStatus:rules.status,appropriateness,readiness,capacity,critical,evidence:{coverage:round((appropriateness.coverage+readiness.coverage)/2),knownIndicators:known.length,applicableIndicators:applicable.length,missingFields},priorities:uniquePriorities,strengths,gaps,status};
}
