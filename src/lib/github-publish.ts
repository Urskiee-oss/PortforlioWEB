import type { SiteData } from '@/types/site';
import { collectSiteAssetPaths, readMediaBlob } from './studio-db';

export interface PublishProgressItem {
  name: string;
  kind: 'PHOTO' | 'VIDEO' | 'DATA';
  sizeBytes: number;
  pct: number;
  status: string;
  state: 'queued' | 'active' | 'done' | 'error';
}

export interface PublishOptions {
  repo: string;
  branch: string;
  token: string;
  commitMessage: string;
  site: SiteData;
  onProgress?: (items: PublishProgressItem[], overallStatus: string) => void;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export async function publishPortfolioAtomically(opts: PublishOptions): Promise<{
  commitSha: string;
  commitUrl: string;
  uploadedFilesCount: number;
}> {
  const { repo, branch, token, commitMessage, site, onProgress } = opts;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
  };

  // Collect any local IndexedDB media blobs referenced by the site
  const referencedPaths = collectSiteAssetPaths(site);
  const localUploads: Array<{
    repoPath: string;
    name: string;
    blob: Blob;
    isVideo: boolean;
  }> = [];

  for (const rel of referencedPaths) {
    const rec = await readMediaBlob(rel);
    if (rec?.blob) {
      const cleanRel = rel.replace(/^\/+/, '');
      localUploads.push({
        repoPath: `public/${cleanRel}`,
        name: cleanRel.split('/').pop() || cleanRel,
        blob: rec.blob,
        isVideo: rec.type.startsWith('video/') || /\.(mov|mp4|webm|m4v)$/i.test(cleanRel),
      });
    }
  }

  const nextSite: SiteData = {
    ...site,
    _publishedAt: Date.now(),
  };
  const siteJsonStr = JSON.stringify(nextSite, null, 2) + '\n';
  const siteBytes = new TextEncoder().encode(siteJsonStr);

  const items: PublishProgressItem[] = [
    ...localUploads.map((u) => ({
      name: u.name,
      kind: (u.isVideo ? 'VIDEO' : 'PHOTO') as 'VIDEO' | 'PHOTO',
      sizeBytes: u.blob.size,
      pct: 0,
      status: 'Queued',
      state: 'queued' as const,
    })),
    {
      name: 'public/data/site.json',
      kind: 'DATA',
      sizeBytes: siteBytes.byteLength,
      pct: 0,
      status: 'Queued',
      state: 'queued',
    },
  ];

  const emit = (overall: string) => onProgress?.([...items], overall);
  emit('Connecting to GitHub repository...');

  // 1. Read current branch HEAD commit & base tree
  const refRes = await fetch(
    `https://api.github.com/repos/${repo}/git/ref/heads/${encodeURIComponent(branch)}?_t=${Date.now()}`,
    { headers, cache: 'no-store' },
  );
  if (!refRes.ok) {
    const err = await refRes.json().catch(() => ({}));
    throw new Error(err.message || `Unable to read branch "${branch}" on ${repo} (HTTP ${refRes.status})`);
  }
  const refData = await refRes.json();
  const latestCommitSha: string = refData.object.sha;

  const commitRes = await fetch(
    `https://api.github.com/repos/${repo}/git/commits/${latestCommitSha}`,
    { headers, cache: 'no-store' },
  );
  if (!commitRes.ok) {
    throw new Error(`Unable to read latest commit metadata (HTTP ${commitRes.status})`);
  }
  const commitData = await commitRes.json();
  const baseTreeSha: string = commitData.tree.sha;

  // Read recursive tree so we skip re-uploading assets already committed on GitHub
  const existingPaths = new Set<string>();
  const treeCheckRes = await fetch(
    `https://api.github.com/repos/${repo}/git/trees/${baseTreeSha}?recursive=1`,
    { headers, cache: 'no-store' },
  );
  if (treeCheckRes.ok) {
    const treeCheckData = await treeCheckRes.json();
    if (Array.isArray(treeCheckData.tree)) {
      for (const entry of treeCheckData.tree) {
        if (entry?.path) existingPaths.add(entry.path);
      }
    }
  }

  const treeEntries: Array<{
    path: string;
    mode: '100644';
    type: 'blob';
    sha: string;
  }> = [];

  let uploadedCount = 0;

