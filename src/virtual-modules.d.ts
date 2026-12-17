// Modules that Vite makes up while it builds, so TypeScript needs to be told what they hold.
// This file has no imports or exports on purpose: that is what makes the declaration global.

// The fingerprints of the content pages, made by the pageHashes plugin in vite.config.ts
declare module 'virtual:page-hashes' {
	const hashes: Record<string, string>;
	export default hashes;
}
