import type { AllowedStateCode } from '../../src/config/brand';

export interface ZipGazetteerEntry {
  zip: string;
  city: string;
  state: AllowedStateCode;
  lat: number;
  lon: number;
}

export const ZIP_GAZETTEER: ZipGazetteerEntry[] = [
  // NEVADA
  { zip: '89101', city: 'Las Vegas', state: 'NV', lat: 36.1716, lon: -115.1391 },
  { zip: '89102', city: 'Las Vegas', state: 'NV', lat: 36.1472, lon: -115.1886 },
  { zip: '89104', city: 'Las Vegas', state: 'NV', lat: 36.1539, lon: -115.1195 },
  { zip: '89106', city: 'Las Vegas', state: 'NV', lat: 36.1852, lon: -115.1743 },
  { zip: '89109', city: 'Las Vegas', state: 'NV', lat: 36.1277, lon: -115.1616 },
  { zip: '89119', city: 'Las Vegas', state: 'NV', lat: 36.0879, lon: -115.1404 },
  { zip: '89128', city: 'Las Vegas', state: 'NV', lat: 36.2082, lon: -115.2636 },
  { zip: '89134', city: 'Las Vegas', state: 'NV', lat: 36.1972, lon: -115.3022 },
  { zip: '89144', city: 'Las Vegas', state: 'NV', lat: 36.1775, lon: -115.3247 },
  { zip: '89148', city: 'Las Vegas', state: 'NV', lat: 36.0644, lon: -115.2913 },
  { zip: '89014', city: 'Henderson', state: 'NV', lat: 36.0628, lon: -115.0596 },
  { zip: '89052', city: 'Henderson', state: 'NV', lat: 35.9935, lon: -115.1112 },
  { zip: '89030', city: 'North Las Vegas', state: 'NV', lat: 36.2121, lon: -115.1257 },
  { zip: '89501', city: 'Reno', state: 'NV', lat: 39.5296, lon: -119.8138 },
  { zip: '89502', city: 'Reno', state: 'NV', lat: 39.5038, lon: -119.7768 },
  { zip: '89503', city: 'Reno', state: 'NV', lat: 39.5387, lon: -119.8404 },
  { zip: '89509', city: 'Reno', state: 'NV', lat: 39.5042, lon: -119.8396 },
  { zip: '89511', city: 'Reno', state: 'NV', lat: 39.4235, lon: -119.7963 },
  { zip: '89431', city: 'Sparks', state: 'NV', lat: 39.5349, lon: -119.7527 },
  { zip: '89701', city: 'Carson City', state: 'NV', lat: 39.1638, lon: -119.7674 },
  { zip: '89703', city: 'Carson City', state: 'NV', lat: 39.1695, lon: -119.7942 },
  { zip: '89406', city: 'Fallon', state: 'NV', lat: 39.4735, lon: -118.7774 },
  { zip: '89801', city: 'Elko', state: 'NV', lat: 40.8324, lon: -115.7631 },
  { zip: '89048', city: 'Pahrump', state: 'NV', lat: 36.2083, lon: -115.9839 },
  { zip: '89027', city: 'Mesquite', state: 'NV', lat: 36.8055, lon: -114.0672 },
  { zip: '89410', city: 'Gardnerville', state: 'NV', lat: 38.9413, lon: -119.7496 },

  // CALIFORNIA
  { zip: '90012', city: 'Los Angeles', state: 'CA', lat: 34.0622, lon: -118.2414 },
  { zip: '90001', city: 'Los Angeles', state: 'CA', lat: 33.9731, lon: -118.2479 },
  { zip: '90015', city: 'Los Angeles', state: 'CA', lat: 34.0398, lon: -118.2662 },
  { zip: '90024', city: 'Los Angeles', state: 'CA', lat: 34.0659, lon: -118.4352 },
  { zip: '90027', city: 'Los Angeles', state: 'CA', lat: 34.1045, lon: -118.2898 },
  { zip: '90033', city: 'Los Angeles', state: 'CA', lat: 34.0488, lon: -118.2116 },
  { zip: '90048', city: 'Los Angeles', state: 'CA', lat: 34.0736, lon: -118.3747 },
  { zip: '90095', city: 'Los Angeles', state: 'CA', lat: 34.0689, lon: -118.4452 },
  { zip: '90210', city: 'Beverly Hills', state: 'CA', lat: 34.0901, lon: -118.4065 },
  { zip: '90401', city: 'Santa Monica', state: 'CA', lat: 34.0156, lon: -118.4941 },
  { zip: '90802', city: 'Long Beach', state: 'CA', lat: 33.7670, lon: -118.1892 },
  { zip: '91101', city: 'Pasadena', state: 'CA', lat: 34.1478, lon: -118.1445 },
  { zip: '92801', city: 'Anaheim', state: 'CA', lat: 33.8415, lon: -117.9517 },
  { zip: '92868', city: 'Orange', state: 'CA', lat: 33.7879, lon: -117.8891 },
  { zip: '92618', city: 'Irvine', state: 'CA', lat: 33.6695, lon: -117.7438 },
  { zip: '92101', city: 'San Diego', state: 'CA', lat: 32.7195, lon: -117.1628 },
  { zip: '92103', city: 'San Diego', state: 'CA', lat: 32.7484, lon: -117.1669 },
  { zip: '92123', city: 'San Diego', state: 'CA', lat: 32.8051, lon: -117.1394 },
  { zip: '92037', city: 'La Jolla', state: 'CA', lat: 32.8328, lon: -117.2713 },
  { zip: '94102', city: 'San Francisco', state: 'CA', lat: 37.7790, lon: -122.4191 },
  { zip: '94110', city: 'San Francisco', state: 'CA', lat: 37.7486, lon: -122.4153 },
  { zip: '94115', city: 'San Francisco', state: 'CA', lat: 37.7859, lon: -122.4375 },
  { zip: '94143', city: 'San Francisco', state: 'CA', lat: 37.7631, lon: -122.4586 },
  { zip: '94609', city: 'Oakland', state: 'CA', lat: 37.8344, lon: -122.2647 },
  { zip: '94612', city: 'Oakland', state: 'CA', lat: 37.8087, lon: -122.2698 },
  { zip: '94704', city: 'Berkeley', state: 'CA', lat: 37.8651, lon: -122.2585 },
  { zip: '94304', city: 'Palo Alto', state: 'CA', lat: 37.4346, lon: -122.1749 },
  { zip: '95112', city: 'San Jose', state: 'CA', lat: 37.3490, lon: -121.8860 },
  { zip: '95128', city: 'San Jose', state: 'CA', lat: 37.3163, lon: -121.9331 },
  { zip: '95814', city: 'Sacramento', state: 'CA', lat: 38.5816, lon: -121.4944 },
  { zip: '95816', city: 'Sacramento', state: 'CA', lat: 38.5724, lon: -121.4675 },
  { zip: '95817', city: 'Sacramento', state: 'CA', lat: 38.5542, lon: -121.4547 },
  { zip: '93701', city: 'Fresno', state: 'CA', lat: 36.7420, lon: -119.7848 },
  { zip: '93721', city: 'Fresno', state: 'CA', lat: 36.7378, lon: -119.7871 },
  { zip: '93301', city: 'Bakersfield', state: 'CA', lat: 35.3733, lon: -119.0187 },
  { zip: '92501', city: 'Riverside', state: 'CA', lat: 33.9806, lon: -117.3755 },
  { zip: '92401', city: 'San Bernardino', state: 'CA', lat: 34.1083, lon: -117.2898 },
  { zip: '92354', city: 'Loma Linda', state: 'CA', lat: 34.0483, lon: -117.2612 },
  { zip: '93101', city: 'Santa Barbara', state: 'CA', lat: 34.4208, lon: -119.6982 },
  { zip: '95202', city: 'Stockton', state: 'CA', lat: 37.9577, lon: -121.2908 },
  { zip: '95404', city: 'Santa Rosa', state: 'CA', lat: 38.4480, lon: -122.6997 },
  { zip: '96001', city: 'Redding', state: 'CA', lat: 40.5865, lon: -122.3917 },

  // ARIZONA
  { zip: '85001', city: 'Phoenix', state: 'AZ', lat: 33.4484, lon: -112.0740 },
  { zip: '85004', city: 'Phoenix', state: 'AZ', lat: 33.4518, lon: -112.0695 },
  { zip: '85006', city: 'Phoenix', state: 'AZ', lat: 33.4666, lon: -112.0493 },
  { zip: '85008', city: 'Phoenix', state: 'AZ', lat: 33.4628, lon: -111.9951 },
  { zip: '85013', city: 'Phoenix', state: 'AZ', lat: 33.5048, lon: -112.0835 },
  { zip: '85016', city: 'Phoenix', state: 'AZ', lat: 33.5085, lon: -112.0372 },
  { zip: '85054', city: 'Phoenix', state: 'AZ', lat: 33.6669, lon: -111.9612 },
  { zip: '85251', city: 'Scottsdale', state: 'AZ', lat: 33.4942, lon: -111.9261 },
  { zip: '85258', city: 'Scottsdale', state: 'AZ', lat: 33.5628, lon: -111.8891 },
  { zip: '85201', city: 'Mesa', state: 'AZ', lat: 33.4255, lon: -111.8315 },
  { zip: '85202', city: 'Mesa', state: 'AZ', lat: 33.3887, lon: -111.8698 },
  { zip: '85281', city: 'Tempe', state: 'AZ', lat: 33.4255, lon: -111.9400 },
  { zip: '85224', city: 'Chandler', state: 'AZ', lat: 33.3204, lon: -111.8605 },
  { zip: '85301', city: 'Glendale', state: 'AZ', lat: 33.5387, lon: -112.1860 },
  { zip: '85345', city: 'Peoria', state: 'AZ', lat: 33.5806, lon: -112.2374 },
  { zip: '85701', city: 'Tucson', state: 'AZ', lat: 32.2226, lon: -110.9747 },
  { zip: '85712', city: 'Tucson', state: 'AZ', lat: 32.2485, lon: -110.8832 },
  { zip: '85719', city: 'Tucson', state: 'AZ', lat: 32.2426, lon: -110.9465 },
  { zip: '85724', city: 'Tucson', state: 'AZ', lat: 32.2408, lon: -110.9457 },
  { zip: '86001', city: 'Flagstaff', state: 'AZ', lat: 35.1983, lon: -111.6513 },
  { zip: '86301', city: 'Prescott', state: 'AZ', lat: 34.5400, lon: -112.4685 },
  { zip: '86336', city: 'Sedona', state: 'AZ', lat: 34.8697, lon: -111.7610 },
  { zip: '85364', city: 'Yuma', state: 'AZ', lat: 32.6927, lon: -114.6277 },
  { zip: '86403', city: 'Lake Havasu City', state: 'AZ', lat: 34.4839, lon: -114.3225 },
  { zip: '85635', city: 'Sierra Vista', state: 'AZ', lat: 31.5455, lon: -110.2773 },
];

