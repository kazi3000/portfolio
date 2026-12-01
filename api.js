/**
 * Typed client for the Topics API.
 * All requests are same-origin; the server allows only this origin.
 */

async function request(path, options = {}) {
  const res = await fetch(path, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

/** @returns {Promise<Array>} */
export function listTopics() {
  return request("/api/topics");
}

/**
 * @param {{ title: string, body: string, category: string, author: string }} topic
 * @returns {Promise<{ ok: boolean, id: number, edit_token: string }>}
 */
export function createTopic(topic) {
  return request("/api/topics", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(topic),
  });
}

/**
 * @param {number|string} id
 * @param {{ title: string, body: string }} topic
 * @param {string} token
 */
export function updateTopic(id, topic, token) {
  return request(`/api/topic?id=${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", "X-Edit-Token": token },
    body: JSON.stringify(topic),
  });
}

/** @param {number|string} id @param {string} token */
export function deleteTopic(id, token) {
  return request(`/api/topic?id=${id}`, {
    method: "DELETE",
    headers: { "X-Edit-Token": token },
  });
}

/**
 * @param {number|string} id
 * @returns {Promise<{ ok: boolean, like_count: number, liked: boolean }>}
 */
export function likeTopic(id) {
  return request(`/api/like?id=${id}`, { method: "POST" });
}

/** @param {number|string} id @returns {Promise<Array>} */
export function listComments(id) {
  return request(`/api/comments?topic_id=${id}`);
}

/**
 * @param {number|string} id
 * @param {{ body: string, author: string }} comment
 */
export function addComment(id, comment) {
  return request(`/api/comments?topic_id=${id}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(comment),
  });
}
