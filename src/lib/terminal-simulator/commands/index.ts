// Every command the simulator knows. To add one, write it (see any file here) and add it to the list.
import type { Command } from '../types.ts';
import { apt, sudo } from './admin.ts';
import { nano } from './edit.ts';
import { cat, cp, echo, mkdir, mv, rm, touch } from './files.ts';
import { cd, ls, pwd } from './navigation.ts';
import { cowsay, neofetch, tree } from './packages.ts';
import { clear, help, history, reset } from './shell.ts';
import { find, grep, head, tail, wc } from './text.ts';

export const COMMANDS: Command[] = [
	pwd,
	ls,
	cd,
	mkdir,
	touch,
	echo,
	cat,
	cp,
	mv,
	rm,
	grep,
	head,
	tail,
	wc,
	find,
	history,
	clear,
	help,
	reset,
	sudo,
	apt,
	nano,
	cowsay,
	tree,
	neofetch
];
