import { Dialog as DialogPrimitive } from "bits-ui";
import Content from "./dialog-content.svelte";

const Root = DialogPrimitive.Root;
const Title = DialogPrimitive.Title;
const Description = DialogPrimitive.Description;
const Close = DialogPrimitive.Close;
const Trigger = DialogPrimitive.Trigger;

export {
	Root,
	Content,
	Title,
	Description,
	Close,
	Trigger,
	Root as Dialog,
	Content as DialogContent,
	Title as DialogTitle,
	Description as DialogDescription,
	Close as DialogClose,
	Trigger as DialogTrigger
};
