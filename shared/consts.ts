// range enum
export enum Range {
  TODAY = 'today',
  PAST_48H = '48h',
  WEEK = 'week',
  MONTH = 'month',
}

export const MINUTE_MS = 60 * 1000;
export const HOUR_MS = 60 * 60 * 1000;
export const DAY_S = 24 * 60 * 60;
export const DAY_MS = DAY_S * 1000;
export const WEEK_S = 7 * DAY_S;

export const STORIES_PER_PAGE = 50;

export const ENGAGEMENT_THRESHOLD = 300;
