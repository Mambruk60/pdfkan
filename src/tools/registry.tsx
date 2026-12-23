import type { ComponentType } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Contrast,
  FileImage,
  FileText,
  Hash,
  Image,
  Images,
  Layers,
  LayoutGrid,
  LockOpen,
  PencilLine,
  PenTool,
  RotateCw,
  Scissors,
  Shield,
  Type,
  Wrench,
  Zap,
} from "lucide-react";
import MergeTool from "./MergeTool";
import SplitTool from "./SplitTool";
import CompressTool from "./CompressTool";
import RotateTool from "./RotateTool";
import RearrangeTool from "./RearrangeTool";
import PageNumbersTool from "./PageNumbersTool";
import WatermarkTool from "./WatermarkTool";
import MetadataTool from "./MetadataTool";
import GrayscaleTool from "./GrayscaleTool";
import PdfToImageTool from "./PdfToImageTool";
import ImageToPdfTool from "./ImageToPdfTool";
import PdfToTextTool from "./PdfToTextTool";
import RepairTool from "./RepairTool";
import SignatureTool from "./SignatureTool";
import ExtractImagesTool from "./ExtractImagesTool";
import ProtectTool from "./ProtectTool";
import UnlockTool from "./UnlockTool";

export type Category = "EDIT" | "SECURE" | "CONVERT" | "OPTIMIZE";
export const CATEGORIES = ["ALL", "EDIT", "SECURE", "CONVERT", "OPTIMIZE"] as const;

export type ToolMeta = {
  id: string;
  name: string;
  description: string;
  category: Category;
  icon: LucideIcon;
  route: string;
  component: ComponentType;
};

export const TOOLS: ToolMeta[] = [
  { id: "merge", name: "Merge PDF", description: "Combine several documents into one file.", category: "EDIT", icon: Layers, route: "/merge", component: MergeTool },
  { id: "split", name: "Split PDF", description: "Pull out the pages you need.", category: "EDIT", icon: Scissors, route: "/split", component: SplitTool },
  { id: "compress", name: "Compress PDF", description: "Shrink a file without breaking it.", category: "OPTIMIZE", icon: Zap, route: "/compress", component: CompressTool },
  { id: "protect", name: "Protect PDF", description: "Lock a document with a password.", category: "SECURE", icon: Shield, route: "/protect", component: ProtectTool },
  { id: "unlock", name: "Unlock PDF", description: "Remove a password from your own file.", category: "SECURE", icon: LockOpen, route: "/unlock", component: UnlockTool },
  { id: "rotate", name: "Rotate PDF", description: "Turn pages the right way up.", category: "EDIT", icon: RotateCw, route: "/rotate-pdf", component: RotateTool },
  { id: "rearrange", name: "Rearrange PDF", description: "Put pages in a new order.", category: "EDIT", icon: LayoutGrid, route: "/rearrange-pdf", component: RearrangeTool },
  { id: "page-numbers", name: "Page Numbers", description: "Stamp page numbers on every page.", category: "EDIT", icon: Hash, route: "/page-numbers", component: PageNumbersTool },
  { id: "watermark", name: "Watermark", description: "Lay text over every page.", category: "EDIT", icon: Type, route: "/watermark", component: WatermarkTool },
  { id: "metadata", name: "Metadata", description: "See and edit what the file says about you.", category: "SECURE", icon: PencilLine, route: "/metadata", component: MetadataTool },
  { id: "signature", name: "Signature", description: "Sign a document on your device.", category: "EDIT", icon: PenTool, route: "/signature", component: SignatureTool },
  { id: "grayscale", name: "Grayscale", description: "Make every page black and white.", category: "OPTIMIZE", icon: Contrast, route: "/grayscale", component: GrayscaleTool },
  { id: "pdf-to-image", name: "PDF to Image", description: "Export pages as pictures.", category: "CONVERT", icon: FileImage, route: "/pdf-to-image", component: PdfToImageTool },
  { id: "image-to-pdf", name: "Image to PDF", description: "Turn pictures into one PDF.", category: "CONVERT", icon: Images, route: "/image-to-pdf", component: ImageToPdfTool },
  { id: "extract-images", name: "Extract Images", description: "Pull out the images inside a PDF.", category: "CONVERT", icon: Image, route: "/extract-images", component: ExtractImagesTool },
  { id: "pdf-to-text", name: "PDF to Text", description: "Get the text out of a document.", category: "CONVERT", icon: FileText, route: "/pdf-to-text", component: PdfToTextTool },
  { id: "repair", name: "Repair PDF", description: "Rebuild a broken file.", category: "OPTIMIZE", icon: Wrench, route: "/repair", component: RepairTool },
];

export function toolForRoute(route: string): ToolMeta | undefined {
  return TOOLS.find((t) => t.route === route);
}
