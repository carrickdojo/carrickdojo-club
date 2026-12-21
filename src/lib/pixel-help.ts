// The help text for each control in the pixel art tool. It shows in the help line when help mode is
// on and a control is pointed at. Mentors: change the words here, nothing else needs to change.
export const HELP = {
	pencil: 'Pencil: draws one square at a time. Drag to draw a line of squares.',
	eraser: 'Eraser: makes squares see through again. Drag to rub out.',
	fill: 'Fill: click a square to colour it and every touching square of the same colour.',
	dither:
		'Dither: paints every other square, like a chessboard. Good for soft shading between two colours.',
	line: 'Line: drag from where the line starts to where it ends.',
	rect: 'Rectangle: drag from one corner to the opposite corner. Tick Filled to colour it in.',
	shape:
		'Shape: drag a box and the shape fits inside it. Pick circle, triangle, diamond, hexagon, star or heart.',
	stamp:
		'Stamp: pick a little picture from the gallery. It lands on the picture as a piece you can drag, flip, turn and make bigger before you put it down.',
	gallery:
		'The stamp gallery. Pick a group, then a stamp. The Avatar builder makes a whole avatar from parts.',
	layerEye:
		'Show or hide this layer. A hidden layer is also left out of avatars and animated pictures.',
	layerLock: 'Lock this layer so nothing can change it by mistake.',
	layerPick:
		'Draw on this layer. Layers are see through sheets: the top one covers the ones below.',
	layerAdd: 'Add a new empty layer on top of this one (up to 5). Every frame gets it.',
	layerDelete: 'Delete this layer, in every frame.',
	layerMove: 'Move this layer up or down in the pile.',
	layerMerge: 'Join this layer onto the one below it, in every frame.',
	spray:
		'Spray can: hold the button down and move. Paint comes out in a cloud, more the longer you stay.',
	spraySize: 'How wide the cloud of paint is.',
	sprayAmount: 'How much paint comes out at once.',
	gradient:
		'Gradient: drag a line. The picture fades from your first colour to your second along the line. Select a box first to fill only that box.',
	gradientSteps:
		'How many colours the gradient goes through. 2 uses just your two colours; more use the nearest colours in your palette.',
	text: 'Text: type some words, then click where they go. Capital letters and Irish fadas work.',
	textValue: 'The words to write. Small letters come out as capitals.',
	textScale: 'How big each letter pixel is: 1, 2 or 3 times.',
	floatFlip: 'Flip the piece you are placing.',
	floatTurn: 'Turn the piece a quarter turn clockwise.',
	floatBigger: 'Make the piece twice as big. Every pixel becomes a 2 by 2 square.',
	floatSmaller: 'Make the piece half the size again. Only works on a piece made bigger before.',
	select:
		'Select: drag a box round part of the picture. Drag inside the box to move what is in it. Then copy, cut, paste or delete.',
	picker:
		'Colour picker: click a square to use its colour. Tip: hold Alt and click to pick without changing tool.',
	mirror: 'Mirror: everything you draw is copied to the other side, left to right. Good for faces.',
	filled: 'Filled: colour in the whole shape, not just its edge.',
	shapeKind: 'Which shape the Shape tool draws.',
	copy: 'Copy: remember the selected part so you can paste it.',
	cut: 'Cut: copy the selected part, then rub it out.',
	paste: 'Paste: put the copied part into the picture. It floats, so drag it where you want it.',
	remove: 'Delete: rub out everything in the selected box.',
	undo: 'Undo: take back your last change. You can go back 50 changes.',
	redo: 'Redo: bring back a change you undid.',
	flipAcross: 'Flip left-right: turns the whole picture round like a mirror (every layer).',
	flipDown: 'Flip up-down: turns the whole picture upside down.',
	turn: 'Turn: spins the whole picture a quarter turn clockwise.',
	slide: 'Move the whole picture one square. Anything pushed off the edge is lost.',
	colour:
		'A colour. Click to draw with it with the left button, or right-click to draw with it with the right button. The checkerboard square is see through.',
	swatches:
		'The two colours you draw with. The left button draws with the front one, the right button with the one behind. See through rubs out.',
	swap: 'Swap the two colours. Key: X.',
	resetColours: 'Go back to the first palette colour and see through.',
	addColour: 'Add a new colour to your palette (up to 32).',
	presets:
		'Ready-made colours: swaps the first 16 colours for a set. You can undo it. Squares keep their place in the palette, so they change colour.',
	change: 'Change this colour: every square that uses it changes too.',
	zoomIn: 'Zoom in: make the squares bigger on screen. Ctrl and scroll also zooms.',
	zoomOut: 'Zoom out: make the squares smaller on screen.',
	fit: 'Fit: zoom so the whole picture fits the screen.',
	grid: 'Grid: show or hide the thin lines between squares.',
	fullscreen:
		'Full screen: your picture gets the whole screen. The menus hide; point at the very top to bring back the header. Esc leaves.',
	help: 'Help: when on, pointing at anything here tells you what it does.',
	download: 'Download your picture as a PNG file. Pick a bigger size to share it.',
	save: 'Save: keeps your picture on the club site. Ctrl+S does the same.',
	canvas:
		'The picture. Hold Space and drag, or use the middle button, to move around when zoomed in.',
	preview: 'The picture at its real size.',
	partTab:
		'A kind of avatar part: body, face, hat, things to wear, things to hold, belt, or the scene behind.',
	partChoice: 'Click to pick this part. Each small picture shows how your avatar would look.',
	partLock: 'Keep: Randomise will leave this kind of part as it is.',
	partColour: 'The colour of the body.',
	partRandom: 'Randomise: picks a random look. Parts you chose to keep stay the same.',
	partUse:
		'Use these: draws your avatar onto the picture, replacing it. You can undo it, then carry on drawing.',
	framePlay:
		'Play: shows your frames one after another, as an animation. Click the picture to stop.',
	frame: 'A frame. Click to draw on it. A picture can have up to 24 frames.',
	frameAdd: 'Add a frame: a new empty frame after this one.',
	frameCopy: 'Copy this frame: a new frame after this one, starting as a copy. Good for animating.',
	frameDelete: 'Delete this frame. You can undo it.',
	frameMove: 'Move this frame one place earlier or later in the animation.',
	frameTime:
		'Time: how long this frame shows, in thousandths of a second. 1000 is one second. The least is 100.',
	onion: 'Onion skin: shows the frame before this one faintly, to help you draw the next step.',
	import:
		'Import: put a small PNG picture (no bigger than your picture, 32 colours at most, sharp pixels) onto your picture. It stays on this computer and is redrawn as pixels. Then drag it where you want it.'
} as const;

