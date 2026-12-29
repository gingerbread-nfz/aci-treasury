// The few Google Drive calls the app needs, all inside appDataFolder.
const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
export const FILE_NAME = 'aci-treasury.json';

async function call(token, url, options = {}) {
  const res = await fetch(url, {
    ...options, cache: 'no-store',
    headers: { ...options.headers, Authorization: 'Bearer ' + token }
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const error = new Error(body?.error?.message || `Google Drive error ${res.status}`);
    error.status = res.status;
    throw error;
  }
  return res;
}

export const accountEmail = async token =>
  (await (await call(token, `${API}/about?fields=user(emailAddress)`)).json()).user.emailAddress;

export async function listFiles(token) {
  const query = new URLSearchParams({
    spaces: 'appDataFolder', q: `name='${FILE_NAME}'`,
    fields: 'files(id,version)', orderBy: 'createdTime'
  });
  return (await (await call(token, `${API}/files?${query}`)).json()).files;
}

export const download = async (token, id) => (await call(token, `${API}/files/${id}?alt=media`)).text();

export async function create(token, text) {
  const mark = 'aci' + crypto.randomUUID();
  const part = body => `--${mark}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${body}\r\n`;
  await call(token, `${UPLOAD}?uploadType=multipart`, {
    method: 'POST',
    headers: { 'Content-Type': 'multipart/related; boundary=' + mark },
    body: part(JSON.stringify({ name: FILE_NAME, parents: ['appDataFolder'] })) + part(text) + `--${mark}--`
  });
}

export const update = (token, id, text) => call(token, `${UPLOAD}/${id}?uploadType=media`, {
  method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: text
});

export const remove = (token, id) => call(token, `${API}/files/${id}`, { method: 'DELETE' });
