// The code editor (CodeMirror 6), set up for our projects. It is loaded only on the pages that
// need it, because it is a big library. `CodeEditor.svelte` is the part that goes on a page.
import { css } from '@codemirror/lang-css';
import { html } from '@codemirror/lang-html';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { indentUnit, syntaxTree } from '@codemirror/language';
import { linter, lintGutter, type Diagnostic } from '@codemirror/lint';
import { Compartment, EditorState, Prec } from '@codemirror/state';
import { oneDark } from '@codemirror/theme-one-dark';
import { EditorView, keymap } from '@codemirror/view';
import { basicSetup } from 'codemirror';

export type EditorLanguage = 'html' | 'css' | 'javascript' | 'python';

export type EditorOptions = {
	// Where the editor goes
	parent: HTMLElement;
	// The starting text
	doc: string;
	language: EditorLanguage;
	// True for people who may look but not change
	readOnly: boolean;
	// True for the night theme
	dark: boolean;
	onChange: (doc: string) => void;
	// Ctrl+Enter (or Cmd+Enter) and Ctrl+S (or Cmd+S)
	onRun: () => void;
	onSave: () => void;
};

export type Editor = {
	// Puts text where the cursor is (or over the selected text)
	insert: (text: string) => void;
	// Adds text at the very end
	append: (text: string) => void;
	// Replaces everything
	setDoc: (text: string) => void;
	setDark: (dark: boolean) => void;
	destroy: () => void;
};

// The rules for each language: colours, autocomplete (tags, properties, keywords) and brackets
const languages = {
	html: () => html(),
	css: () => css(),
	javascript: () => javascript(),
	python: () => python()
};

// Underlines code the editor's own parser could not understand, such as a missing bracket, quote or
// closing tag. It is not a full check, but it catches the typos beginners make most.
const syntaxErrors = linter((view): Diagnostic[] => {
	const found: Diagnostic[] = [];
	const end = view.state.doc.length;
	syntaxTree(view.state).iterate({
		enter(node) {
			if (!node.type.isError || found.length >= 50) return;
			found.push({
				from: Math.min(node.from, end),
				to: Math.min(Math.max(node.to, node.from + 1), end),
				severity: 'error',
				message: 'Something looks wrong here. Check for a missing bracket, quote or closing tag.'
			});
		}
	});
	return found;
});

// Fills its box, with scrolling inside, and uses the page's monospace font
const base = EditorView.theme({
	'&': { height: '100%', fontSize: '0.95rem' },
	'.cm-scroller': { fontFamily: 'var(--font-mono, ui-monospace, monospace)', overflow: 'auto' }
});

export function createEditor(options: EditorOptions): Editor {
	// A compartment is a slot that can be swapped later, here for day and night
	const theme = new Compartment();
	const view = new EditorView({
		parent: options.parent,
		state: EditorState.create({
			doc: options.doc,
			extensions: [
				basicSetup,
				languages[options.language](),
				// Python is written with four spaces for each step in
				...(options.language === 'python' ? [indentUnit.of('    ')] : []),
				syntaxErrors,
				lintGutter(),
				base,
				theme.of(options.dark ? oneDark : []),
				EditorState.readOnly.of(options.readOnly),
				EditorView.updateListener.of((update) => {
					if (update.docChanged) options.onChange(update.state.doc.toString());
				}),
				// Prec.highest makes these keys win over the editor's own
				Prec.highest(
					keymap.of([
						{
							key: 'Mod-Enter',
							run: () => {
								options.onRun();
								return true;
							}
						},
						{
							key: 'Mod-s',
							run: () => {
								options.onSave();
								return true;
							}
						}
					])
				)
			]
		})
	});
	return {
		insert: (text) => {
			view.dispatch(view.state.replaceSelection(text), { scrollIntoView: true });
		},
		append: (text) => {
			const end = view.state.doc.length;
			view.dispatch({
				changes: { from: end, insert: text },
				selection: { anchor: end + text.length },
				scrollIntoView: true
			});
		},
		setDoc: (text) => {
			view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } });
		},
		setDark: (dark) => view.dispatch({ effects: theme.reconfigure(dark ? oneDark : []) }),
		destroy: () => view.destroy()
	};
}