  // 2. Create blobs for any new media assets
  for (let i = 0; i < localUploads.length; i++) {
    const u = localUploads[i];
    if (existingPaths.has(u.repoPath)) {
      items[i] = { ...items[i], pct: 100, status: 'Already on GitHub ✓', state: 'done' };
      emit(`Verified ${u.name}`);
      continue;
    }

    items[i] = { ...items[i], pct: 20, status: 'Encoding media...', state: 'active' };
    emit(`Uploading ${u.name} (${i + 1}/${localUploads.length})...`);

    const buf = new Uint8Array(await u.blob.arrayBuffer());
    const b64 = bytesToBase64(buf);

    items[i] = { ...items[i], pct: 55, status: 'Uploading blob to GitHub...', state: 'active' };
    emit(`Uploading ${u.name}...`);

    const blobRes = await fetch(`https://api.github.com/repos/${repo}/git/blobs`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ content: b64, encoding: 'base64' }),
    });
    if (!blobRes.ok) {
      const err = await blobRes.json().catch(() => ({}));
      items[i] = { ...items[i], pct: 100, status: err.message || 'Upload failed', state: 'error' };
      emit('Upload failed');
      throw new Error(err.message || `Failed to upload ${u.name} (HTTP ${blobRes.status})`);
    }
    const blobJson = await blobRes.json();
    treeEntries.push({
      path: u.repoPath,
      mode: '100644',
      type: 'blob',
      sha: blobJson.sha,
    });
    uploadedCount++;
    items[i] = { ...items[i], pct: 100, status: 'Staged ✓', state: 'done' };
    emit(`Staged ${u.name}`);
  }

  // 3. Create blob for public/data/site.json
  const dataIdx = items.length - 1;
  items[dataIdx] = { ...items[dataIdx], pct: 35, status: 'Staging site.json...', state: 'active' };
  emit('Staging portfolio data...');

  const siteBlobRes = await fetch(`https://api.github.com/repos/${repo}/git/blobs`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      content: bytesToBase64(siteBytes),
      encoding: 'base64',
    }),
  });
  if (!siteBlobRes.ok) {
    const err = await siteBlobRes.json().catch(() => ({}));
    items[dataIdx] = { ...items[dataIdx], pct: 100, status: 'Failed', state: 'error' };
    throw new Error(err.message || `Failed to upload site.json (HTTP ${siteBlobRes.status})`);
  }
  const siteBlobJson = await siteBlobRes.json();
  treeEntries.push({
    path: 'public/data/site.json',
    mode: '100644',
    type: 'blob',
    sha: siteBlobJson.sha,
  });

  // 4. Create atomic Git Tree + Commit + update branch ref
  items[dataIdx] = { ...items[dataIdx], pct: 75, status: 'Creating atomic commit...', state: 'active' };
  emit('Creating single atomic commit on GitHub...');

  const newTreeRes = await fetch(`https://api.github.com/repos/${repo}/git/trees`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      base_tree: baseTreeSha,
      tree: treeEntries,
    }),
  });
  if (!newTreeRes.ok) {
    const err = await newTreeRes.json().catch(() => ({}));
    throw new Error(err.message || `Failed to create Git tree (HTTP ${newTreeRes.status})`);
  }
  const newTreeJson = await newTreeRes.json();

  const newCommitRes = await fetch(`https://api.github.com/repos/${repo}/git/commits`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      message: commitMessage,
      tree: newTreeJson.sha,
      parents: [latestCommitSha],
    }),
  });
  if (!newCommitRes.ok) {
    const err = await newCommitRes.json().catch(() => ({}));
    throw new Error(err.message || `Failed to create commit (HTTP ${newCommitRes.status})`);
  }
  const newCommitJson = await newCommitRes.json();

  const updateRefRes = await fetch(
    `https://api.github.com/repos/${repo}/git/refs/heads/${encodeURIComponent(branch)}`,
    {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ sha: newCommitJson.sha, force: false }),
    },
  );
  if (!updateRefRes.ok) {
    const err = await updateRefRes.json().catch(() => ({}));
    throw new Error(err.message || `Failed to update branch ref (HTTP ${updateRefRes.status})`);
  }

  items[dataIdx] = { ...items[dataIdx], pct: 100, status: 'Committed ✓', state: 'done' };
  emit('Published atomically! Vercel is deploying your update.');

  return {
    commitSha: newCommitJson.sha,
    commitUrl: newCommitJson.html_url || `https://github.com/${repo}/commit/${newCommitJson.sha}`,
    uploadedFilesCount: uploadedCount,
  };
}
