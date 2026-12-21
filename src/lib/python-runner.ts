// The page that goes inside the Python frame, and the scripts that run in it. Read python.ts first:
// it explains how Python runs here. This file holds no secrets. It is used by PythonFrame.svelte.
//
// There are three layers, from the outside in:
// 1. The frame (sandboxed, no network): its script starts the worker, and passes messages between
//    the worker and the page around it. It gathers the printed text into bigger pieces so a
//    program that prints a lot does not flood the page.
// 2. The worker: loads Pyodide (from our own site) and runs the program each time it is told to.
// 3. The runner, written in Python: runs the program with its own copy of print and input, and
//    tells the worker how it ended.
//
// The member's code never goes into this page. It is sent as a message each time, so the same
// frame can run again and again without loading Python again.
import { MAX_OUTPUT, policy, pyodideBase } from '#lib/python.ts';

// The runner, in Python. `_run` runs one program and returns how it ended: ['done'],
// ['need-input'], ['flood'] or ['error', name, message, line]. `emit(text, is_error)` shows text.
//
// Replay (see python.ts): `inputs` are the answers given so far and `skip` is how many letters of
// output the page already shows. Everything the program prints counts towards `skip`, and only
// what comes after it is sent. input() shows its question, and when it has an answer it shows the
// answer too (as a terminal does). When it has none left it stops the program with _NeedInput.
// _NeedInput and _Flood are BaseException, so an `except Exception` in the program cannot catch them.
// `quiet` is for checking a challenge: input() then shows neither the question nor the answer, so
// only what the program prints itself is left to compare.
const RUNNER_PY = String.raw`
import sys, builtins, random, traceback

class _NeedInput(BaseException):
    pass

class _Flood(BaseException):
    pass

def _run(code, inputs, skip, seed, emit, quiet):
    total = 0
    used = 0

    def put(text, is_error):
        nonlocal total
        before = total
        total += len(text)
        if total > skip:
            emit(text[max(0, skip - before):], is_error)
        if total > ${MAX_OUTPUT}:
            raise _Flood()

    class Out:
        def __init__(self, is_error):
            self.is_error = is_error
        def write(self, text):
            text = str(text)
            put(text, self.is_error)
            return len(text)
        def flush(self):
            pass
        def isatty(self):
            return False

    def fake_input(prompt=''):
        nonlocal used
        if not quiet:
            put(str(prompt), False)
        if used < len(inputs):
            answer = str(inputs[used])
            used += 1
            if not quiet:
                put(answer + '\n', False)
            return answer
        raise _NeedInput()

    old = (sys.stdout, sys.stderr, builtins.input)
    sys.stdout, sys.stderr, builtins.input = Out(False), Out(True), fake_input
    random.seed(seed)
    try:
        program = compile(code, '<your program>', 'exec')
        exec(program, {'__name__': '__main__', '__builtins__': builtins})
        return ['done']
    except _NeedInput:
        return ['need-input']
    except _Flood:
        return ['flood']
    except SystemExit:
        return ['done']
    except BaseException as error:
        line = None
        if isinstance(error, SyntaxError):
            line = error.lineno
            message = error.msg
        else:
            message = str(error)
            for frame in traceback.extract_tb(error.__traceback__):
                if frame.filename == '<your program>':
                    line = frame.lineno
        return ['error', type(error).__name__, message, line]
    finally:
        sys.stdout, sys.stderr, builtins.input = old
`;

