/**
 * Calculates the great-circle distance between two points in kilometers using Haversine formula.
 */
export function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distanceKm = R * c;

  return Math.round(distanceKm * 10) / 10; // Round to 1 decimal place
}

function toRad(degrees) {
  return (degrees * Math.PI) / 180;
}

/**
 * Calculates estimated time of arrival (ETA) in minutes based on average speed of 30 km/h.
 */
export function calculateETA(distanceKm) {
  const avgSpeedKmH = 30; // 30 km/h average speed in rural/urban traffic
  const etaMinutes = (distanceKm / avgSpeedKmH) * 60;
  return Math.max(2, Math.round(etaMinutes)); // Minimum 2 minutes
}
