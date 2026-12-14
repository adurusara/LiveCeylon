// Server-only adapter. Never expose the secret API key to browser code.
const bucket = 'liveceylon-media';
export function createSupabaseStorage({url, secret, scope, eventPage, fetcher=fetch}) {
  const endpoint = new URL(url);
  if (endpoint.protocol !== 'https:' || !/^[a-z0-9]+\.supabase\.co$/.test(endpoint.hostname) ||
      endpoint.username || endpoint.password || endpoint.port || endpoint.pathname !== '/' ||
      endpoint.search || endpoint.hash || !/^sb_secret_[A-Za-z0-9_-]+$/.test(secret || '') ||
      !/^[a-zA-Z0-9_-]{1,120}$/.test(scope || '')) {
    throw new Error('Invalid Supabase server configuration');
  }
  const origin = endpoint.origin;
  async function request(path, options={}) {
    return fetcher(origin+path, {
      ...options, redirect:'error', signal:AbortSignal.timeout(15000),
      headers:{...options.headers, apikey:secret}
    });
  }
  function statePath(extra={}) {
    return '/rest/v1/liveceylon_state?'+new URLSearchParams({scope:'eq.'+scope,...extra});
  }
  function check(response) {
    if (!response.ok) throw new Error('Supabase storage request failed ('+response.status+')');
  }
  function objectPath(name, read=false) {
    if (!/^[a-f0-9-]+\.jpg$/.test(name)) throw new Error('Invalid media name');
    return '/storage/v1/object/'+(read?'authenticated/':'')+bucket+'/'+scope+'/'+name;
  }
  return {
    async load() {
      const response = await request(statePath({select:'payload,version'}));
      check(response);
      const rows = await response.json();
      // Never silently seed a production database or fall back to stale content.
      if (!Array.isArray(rows) || rows.length !== 1 || !rows[0].payload ||
          !Number.isSafeInteger(rows[0].version) || rows[0].version < 1) {
        throw new Error('Supabase state is not initialized');
      }
      return {value:rows[0].payload,etag:String(rows[0].version)};
    },
    async save(value, etag) {
      const version = Number(etag);
      if (!Number.isSafeInteger(version) || version < 1 || version >= Number.MAX_SAFE_INTEGER)
        throw new Error('Invalid state revision');
      const response = await request(statePath({version:'eq.'+version,select:'version'}), {
        method:'PATCH',
        headers:{'Content-Type':'application/json',Prefer:'return=representation'},
        body:JSON.stringify({payload:value,version:version+1,updated_at:new Date().toISOString()})
      });
      check(response);
      const rows = await response.json();
      if (!Array.isArray(rows) || rows.length > 1) throw new Error('Invalid state write result');
      return rows.length === 1 && rows[0].version === version+1;
    },
    async putMedia(name, bytes) {
      const response = await request(objectPath(name), {
        method:'POST',headers:{'Content-Type':'image/jpeg','x-upsert':'false'},body:bytes
      });
      check(response);
    },
    async getMedia(name) {
      const response = await request(objectPath(name,true));
      if (response.status === 404) return null;
      check(response);
      return response.arrayBuffer();
    },
    async eventPage() { return eventPage; }
  };
}