// The worker's script. It starts when it is told 'init' and then runs the program each time it is
// told 'run'. `RUNNER` (the Python above) is put in front of this text before it is used.
const WORKER_BODY = `
var pyodide = null;
var runPy = null;
function send(message) { message.py = true; self.postMessage(message); }
self.onmessage = function (event) {
	var m = event.data;
	if (m.type === 'init') init(m.base);
	else if (m.type === 'run') run(m);
};
async function init(base) {
	try {
		importScripts(base + 'pyodide.js');
		pyodide = await loadPyodide({ indexURL: base });
		pyodide.runPython(RUNNER);
		runPy = pyodide.globals.get('_run');
		send({ type: 'ready' });
	} catch (error) {
		send({ type: 'failed', message: String((error && error.message) || error) });
	}
}
function run(m) {
	send({ type: 'running' });
	var inputs = pyodide.toPy(m.inputs);
	try {
		var result = runPy(m.code, inputs, m.skip, m.seed, function (text, err) {
			send({ type: 'out', text: text, err: err });
		}, m.quiet);
		var how = result.toJs();
		result.destroy();
		if (how[0] === 'need-input') send({ type: 'need-input' });
		else if (how[0] === 'flood') send({ type: 'flood' });
		else if (how[0] === 'error') {
			send({ type: 'error', name: how[1], message: how[2], line: how[3] || undefined });
			send({ type: 'done' });
		} else send({ type: 'done' });
	} catch (error) {
		send({ type: 'error', name: 'Error', message: String((error && error.message) || error) });
		send({ type: 'done' });
	} finally {
		inputs.destroy();
	}
}
`;

// The frame's script. It makes the worker when the frame opens, so Python starts loading at once.
// WORKER and BASE are put in front of this text before it is used.
const FRAME_BODY = `
(function () {
	var worker = null;
	var ready = false;
	var waiting = null;
	var pending = [];
	var timer = 0;
	function toPage(message) { message.py = true; parent.postMessage(message, '*'); }
	// Printed text arrives in many small pieces. Join the ones that follow each other and send
	// them together, so the page only has to draw about sixty times a second at most.
	function sendOutput() {
		timer = 0;
		var joined = [];
		pending.forEach(function (piece) {
			var last = joined[joined.length - 1];
			if (last && last.err === piece.err) last.text += piece.text;
			else joined.push({ text: piece.text, err: piece.err });
		});
		pending = [];
		joined.forEach(function (piece) { toPage({ type: 'out', text: piece.text, err: piece.err }); });
	}
	try {
		var url = URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' }));
		worker = new Worker(url);
	} catch (error) {
		toPage({ type: 'failed', message: 'This browser could not start Python here.' });
		return;
	}
	worker.onmessage = function (event) {
		var m = event.data;
		if (!m || m.py !== true) return;
		if (m.type === 'out') {
			pending.push(m);
			if (!timer) timer = setTimeout(sendOutput, 16);
			return;
		}
		if (timer) { clearTimeout(timer); sendOutput(); }
		if (m.type === 'ready') {
			ready = true;
			if (waiting) { worker.postMessage(waiting); waiting = null; }
		}
		toPage(m);
	};
	worker.onerror = function (event) {
		toPage({ type: 'failed', message: event.message || 'Python stopped working.' });
	};
	worker.postMessage({ type: 'init', base: BASE });
	// A run request from the page. Only the page around the frame may send one.
	addEventListener('message', function (event) {
		if (event.source !== parent) return;
		var m = event.data;
		if (!m || m.py !== 'run') return;
		var job = {
			type: 'run',
			code: String(m.code),
			inputs: Array.isArray(m.inputs) ? m.inputs.map(String) : [],
			skip: Math.floor(Number(m.skip)) || 0,
			seed: Math.floor(Number(m.seed)) || 0,
			quiet: m.quiet === true
		};
		if (ready) worker.postMessage(job);
		else waiting = job;
	});
})();
`;

// Puts a value in a script as text. A "<" is written another way so the text can never end the
// <script> block early.
const literal = (value: string): string => JSON.stringify(value).replaceAll('<', '\\u003c');

// The whole page for the frame. `origin` is the address the site is running on, where the Pyodide
// files are. The page holds no code of a member's, so it is the same every time.
export function buildFrameDoc(origin: string): string {
	const worker = `var RUNNER = ${literal(RUNNER_PY)};\n${WORKER_BODY}`;
	const script = `var WORKER = ${literal(worker)};\nvar BASE = ${literal(pyodideBase(origin))};\n${FRAME_BODY}`;
	return (
		'<!doctype html><html><head>' +
		`<meta http-equiv="Content-Security-Policy" content="${policy(origin)}">` +
		`<script>${script}</script></head><body></body></html>`
	);
}
