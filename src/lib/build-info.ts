// Facts about the build, shown on the site information page: when it was built, which commit and
// branch, and the versions of our main tools. They are worked out in vite.config.ts.
export interface BuildInfo {
	built: string;
	commit: string;
	commitFull: string;
	branch: string;
	node: string;
	packages: Record<string, string>;
}

// Vite replaces __BUILD_INFO__ with the real values at build time (see vite.config.ts)
export const buildInfo: BuildInfo = __BUILD_INFO__;
