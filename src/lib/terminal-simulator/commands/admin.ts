// Running as the administrator: `sudo` and `apt` with a small pretend list of packages.
// Nothing is downloaded. Installing a package only switches on its command.
import type { Command } from '../types.ts';
import { Output } from './helpers.ts';

interface Package {
	name: string;
	version: string;
	arch: string;
	description: string;
	// Kilobytes to download and to keep on the disk (made-up, but about right)
	download: number;
	disk: number;
	section: string;
}

export const PACKAGES: Package[] = [
	{
		name: 'cowsay',
		version: '3.03+dfsg2-8',
		arch: 'all',
		description: 'configurable talking cow',
		download: 17.4,
		disk: 90.1,
		section: 'games'
	},
	{
		name: 'nano',
		version: '7.2-2build1',
		arch: 'amd64',
		description: 'small, friendly text editor inspired by Pico',
		download: 280,
		disk: 880,
		section: 'editors'
	},
	{
		name: 'neofetch',
		version: '7.1.0-4',
		arch: 'all',
		description: 'shows Linux system information with distribution logo',
		download: 85.2,
		disk: 340,
		section: 'utils'
	},
	{
		name: 'tree',
		version: '2.1.1-2ubuntu3',
		arch: 'amd64',
		description: 'displays directory tree, in color',
		download: 47.1,
		disk: 124,
		section: 'utils'
	}
];

// What is installed at the start (and after `reset`)
export const DEFAULT_PACKAGES = ['nano'];

const find = (name: string) => PACKAGES.find((p) => p.name === name);
const size = (kilobytes: number) =>
	kilobytes >= 1000 ? `${(kilobytes / 1000).toFixed(1)} MB` : `${kilobytes.toFixed(1)} kB`;

const WARNING =
	'\nWARNING: apt does not have a stable CLI interface. Use with caution in scripts.\n\n';
const READING = ['Reading package lists... Done', 'Building dependency tree... Done'];
const SUMMARY = (upgraded: number, added: number, removed: number) =>
	`${upgraded} upgraded, ${added} newly installed, ${removed} to remove and 0 not upgraded.`;

export const sudo: Command = {
	name: 'sudo',
	summary: 'Run a command as the administrator',
	usage: 'sudo COMMAND [ARGUMENT]...',
	// The engine runs the command after `sudo`; this only runs when there is none
	run: () => ({ stderr: 'usage: sudo COMMAND [ARGUMENT]...\n', status: 1 })
};