// The help text for the web page tool, shown the same way (see ToolButton.svelte)
export const WEB_HELP = {
	insert: 'Insert: pick a ready-made piece of code or a whole example to start from.',
	sideBySide: 'Side by side: the code on the left and the page on the right.',
	stacked: 'Stacked: the code on top and the page underneath.',
	previewOnly: 'Page only: hide the code and show just the page.',
	fullscreen: 'Full screen: use the whole window. Press Esc to leave.'
} as const;

// The help text for the Python tool, the same way.
export const PYTHON_HELP = {
	sideBySide: 'Side by side: the code on the left and what it prints on the right.',
	stacked: 'Stacked: the code on top and what it prints underneath.',
	outputOnly: 'Output only: hide the code and show just what the program prints.',
	fullscreen: 'Full screen: use the whole window. Press Esc to leave.'
} as const;

// The help text for the typing tool, the same way.
export const TYPING_HELP = {
	punctuation: 'Punctuation: add commas, full stops and other marks to the random words.',
	numbers: 'Numbers: mix some numbers into the random words.',
	time: 'Time: type as much as you can before the clock runs out.',
	quote: 'Quote: type one quote, from the first mark to the name at the end.',
	poem: 'Poem: type a whole poem. Press Enter at the end of each line.',
	poemPick: 'Pick a poem to type, or leave it on any poem.',
	codePick: 'Pick the kind of code to type, or leave it on any code.',
	chooseTexts: 'Choose texts: switch quote categories, poems and kinds of code on or off.',
	quoteLength: 'How long the quote is: short, medium or long.',
	sourceWords: 'Text: random words. Press to switch to quotes.',
	sourceQuotes: 'Text: quotes. Press to switch to random words.',
	fixedText: 'This text is fixed, so punctuation and numbers are off.',
	words: 'Words: type a set number of words, as fast as you can.',
	code: 'Code: type real lines of HTML, CSS, JavaScript or Python.',
	learn: 'Learn: short drills that teach the keys a few at a time.',
	zen: 'Zen: type for as long as you like. No clock and no score.',
	seconds: 'How many seconds the test lasts.',
	wordCount: 'How many words are in the test.',
	language: 'Language: pick the language of the text. The keyboard it is typed on is shown below.',
	restart: 'Start again: new words, and the clock goes back. Esc does the same.',
	again: 'Try again: a new test with the same settings. Enter does the same.',
	save: "Save this session: keep the result in your typing stats. If you don't, it is forgotten.",
	fullscreen: 'Full screen: use the whole window. Press Esc to leave.',
	help: 'Help: turn this help line on or off.'
} as const;
