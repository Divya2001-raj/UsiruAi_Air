export type ThemeId = 'obsidian' | 'forest' | 'autumn' | 'nordic' | 'solar';
export type ColorMode = 'dark' | 'light';
export type TrafficStatus = 'SAFE' | 'CAUTION' | 'SEVERE';
export type AppTab = 'planner' | 'forecast' | 'recap';
export type LanguageCode =
  | 'en-IN'
  | 'kn-IN'
  | 'hi-IN'
  | 'ta-IN'
  | 'te-IN'
  | 'mr-IN'
  | 'bn-IN';

export type RoleId =
  | 'bike'
  | 'car'
  | 'auto'
  | 'walker'
  | 'toddler'
  | 'asthma'
  | 'school'
  | 'noPurifier';

export interface UserLocation {
  name: string;
  displayName: string;
  lat: number;
  lon: number;
  source: 'gps' | 'ip' | 'search' | 'agent' | 'default';
}

export interface HourlyPoint {
  time: string;
  hourLabel: string;
  aqi: number;
  pm25: number;
  temp: number;
  precipProb: number;
  uvIndex: number;
  windSpeed: number;
}

export interface TelemetryData {
  fetchedAt: string;
  current: {
    aqi: number;
    pm25: number;
    pm10: number;
    no2: number;
    temperature: number;
    precipitation: number;
    rain: number;
    precipitationProbability: number;
    windSpeed: number;
    uvIndex: number;
    visibility: number;
    weatherCode: number;
  };
  hourly: HourlyPoint[];
  safestWindow: {
    hourLabel: string;
    endHourLabel: string;
    time: string;
    aqi: number;
  };
  peakHour: {
    hourLabel: string;
    aqi: number;
  };
}

export interface GearItem {
  id: string;
  emoji: string;
  secondaryEmoji?: string;
  label: string;
  reason: string;
  active: boolean;
  animationClass: string;
  status: TrafficStatus;
}

export interface DriverAdvisory {
  roleId: RoleId;
  emoji: string;
  title: string;
  status: TrafficStatus;
  bullets: string[];
}

export interface AgentPlan {
  liveAnswer?: string;
  smogTranslator: {
    status: TrafficStatus;
    emoji: string;
    headline: string;
    plainSummary: string;
    photoInsight?: string;
    gearChecklist: Array<{
      id: string;
      emoji: string;
      label: string;
      reason: string;
      required: boolean;
    }>;
    spokenBriefing: string;
  };
  planBOptimizer: {
    status: TrafficStatus;
    emoji: string;
    headline: string;
    primaryRisk: string;
    planBTitle: string;
    planBDetails: string;
    routeComparison: Array<{
      label: string;
      riskLevel: TrafficStatus;
      note: string;
    }>;
  };
  budgetHomeHelper: {
    status: TrafficStatus;
    emoji: string;
    headline: string;
    lowestAqiWindow: string;
    steps: Array<{
      title: string;
      detail: string;
    }>;
  };
  communityCleanAir: {
    status: TrafficStatus;
    emoji: string;
    headline: string;
    cleanSpots: Array<{
      name: string;
      type: string;
      tip: string;
    }>;
    neighbourChallenge: string;
    shareAlertText: string;
  };
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface MapsGroundingPlace {
  title: string;
  uri: string;
  snippet?: string;
}

export interface RouteStop {
  name: string;
  lat: number;
  lon: number;
  aqi: number;
  temp: number;
  rain: number;
}

export interface WhatIfState {
  switchBikeToMetro: boolean;
  usePlanBIndoors: boolean;
  acRecirculateMode: boolean;
  wearN95Mask: boolean;
  shiftToSafestWindow: boolean;
}
