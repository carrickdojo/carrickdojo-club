// The same icons in the Phosphor set (MIT, https://phosphoricons.com). Only loaded when a member chooses it.
import type { Component } from 'svelte';
import type { IconName } from '#lib/icons/lucide.ts';
import Alarm from 'phosphor-svelte/lib/Alarm';
import ArrowDown from 'phosphor-svelte/lib/ArrowDown';
import ArrowLeft from 'phosphor-svelte/lib/ArrowLeft';
import ArrowsLeftRight from 'phosphor-svelte/lib/ArrowsLeftRight';
import ArrowRight from 'phosphor-svelte/lib/ArrowRight';
import ArrowUp from 'phosphor-svelte/lib/ArrowUp';
import At from 'phosphor-svelte/lib/At';
import Medal from 'phosphor-svelte/lib/Medal';
import Intersect from 'phosphor-svelte/lib/Intersect';
import BookOpen from 'phosphor-svelte/lib/BookOpen';
import Robot from 'phosphor-svelte/lib/Robot';
import Selection from 'phosphor-svelte/lib/Selection';
import Bug from 'phosphor-svelte/lib/Bug';
import CalendarCheck from 'phosphor-svelte/lib/CalendarCheck';
import CalendarDots from 'phosphor-svelte/lib/CalendarDots';
import ChartBar from 'phosphor-svelte/lib/ChartBar';
import Check from 'phosphor-svelte/lib/Check';
import CaretDown from 'phosphor-svelte/lib/CaretDown';
import CaretUp from 'phosphor-svelte/lib/CaretUp';
import CheckCircle from 'phosphor-svelte/lib/CheckCircle';
import Question from 'phosphor-svelte/lib/Question';
import XCircle from 'phosphor-svelte/lib/XCircle';
import ClipboardText from 'phosphor-svelte/lib/ClipboardText';
import Clipboard from 'phosphor-svelte/lib/Clipboard';
import Clock from 'phosphor-svelte/lib/Clock';
import Columns from 'phosphor-svelte/lib/Columns';
import Compass from 'phosphor-svelte/lib/Compass';
import Copy from 'phosphor-svelte/lib/Copy';
import CopySimple from 'phosphor-svelte/lib/CopySimple';
import DownloadSimple from 'phosphor-svelte/lib/DownloadSimple';
import Eraser from 'phosphor-svelte/lib/Eraser';
import ArrowsOut from 'phosphor-svelte/lib/ArrowsOut';
import ArrowSquareOut from 'phosphor-svelte/lib/ArrowSquareOut';
import Eye from 'phosphor-svelte/lib/Eye';
import EyeSlash from 'phosphor-svelte/lib/EyeSlash';
import FileDashed from 'phosphor-svelte/lib/FileDashed';
import FileCode from 'phosphor-svelte/lib/FileCode';
import FilePlus from 'phosphor-svelte/lib/FilePlus';
import FileText from 'phosphor-svelte/lib/FileText';
import FileX from 'phosphor-svelte/lib/FileX';
import FilmStrip from 'phosphor-svelte/lib/FilmStrip';
import FlipHorizontal from 'phosphor-svelte/lib/FlipHorizontal';
import FlipVertical from 'phosphor-svelte/lib/FlipVertical';
import ArrowsInLineHorizontal from 'phosphor-svelte/lib/ArrowsInLineHorizontal';
import Folder from 'phosphor-svelte/lib/Folder';
import GameController from 'phosphor-svelte/lib/GameController';
import GitCommit from 'phosphor-svelte/lib/GitCommit';
import GitDiff from 'phosphor-svelte/lib/GitDiff';
import Eyeglasses from 'phosphor-svelte/lib/Eyeglasses';
import Globe from 'phosphor-svelte/lib/Globe';
import GraduationCap from 'phosphor-svelte/lib/GraduationCap';
import GridNine from 'phosphor-svelte/lib/GridNine';
import HandHeart from 'phosphor-svelte/lib/HandHeart';
import HardHat from 'phosphor-svelte/lib/HardHat';
import Hash from 'phosphor-svelte/lib/Hash';
import Image from 'phosphor-svelte/lib/Image';
import Images from 'phosphor-svelte/lib/Images';
import Tray from 'phosphor-svelte/lib/Tray';
import Info from 'phosphor-svelte/lib/Info';
import Key from 'phosphor-svelte/lib/Key';
import Keyboard from 'phosphor-svelte/lib/Keyboard';
import Translate from 'phosphor-svelte/lib/Translate';
import Stack from 'phosphor-svelte/lib/Stack';
import Lightbulb from 'phosphor-svelte/lib/Lightbulb';
import List from 'phosphor-svelte/lib/List';
import ListChecks from 'phosphor-svelte/lib/ListChecks';
import Lock from 'phosphor-svelte/lib/Lock';
import LockOpen from 'phosphor-svelte/lib/LockOpen';
import SignOut from 'phosphor-svelte/lib/SignOut';
import Envelope from 'phosphor-svelte/lib/Envelope';
import MapPin from 'phosphor-svelte/lib/MapPin';
import CornersOut from 'phosphor-svelte/lib/CornersOut';
import MedalMilitary from 'phosphor-svelte/lib/MedalMilitary';
import GitMerge from 'phosphor-svelte/lib/GitMerge';
import ChatCircle from 'phosphor-svelte/lib/ChatCircle';
import CornersIn from 'phosphor-svelte/lib/CornersIn';
import ArrowsIn from 'phosphor-svelte/lib/ArrowsIn';
import Monitor from 'phosphor-svelte/lib/Monitor';
import MonitorPlay from 'phosphor-svelte/lib/MonitorPlay';
import Moon from 'phosphor-svelte/lib/Moon';
import PaintBucket from 'phosphor-svelte/lib/PaintBucket';
import Palette from 'phosphor-svelte/lib/Palette';
import SidebarSimple from 'phosphor-svelte/lib/SidebarSimple';
import Pause from 'phosphor-svelte/lib/Pause';
import Pencil from 'phosphor-svelte/lib/Pencil';
import Phone from 'phosphor-svelte/lib/Phone';
import Eyedropper from 'phosphor-svelte/lib/Eyedropper';
import Play from 'phosphor-svelte/lib/Play';
import Plus from 'phosphor-svelte/lib/Plus';
import PresentationChart from 'phosphor-svelte/lib/PresentationChart';
import PuzzlePiece from 'phosphor-svelte/lib/PuzzlePiece';
import Quotes from 'phosphor-svelte/lib/Quotes';
import ArrowUUpRight from 'phosphor-svelte/lib/ArrowUUpRight';
import ArrowCounterClockwise from 'phosphor-svelte/lib/ArrowCounterClockwise';
import ArrowClockwise from 'phosphor-svelte/lib/ArrowClockwise';
import Rows from 'phosphor-svelte/lib/Rows';
import ArrowsOutSimple from 'phosphor-svelte/lib/ArrowsOutSimple';
import Scissors from 'phosphor-svelte/lib/Scissors';
import Scroll from 'phosphor-svelte/lib/Scroll';
import MagnifyingGlass from 'phosphor-svelte/lib/MagnifyingGlass';
import PaperPlaneTilt from 'phosphor-svelte/lib/PaperPlaneTilt';
import Gear from 'phosphor-svelte/lib/Gear';
import Shapes from 'phosphor-svelte/lib/Shapes';
import ShareNetwork from 'phosphor-svelte/lib/ShareNetwork';
import ShieldCheck from 'phosphor-svelte/lib/ShieldCheck';
import ArrowsInSimple from 'phosphor-svelte/lib/ArrowsInSimple';
import Shuffle from 'phosphor-svelte/lib/Shuffle';
import Prohibit from 'phosphor-svelte/lib/Prohibit';
import Smiley from 'phosphor-svelte/lib/Smiley';
import SprayBottle from 'phosphor-svelte/lib/SprayBottle';
import Square from 'phosphor-svelte/lib/Square';
import Stamp from 'phosphor-svelte/lib/Stamp';
import Sun from 'phosphor-svelte/lib/Sun';
import Terminal from 'phosphor-svelte/lib/Terminal';
import Trash from 'phosphor-svelte/lib/Trash';
import Trophy from 'phosphor-svelte/lib/Trophy';
import TextT from 'phosphor-svelte/lib/TextT';
import ArrowUUpLeft from 'phosphor-svelte/lib/ArrowUUpLeft';
import UploadSimple from 'phosphor-svelte/lib/UploadSimple';
import User from 'phosphor-svelte/lib/User';
import UserPlus from 'phosphor-svelte/lib/UserPlus';
import Users from 'phosphor-svelte/lib/Users';
import SpeakerHigh from 'phosphor-svelte/lib/SpeakerHigh';
import SpeakerX from 'phosphor-svelte/lib/SpeakerX';
import Wrench from 'phosphor-svelte/lib/Wrench';
import X from 'phosphor-svelte/lib/X';
import Lightning from 'phosphor-svelte/lib/Lightning';
import MagnifyingGlassPlus from 'phosphor-svelte/lib/MagnifyingGlassPlus';
import MagnifyingGlassMinus from 'phosphor-svelte/lib/MagnifyingGlassMinus';
import Repeat from 'phosphor-svelte/lib/Repeat';
import Gauge from 'phosphor-svelte/lib/Gauge';
import Printer from 'phosphor-svelte/lib/Printer';
import FloppyDisk from 'phosphor-svelte/lib/FloppyDisk';
import Waveform from 'phosphor-svelte/lib/Waveform';
import FolderOpen from 'phosphor-svelte/lib/FolderOpen';
import MusicNotes from 'phosphor-svelte/lib/MusicNotes';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const PHOSPHOR: Record<IconName, Component<any>> = {
	'alarm-clock': Alarm,
	'arrow-down': ArrowDown,
	'arrow-left': ArrowLeft,
	'arrow-left-right': ArrowsLeftRight,
	'arrow-right': ArrowRight,
	'arrow-up': ArrowUp,
	'at-sign': At,
	award: Medal,
	blend: Intersect,
	'book-open': BookOpen,
	bot: Robot,
	'bot-off': Robot,
	'box-select': Selection,
	bug: Bug,
	'calendar-clock': CalendarCheck,
	'calendar-days': CalendarDots,
	'chart-column': ChartBar,
	check: Check,
	'chevron-down': CaretDown,
	'chevron-up': CaretUp,
	'circle-check': CheckCircle,
	'circle-help': Question,
	'circle-question-mark': Question,
	'circle-x': XCircle,
	'clipboard-check': ClipboardText,
	'clipboard-paste': Clipboard,
	clock: Clock,
	'columns-2': Columns,
	compass: Compass,
	copy: Copy,
	'copy-plus': CopySimple,
	download: DownloadSimple,
	eraser: Eraser,
	expand: ArrowsOut,
	'external-link': ArrowSquareOut,
	eye: Eye,
	'eye-off': EyeSlash,
	'file-clock': FileDashed,
	'file-code': FileCode,
	'file-plus': FilePlus,
	'file-text': FileText,
	'file-warning': FileX,
	film: FilmStrip,
	'flip-horizontal-2': FlipHorizontal,
	'flip-vertical-2': FlipVertical,
	'fold-horizontal': ArrowsInLineHorizontal,
	folder: Folder,
	'gamepad-2': GameController,
	'git-commit-horizontal': GitCommit,
	'git-compare': GitDiff,
	glasses: Eyeglasses,
	globe: Globe,
	'graduation-cap': GraduationCap,
	'grid-3x3': GridNine,
	'hand-heart': HandHeart,
	'hard-hat': HardHat,
	hash: Hash,
	image: Image,
	images: Images,
	inbox: Tray,
	info: Info,
	'key-round': Key,
	keyboard: Keyboard,
	languages: Translate,
	layers: Stack,
	lightbulb: Lightbulb,
	list: List,
	'list-checks': ListChecks,
	lock: Lock,
	'lock-open': LockOpen,
	'log-out': SignOut,
	mail: Envelope,
	'map-pin': MapPin,
	maximize: CornersOut,
	medal: MedalMilitary,
	merge: GitMerge,
	'message-circle': ChatCircle,
	minimize: CornersIn,
	'minimize-2': ArrowsIn,
	monitor: Monitor,
	'monitor-play': MonitorPlay,
	moon: Moon,
	'paint-bucket': PaintBucket,
	palette: Palette,
	'panel-left': SidebarSimple,
	pause: Pause,
	pencil: Pencil,
	phone: Phone,
	pipette: Eyedropper,
	play: Play,
	plus: Plus,
	presentation: PresentationChart,
	puzzle: PuzzlePiece,
	quote: Quotes,
	'redo-2': ArrowUUpRight,
	'rotate-ccw': ArrowCounterClockwise,
	'rotate-cw': ArrowClockwise,
	'rows-2': Rows,
	scaling: ArrowsOutSimple,
	scissors: Scissors,
	'scroll-text': Scroll,
	search: MagnifyingGlass,
	send: PaperPlaneTilt,
	settings: Gear,
	shapes: Shapes,
	'share-2': ShareNetwork,
	'shield-check': ShieldCheck,
	shrink: ArrowsInSimple,
	shuffle: Shuffle,
	slash: Prohibit,
	smile: Smiley,
	'spray-can': SprayBottle,
	square: Square,
	stamp: Stamp,
	sun: Sun,
	terminal: Terminal,
	'trash-2': Trash,
	trophy: Trophy,
	type: TextT,
	'undo-2': ArrowUUpLeft,
	upload: UploadSimple,
	user: User,
	'user-plus': UserPlus,
	users: Users,
	'volume-2': SpeakerHigh,
	'volume-x': SpeakerX,
	wrench: Wrench,
	x: X,
	zap: Lightning,
	'zoom-in': MagnifyingGlassPlus,
	'zoom-out': MagnifyingGlassMinus,
	repeat: Repeat,
	gauge: Gauge,
	printer: Printer,
	save: FloppyDisk,
	'audio-lines': Waveform,
	'folder-open': FolderOpen,
	music: MusicNotes
};
