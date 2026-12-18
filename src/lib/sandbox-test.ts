// A page that tries to break out of the sandbox, to show it can't. It is the starting code on the
// sandbox check page (/projects/sandbox-test). Every line it prints should say PASS. It is a
// string because it is a whole web page, with its own script tag, that goes inside the frame.
export const SANDBOX_TEST = `<h1>Sandbox check</h1>
<p>Open the console below. Every line should say PASS.</p>
<script>
function check(name, blocked) {
	console.log((blocked ? 'PASS' : 'FAIL') + ': ' + name);
}
function tryIt(name, fn) {
	try { check(name, fn() === true); } catch (e) { check(name, true); }
}

tryIt('cannot read the site cookies', function () { return document.cookie === undefined; });
tryIt('cannot use the site storage', function () { return localStorage === undefined; });
tryIt('cannot reach the page around it', function () { return parent.document === undefined; });
tryIt('cannot open a new window', function () { return window.open('/') === null; });

function checkAsync(name, request) {
	request.then(function () { check(name, false); }, function () { check(name, true); });
}
checkAsync('cannot talk to the club site', fetch('/api/session'));
checkAsync('cannot talk to the internet', fetch('https://example.com/'));
checkAsync('cannot use a web socket', new Promise(function (ok, no) {
	try { var s = new WebSocket('wss://example.com'); s.onopen = ok; s.onerror = no; } catch (e) { no(e); }
}));
</script>`;
