import { campaign } from './levels.js?v=20261205.10';

export const SAVE_KEY='pvz.campaign.v1';
export function normalizeProgress(value){
  const valid=value&&typeof value==='object'&&value.version===1;
  const completed=valid&&Number.isInteger(value.completed)?Math.max(0,Math.min(campaign.length,value.completed)):0;
  const current=valid&&Number.isInteger(value.current)?Math.max(0,Math.min(campaign.length-1,completed,value.current)):0;
  return {version:1,completed,current};
}
export function canPlay(progress,index){
  return Number.isInteger(index)&&index>=0&&index<campaign.length&&index<=progress.completed;
}
export function selectLevel(progress,index){
  return canPlay(progress,index)?{...progress,current:index}:progress;
}
export function completeLevel(progress,index){
  if(!canPlay(progress,index))return progress;
  return {...progress,completed:Math.max(progress.completed,index+1)};
}
export function loadProgress(storage){
  try{return normalizeProgress(JSON.parse((storage??globalThis.localStorage).getItem(SAVE_KEY)));}
  catch{return normalizeProgress(null);}
}
export function saveProgress(progress,storage){
  try{(storage??globalThis.localStorage).setItem(SAVE_KEY,JSON.stringify(normalizeProgress(progress)));return true;}
  catch{return false;}
}
