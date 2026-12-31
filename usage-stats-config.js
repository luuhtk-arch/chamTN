/* Cau hinh thong ke Chấm TN. Dan URL Worker API sau khi trien khai Cloudflare. */
window.CHAMTN_STATS_CONFIG = {
  enabled: true,
  endpoint: '', // Vi du: https://chamtn-stats-api.<subdomain>.workers.dev/api/events
  appVersion: '1.1.053',
  inactivityMinutes: 30,
  queueLimit: 500
};
