// Register the NOVOCAIN offline app shell. Supabase requests remain network-only.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(error => {
      console.warn('NOVOCAIN app setup could not be registered:', error);
    });
  });
}
