export interface DispatchRenderPayload {
  job_id: string;
  client_id: string;
  episode_id: string;
  callback_url: string;
}

export async function dispatchCloudRender(payload: DispatchRenderPayload) {
  const token = process.env.GITHUB_TOKEN;
  const owner = process.env.GITHUB_REPO_OWNER;
  const repo = process.env.GITHUB_REPO_NAME;

  if (!token || !owner || !repo) {
    throw new Error(
      "Missing GitHub dispatch config (GITHUB_TOKEN, GITHUB_REPO_OWNER, GITHUB_REPO_NAME)."
    );
  }

  const res = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/dispatches`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        event_type: "render-reel",
        client_payload: payload,
      }),
    }
  );

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub dispatch failed (${res.status}): ${body}`);
  }

  return { dispatched: true };
}