export const STATE_CENTERS: Record<AllowedStateCode, { name: string; lat: number; lon: number; defaultZip: string }> = {
  NV: { name: 'Nevada', lat: 36.1716, lon: -115.1391, defaultZip: '89101' },
  CA: { name: 'California', lat: 34.0622, lon: -118.2414, defaultZip: '90012' },
  AZ: { name: 'Arizona', lat: 33.4484, lon: -112.0740, defaultZip: '85004' },
};

/**
 * Resolve any valid 5-digit ZIP in NV (88900-89899), CA (90000-96199), or AZ (85000-86599)
 * even if it's not explicitly listed in the exact city table, using nearest prefix match.
 */
export function resolveZipCode(rawZip: string): ZipGazetteerEntry | null {
  const zip = rawZip.trim();
  if (!/^\d{5}$/.test(zip)) return null;
  const exact = ZIP_GAZETTEER.find((z) => z.zip === zip);
  if (exact) return exact;

  const num = Number(zip);
  let state: AllowedStateCode | null = null;
  if (num >= 88900 && num <= 89899) state = 'NV';
  else if (num >= 90000 && num <= 96199) state = 'CA';
  else if (num >= 85000 && num <= 86599) state = 'AZ';
  if (!state) return null;

  // Find closest numerically within the same state
  const stateZips = ZIP_GAZETTEER.filter((z) => z.state === state);
  let best = stateZips[0];
  let bestDiff = Math.abs(Number(best.zip) - num);
  for (const candidate of stateZips) {
    const diff = Math.abs(Number(candidate.zip) - num);
    if (diff < bestDiff) {
      best = candidate;
      bestDiff = diff;
    }
  }
  return {
    zip,
    city: best.city,
    state,
    lat: best.lat,
    lon: best.lon,
  };
}
