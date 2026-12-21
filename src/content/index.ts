import {drillsA} from './drills-a';
import {drillsB} from './drills-b';
import {drillsC} from './drills-c';
import {buildSessions} from './sessions';
export {systems} from './systems';
export {manuals} from './manuals';
export const drills=[...drillsA,...drillsB,...drillsC];
export const sessions=buildSessions(drills);
