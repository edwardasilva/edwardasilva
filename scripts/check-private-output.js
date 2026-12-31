/**
 * scripts/check-private-output.js
 * Private Output Isolation Check
 *
 * Author: Edward Silva
 * Creation Date: 31 December, 2026
 * Last Update: 31 December, 2026
 *
 * Walks dist/ and public/ after a build and fails if any path carries a private information
 * folder or file name that must never ship on the public site.
 *
 * File Structure:
 * - Constants: private directory and file patterns
 * - scanDir: walks a directory tree and collects forbidden matches
 * - Main Logic: scans dist/ and public/ and exits non-zero on any hit
 *
 * Where this file is used within the repository:
 * - package.json, as npm run check:private-output and part of npm run build
 *
 * Usage:
 * $ `npm run check:private-output` : Verifies dist/ and public/ contain no private paths
 *
 * Copyright (c) 2026 Edward Silva. All rights reserved.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const C_TARGETS = ['dist', 'public'];
const C_FORBIDDEN_DIRS = new Set(['benched', 'previousjobs', 'story']);
const C_FORBIDDEN_FILE_PATTERNS = [/spacex-interview/i];

/**
 * @brief Recursively collects paths matching private directory or file names
 * @param dir Directory to walk
 * @param base Root directory for relative reporting
 * @param hits List of matching relative paths
 * @return The list of matching relative paths
 */
function scanDir(dir, base, hits = []) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        const rel = path.relative(base, full).replaceAll('\\', '/');
        const lower = entry.name.toLowerCase();

        if (entry.isDirectory()) {
            if (C_FORBIDDEN_DIRS.has(lower)) {
                hits.push(rel);
                continue;
            }
            scanDir(full, base, hits);
        } else if (C_FORBIDDEN_FILE_PATTERNS.some((pattern) => pattern.test(entry.name))) {
            hits.push(rel);
        }
    }

    return hits;
}

const distDir = path.join(ROOT_DIR, 'dist');
if (!fs.existsSync(distDir)) {
    console.error('[ERROR] dist/ is missing. Run npm run build first.');
    process.exit(1);
}

const found = [];

for (const target of C_TARGETS) {
    const targetDir = path.join(ROOT_DIR, target);
    if (fs.existsSync(targetDir)) {
        for (const hit of scanDir(targetDir, ROOT_DIR)) {
            found.push(hit);
        }
    }
}

if (found.length > 0) {
    for (const hit of found) {
        console.error(`[ERROR] Private path found in build output: ${hit}`);
    }
    process.exit(1);
}

console.log('[OK] No private information paths found in dist/ or public/.');
