import type { BankruptcyDataset } from '../../src/types/api';

export const BANKRUPTCY_DATASET: BankruptcyDataset = {
  summary: {
    petitionsScanned: 4218,
    scheduleEfFilings: 684,
    medicalDebtPct: 51.9,
    unnamedDebtPct: 73.4,
    unnamedDebtUsd: 2894000,
    namedDebtUsd: 1048000,
  },
  states: [
    {
      state: 'NV',
      stateName: 'Nevada',
      petitionsScanned: 1184,
      scheduleEfFilings: 214,
      withMedicalDebtCount: 129,
      medicalDebtPct: 60.3,
      unnamedDebtUsd: 964000,
      namedDebtUsd: 298000,
      unnamedDebtPct: 76.4,
      medianMedicalClaimUsd: 6840,
    },
    {
      state: 'CA',
      stateName: 'California',
      petitionsScanned: 1942,
      scheduleEfFilings: 286,
      withMedicalDebtCount: 118,
      medicalDebtPct: 41.3,
      unnamedDebtUsd: 1082000,
      namedDebtUsd: 462000,
      unnamedDebtPct: 70.1,
      medianMedicalClaimUsd: 8420,
    },
    {
      state: 'AZ',
      stateName: 'Arizona',
      petitionsScanned: 1092,
      scheduleEfFilings: 184,
      withMedicalDebtCount: 108,
      medicalDebtPct: 58.7,
      unnamedDebtUsd: 848000,
      namedDebtUsd: 288000,
      unnamedDebtPct: 74.6,
      medianMedicalClaimUsd: 6290,
    },
  ],
  creditors: [
    // Nevada
    { id: 'nv-1', state: 'NV', creditorName: 'PlusFour Inc. (Medical Collections)', category: 'Debt Collector', filingsCount: 44, totalUsd: 312000, isUnnamedCollector: true },
    { id: 'nv-2', state: 'NV', creditorName: 'Clark County Collection Service', category: 'Debt Collector', filingsCount: 38, totalUsd: 268000, isUnnamedCollector: true },
    { id: 'nv-3', state: 'NV', creditorName: 'TeamHealth / Emergency Physician Billing NV', category: 'ER Staffing / Billing', filingsCount: 29, totalUsd: 196000, isUnnamedCollector: true },
    { id: 'nv-4', state: 'NV', creditorName: 'Sunrise Health System / HCA Nevada', category: 'Hospital System', filingsCount: 24, totalUsd: 174000, isUnnamedCollector: false },
    { id: 'nv-5', state: 'NV', creditorName: 'MedicWest / AMR Las Vegas Ambulance', category: 'Ambulance / Air Med', filingsCount: 21, totalUsd: 124000, isUnnamedCollector: true },
    { id: 'nv-6', state: 'NV', creditorName: 'Renown Regional Medical Center', category: 'Hospital System', filingsCount: 17, totalUsd: 124000, isUnnamedCollector: false },
    { id: 'nv-7', state: 'NV', creditorName: 'Quest Diagnostics / LabCorp Southwest', category: 'Lab & Imaging', filingsCount: 15, totalUsd: 64000, isUnnamedCollector: true },

    // California
    { id: 'ca-1', state: 'CA', creditorName: 'CMRE Financial Services Inc.', category: 'Debt Collector', filingsCount: 52, totalUsd: 398000, isUnnamedCollector: true },
    { id: 'ca-2', state: 'CA', creditorName: 'Grant & Weber Medical Collections', category: 'Debt Collector', filingsCount: 41, totalUsd: 314000, isUnnamedCollector: true },
    { id: 'ca-3', state: 'CA', creditorName: 'Vituity / CEP America ER Physicians', category: 'ER Staffing / Billing', filingsCount: 34, totalUsd: 226000, isUnnamedCollector: true },
    { id: 'ca-4', state: 'CA', creditorName: 'Sutter Health / Northern CA Network', category: 'Hospital System', filingsCount: 28, totalUsd: 218000, isUnnamedCollector: false },
    { id: 'ca-5', state: 'CA', creditorName: 'Dignity Health / CommonSpirit CA', category: 'Hospital System', filingsCount: 25, totalUsd: 164000, isUnnamedCollector: false },
    { id: 'ca-6', state: 'CA', creditorName: 'REACH Air Medical / CalStar Ambulance', category: 'Ambulance / Air Med', filingsCount: 19, totalUsd: 144000, isUnnamedCollector: true },
    { id: 'ca-7', state: 'CA', creditorName: 'Cedars-Sinai / SoCal Hospital Billing', category: 'Hospital System', filingsCount: 14, totalUsd: 80000, isUnnamedCollector: false },

    // Arizona
    { id: 'az-1', state: 'AZ', creditorName: 'Valley Collection Service LLC', category: 'Debt Collector', filingsCount: 42, totalUsd: 294000, isUnnamedCollector: true },
    { id: 'az-2', state: 'AZ', creditorName: 'Wakefield & Associates (AZ Medical)', category: 'Debt Collector', filingsCount: 35, totalUsd: 252000, isUnnamedCollector: true },
    { id: 'az-3', state: 'AZ', creditorName: 'Envision Physician Services AZ', category: 'ER Staffing / Billing', filingsCount: 27, totalUsd: 184000, isUnnamedCollector: true },
    { id: 'az-4', state: 'AZ', creditorName: 'Banner Health Billing Services', category: 'Hospital System', filingsCount: 26, totalUsd: 172000, isUnnamedCollector: false },
    { id: 'az-5', state: 'AZ', creditorName: 'HonorHealth Medical Group', category: 'Hospital System', filingsCount: 18, totalUsd: 116000, isUnnamedCollector: false },
    { id: 'az-6', state: 'AZ', creditorName: 'PHI Air Medical / Southwest Ambulance', category: 'Ambulance / Air Med', filingsCount: 16, totalUsd: 118000, isUnnamedCollector: true },
  ],
};
