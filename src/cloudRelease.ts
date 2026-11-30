// Build-time Clipline Cloud release lookup.
//
// Docs pages write `@@CLOUD_VERSION@@` (for example `1.3.8`), `@@CLOUD_MINOR@@` (`1.3`), or
// `@@CLOUD_TAG@@` (`v1.3.8`) instead of a hard-coded release. The build resolves the latest GitHub
// release of Clipline-CC/clipline-cloud once and substitutes it in text, inline code, code blocks,
// and link URLs (write `@@!CLOUD_VERSION@@` to show a token literally), so the docs never go stale when a new server release ships. The resolved release is
// also written to `cloud-release.json` in the site output so the scheduled deploy workflow can tell
// whether the published site is behind the latest release.

import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import type {Plugin} from '@docusaurus/types';

export const CLOUD_REPOSITORY = 'Clipline-CC/clipline-cloud';

export type CloudRelease = {
  version: string;
  minor: string;
  tag: string;
};

const RELEASE_TAG = /^v(\d+)\.(\d+)\.(\d+)$/;

export function parseCloudReleaseTag(tag: string): CloudRelease {
  const match = RELEASE_TAG.exec(tag.trim());
  if (!match) {
    throw new Error(`Clipline Cloud release tag "${tag}" is not vMAJOR.MINOR.PATCH`);
  }
  const [, major, minor, patch] = match;
  return {
    version: `${major}.${minor}.${patch}`,
    minor: `${major}.${minor}`,
    tag: `v${major}.${minor}.${patch}`,
  };
}

async function fetchLatestTag(): Promise<string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'clipline-docs-build',
  };
  const token = process.env.GITHUB_TOKEN;
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`https://api.github.com/repos/${CLOUD_REPOSITORY}/releases/latest`, {
    headers,
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    throw new Error(`GitHub returned ${response.status} for the latest Clipline Cloud release`);
  }
  const body = (await response.json()) as {tag_name?: unknown};
  if (typeof body.tag_name !== 'string') {
    throw new Error('GitHub latest-release response has no tag_name');
  }
  return body.tag_name;
}

/**
 * Resolve the release to document. `CLIPLINE_CLOUD_TAG` overrides the lookup (offline builds,
 * previews). A failed lookup fails CI builds so a stale version is never deployed silently; local
 * builds fall back to a visible placeholder.
 */
export async function resolveCloudRelease(): Promise<CloudRelease> {
  const override = process.env.CLIPLINE_CLOUD_TAG;
  if (override) return parseCloudReleaseTag(override);
  try {
    return parseCloudReleaseTag(await fetchLatestTag());
  } catch (error) {
    if (process.env.CI) {
      throw new Error(`Could not resolve the latest Clipline Cloud release: ${String(error)}`);
    }
    console.warn(
      `[cloud-release] ${String(error)}. Using placeholder versions; set CLIPLINE_CLOUD_TAG=vX.Y.Z to preview a real one.`,
    );
    return {version: 'X.Y.Z', minor: 'X.Y', tag: 'vX.Y.Z'};
  }
}

function substitute(value: string, release: CloudRelease): string {
  return value
    .replace(/@@CLOUD_VERSION@@/g, release.version)
    .replace(/@@CLOUD_MINOR@@/g, release.minor)
    .replace(/@@CLOUD_TAG@@/g, release.tag)
    // `@@!CLOUD_VERSION@@` is the escape for showing a token literally, as the docs about tokens do.
    .replace(/@@!CLOUD_(VERSION|MINOR|TAG)@@/g, '@@CLOUD_$1@@');
}

type MdastNode = {
  type: string;
  value?: unknown;
  url?: unknown;
  children?: MdastNode[];
};

/** Remark plugin that replaces the `@@CLOUD_*@@` tokens with the resolved release. */
export function remarkCloudRelease(options: {release: CloudRelease}) {
  const {release} = options;
  const visit = (node: MdastNode) => {
    if (
      (node.type === 'text' || node.type === 'inlineCode' || node.type === 'code') &&
      typeof node.value === 'string'
    ) {
      node.value = substitute(node.value, release);
    }
    if ((node.type === 'link' || node.type === 'definition') && typeof node.url === 'string') {
      node.url = substitute(node.url, release);
    }
    node.children?.forEach(visit);
  };
  return (tree: MdastNode) => visit(tree);
}

/** Writes `cloud-release.json` next to the built site for the deploy workflow's freshness check. */
export function cloudReleaseManifestPlugin(release: CloudRelease): Plugin {
  return {
    name: 'cloud-release-manifest',
    async postBuild({outDir}) {
      await writeFile(join(outDir, 'cloud-release.json'), `${JSON.stringify(release, null, 2)}\n`);
    },
  };
}