export const apt: Command = {
	name: 'apt',
	summary: 'Install and remove programs (needs sudo for that)',
	usage: 'apt COMMAND [PACKAGE]...',
	options: [
		['update', 'get the newest list of packages'],
		['upgrade', 'update the programs you have'],
		['install', 'install packages'],
		['remove', 'remove packages'],
		['search', 'look for a package by a word in its name or description'],
		['list', 'list packages (add --installed for the ones you have)'],
		['show', 'show details of a package'],
		['-y', 'say yes to every question (the simulator always does)']
	],
	run: ({ args, tty, state, elevated }) => {
		const out = new Output();
		const flags = args.filter((a) => a.startsWith('-'));
		const [action, ...names] = args.filter((a) => !a.startsWith('-'));
		const known = ['-y', '--yes', '--assume-yes', '--installed'];
		const unknown = flags.find((flag) => !known.includes(flag));
		const assumeYes = flags.some((flag) => ['-y', '--yes', '--assume-yes'].includes(flag));

		// Real apt warns on stderr when its output is piped or saved, because scripts should not use it
		const finish = () => {
			if (!tty) out.stderr = WARNING + out.stderr;
			return out.result();
		};
		const refuse = (...messages: string[]) => {
			for (const message of messages) out.stderr += `${message}\n`;
			out.status = 100;
			return finish();
		};
		const needsRoot = () =>
			action === 'update'
				? [
						'E: Could not open lock file /var/lib/apt/lists/lock - open (13: Permission denied)',
						'E: Unable to lock directory /var/lib/apt/lists/'
					]
				: [
						'E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)',
						'E: Unable to acquire the dpkg frontend lock (/var/lib/dpkg/lock-frontend), are you root?'
					];

		if (unknown) {
			return refuse(
				`E: Command line option '${unknown}' is not understood in combination with the other options.`
			);
		}
		if (action === undefined) {
			out.out('Usage: apt COMMAND [PACKAGE]...');
			out.out('Commands: update, upgrade, install, remove, search, list, show');
			out.out('Add --help for more. Changing programs needs sudo, for example: sudo apt update');
			return finish();
		}

		if (['update', 'upgrade', 'install', 'remove'].includes(action) && !elevated) {
			if (action === 'update') out.out(READING[0] ?? '');
			return refuse(...needsRoot());
		}

		if (action === 'update') {
			out.out('Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease');
			out.out('Hit:2 http://archive.ubuntu.com/ubuntu noble-updates InRelease');
			for (const line of [...READING, 'Reading state information... Done']) out.out(line);
			out.out('All packages are up to date.');
			return finish();
		}

		if (action === 'upgrade') {
			for (const line of [...READING, 'Reading state information... Done']) out.out(line);
			out.out('Calculating upgrade... Done');
			out.out(SUMMARY(0, 0, 0));
			return finish();
		}

		if (action === 'install' || action === 'remove') {
			const unique = [...new Set(names)];
			const missing = unique.find((name) => !find(name));
			if (missing) return refuse(`E: Unable to locate package ${missing}`);
			for (const line of [...READING, 'Reading state information... Done']) out.out(line);

			if (action === 'install') {
				const fresh = unique.filter((name) => !state.installed.includes(name));
				for (const name of unique) {
					const pkg = find(name);
					if (pkg && !fresh.includes(name)) {
						out.out(`${name} is already the newest version (${pkg.version}).`);
					}
				}
				if (fresh.length === 0) {
					out.out(SUMMARY(0, 0, 0));
					return finish();
				}
				const chosen = fresh.flatMap((name) => find(name) ?? []);
				out.out('The following NEW packages will be installed:');
				out.out(`  ${fresh.join(' ')}`);
				out.out(SUMMARY(0, chosen.length, 0));
				const download = chosen.reduce((sum, p) => sum + p.download, 0);
				const disk = chosen.reduce((sum, p) => sum + p.disk, 0);
				out.out(`Need to get ${size(download)} of archives.`);
				out.out(`After this operation, ${size(disk)} of additional disk space will be used.`);
				if (!assumeYes) out.out('Do you want to continue? [Y/n] Y');
				chosen.forEach((p, index) => {
					out.out(
						`Get:${index + 1} http://archive.ubuntu.com/ubuntu noble/universe ${p.arch} ${p.name} ${p.version} [${size(p.download)}]`
					);
				});
				out.out(`Fetched ${size(download)} in 0s (${Math.round(download * 3)} kB/s)`);
				for (const p of chosen) {
					out.out(`Selecting previously unselected package ${p.name}.`);
					out.out('(Reading database ... 200000 files and directories currently installed.)');
					out.out(`Preparing to unpack .../${p.name}_${p.version}_${p.arch}.deb ...`);
					out.out(`Unpacking ${p.name} (${p.version}) ...`);
				}
				for (const p of chosen) out.out(`Setting up ${p.name} (${p.version}) ...`);
				state.installed = [...state.installed, ...fresh].sort();
				return finish();
			}

			const gone = unique.filter((name) => state.installed.includes(name));
			for (const name of unique) {
				if (!gone.includes(name)) out.out(`Package '${name}' is not installed, so not removed`);
			}
			if (gone.length === 0) {
				out.out(SUMMARY(0, 0, 0));
				return finish();
			}
			const chosen = gone.flatMap((name) => find(name) ?? []);
			out.out('The following packages will be REMOVED:');
			out.out(`  ${gone.join(' ')}`);
			out.out(SUMMARY(0, 0, chosen.length));
			out.out(
				`After this operation, ${size(chosen.reduce((sum, p) => sum + p.disk, 0))} disk space will be freed.`
			);
			if (!assumeYes) out.out('Do you want to continue? [Y/n] Y');
			out.out('(Reading database ... 200000 files and directories currently installed.)');
			for (const p of chosen) out.out(`Removing ${p.name} (${p.version}) ...`);
			state.installed = state.installed.filter((name) => !gone.includes(name));
			return finish();
		}

		if (action === 'search') {
			if (names.length === 0) return refuse('E: You must give at least one search pattern');
			out.out('Sorting... Done');
			out.out('Full Text Search... Done');
			for (const p of PACKAGES) {
				const text = `${p.name} ${p.description}`.toLowerCase();
				if (!names.every((word) => text.includes(word.toLowerCase()))) continue;
				const mark = state.installed.includes(p.name) ? ' [installed]' : '';
				out.out(`${p.name}/noble ${p.version} ${p.arch}${mark}`);
				out.out(`  ${p.description}`);
				out.out('');
			}
			return finish();
		}

		if (action === 'list') {
			out.out('Listing... Done');
			const onlyInstalled = flags.includes('--installed');
			for (const p of PACKAGES) {
				const installed = state.installed.includes(p.name);
				if (onlyInstalled && !installed) continue;
				out.out(
					installed
						? `${p.name}/noble,now ${p.version} ${p.arch} [installed]`
						: `${p.name}/noble ${p.version} ${p.arch}`
				);
			}
			return finish();
		}

		if (action === 'show') {
			const shown = names.flatMap((name) => find(name) ?? []);
			const missing = names.find((name) => !find(name));
			if (missing) out.stderr += `N: Unable to locate package ${missing}\n`;
			if (shown.length === 0) return refuse('E: No packages found');
			for (const p of shown) {
				out.out(`Package: ${p.name}`);
				out.out(`Version: ${p.version}`);
				out.out(`Section: ${p.section}`);
				out.out(`Installed-Size: ${size(p.disk)}`);
				out.out(`Download-Size: ${size(p.download)}`);
				out.out(`Description: ${p.description}`);
				out.out('');
			}
			return finish();
		}

		return refuse(`E: Invalid operation ${action}`);
	}
};
