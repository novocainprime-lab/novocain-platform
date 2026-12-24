// NOVOCAIN direct-to-Bunny resumable video uploads.
// Uses the signed-in admin session; Bunny API credentials remain on the server.
(() => {
  const API = "https://novocain-platform.onrender.com";
  const db = window.novocainSupabase;
  const keyFor = file => "novocain-bunny-upload:" + btoa(unescape(encodeURIComponent([
    file.name, file.size, file.lastModified, file.type
  ].join("|"))));
  async function sessionToken() {
    const { data, error } = await db.auth.getSession();
    if (error) throw error;
    if (!data.session?.access_token) throw new Error("Your admin session has expired. Sign in again.");
    return data.session.access_token;
  }
  async function request(path, body) {
    const token = await sessionToken();
    const response = await fetch(API + path, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
      body: JSON.stringify(body)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "NOVOCAIN media server request failed (" + response.status + ").");
    return data;
  }
  function tusUpload(file, auth, onProgress, previous) {
    return new Promise((resolve, reject) => {
      const upload = new window.tus.Upload(file, {
        endpoint: auth.endpoint,
        uploadSize: file.size,
        retryDelays: [0, 1000, 3000, 5000, 10000, 20000],
        headers: {
          AuthorizationSignature: auth.authorizationSignature,
          AuthorizationExpire: String(auth.authorizationExpire),
          VideoId: auth.videoId,
          LibraryId: String(auth.libraryId)
        },
        metadata: { filename: file.name, filetype: file.type || "application/octet-stream" },
        onError: error => reject(error),
        onProgress: (sent, total) => onProgress?.(Math.round(sent / total * 100), sent, total),
        onSuccess: () => {
          onProgress?.(100, file.size, file.size);
          resolve({
            videoId: auth.videoId,
            libraryId: auth.libraryId,
            playbackUrl: "https://iframe.mediadelivery.net/embed/" + auth.libraryId + "/" + auth.videoId
          });
        }
      });
      if (previous) upload.resumeFromPreviousUpload(previous);
      upload.start();
    });
  }
  async function upload(file, title, onProgress) {
    if (!window.tus?.Upload) throw new Error("The resumable upload library did not load. Refresh the admin page and try again.");
    const key = keyFor(file);
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(key) || "null"); } catch {}
    let auth;
    let previous = null;
    if (saved?.videoId) {
      try {
        auth = await request("/api/bunny/sign-upload", { videoId: saved.videoId });
        const probe = new window.tus.Upload(file, { endpoint: auth.endpoint });
        const uploads = await probe.findPreviousUploads();
        previous = uploads.find(item => item.uploadUrl) || null;
        if (!previous) auth = null;
      } catch { auth = null; }
    }
    if (!auth) {
      auth = await request("/api/bunny/create-upload", { title: title || file.name });
      localStorage.setItem(key, JSON.stringify({ videoId: auth.videoId, title: title || file.name }));
    }
    onProgress?.(0, 0, file.size);
    const result = await tusUpload(file, auth, onProgress, previous);
    localStorage.setItem(key, JSON.stringify({ videoId: result.videoId, title: title || file.name, completed: true }));
    return result;
  }
  window.novocainBunnyUpload = upload;
})();