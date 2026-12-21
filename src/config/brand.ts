export const BRAND = {
  name: 'WestCare Ledger',
  shortName: 'WestCare',
  suiteName: 'Southwest Health Suite',
  organization: 'WestCare Public Data',
  regionLabel: 'Nevada · California · Arizona',
  statesLabel: 'NV · CA · AZ',
  allowedStates: ['NV', 'CA', 'AZ'] as const,
  stateNames: {
    NV: 'Nevada',
    CA: 'California',
    AZ: 'Arizona',
  } as Record<string, string>,
  defaultQuery: '89101',
  defaultRadius: 25,
  presetLocations: [
    { label: 'Las Vegas, NV (89101)', q: '89101' },
    { label: 'Reno, NV (89501)', q: '89501' },
    { label: 'Los Angeles, CA (90012)', q: '90012' },
    { label: 'San Francisco, CA (94102)', q: '94102' },
    { label: 'Phoenix, AZ (85004)', q: '85004' },
    { label: 'Tucson, AZ (85701)', q: '85701' },
  ],
} as const;

export type AllowedStateCode = (typeof BRAND.allowedStates)[number];
