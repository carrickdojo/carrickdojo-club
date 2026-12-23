import { Menubar as MenubarPrimitive } from "bits-ui";
import Root from "./menubar.svelte";
import Trigger from "./menubar-trigger.svelte";
import Content from "./menubar-content.svelte";
import Item from "./menubar-item.svelte";
import CheckboxItem from "./menubar-checkbox-item.svelte";
import Separator from "./menubar-separator.svelte";
import GroupHeading from "./menubar-group-heading.svelte";
import Shortcut from "./menubar-shortcut.svelte";

const Menu = MenubarPrimitive.Menu;
const Group = MenubarPrimitive.Group;

export {
	Root,
	Menu,
	Trigger,
	Content,
	Item,
	CheckboxItem,
	Separator,
	Group,
	GroupHeading,
	Shortcut,
	Root as Menubar,
	Menu as MenubarMenu,
	Trigger as MenubarTrigger,
	Content as MenubarContent,
	Item as MenubarItem,
	CheckboxItem as MenubarCheckboxItem,
	Separator as MenubarSeparator,
	Group as MenubarGroup,
	GroupHeading as MenubarGroupHeading,
	Shortcut as MenubarShortcut
};
