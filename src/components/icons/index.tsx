/**
 * Google Material Symbols as React components, the same icon set Gmail uses.
 * Each export keeps the name the app used before (e.g. House, Bell) so the
 * call sites stay simple. Pass `filled` for active states, as Gmail does.
 */
import type { SVGProps } from "react";
import { cn } from "@/lib/utils";
import { SYMBOLS } from "./symbols";

export type IconProps = Omit<SVGProps<SVGSVGElement>, "fill"> & { filled?: boolean; strokeWidth?: number };
export type IconComponent = ((props: IconProps) => React.JSX.Element) & { displayName?: string };
/** Kept so older imports of the type keep working. */
export type LucideIcon = IconComponent;

function make(name: keyof typeof SYMBOLS): IconComponent {
  const Icon = ({ filled, className, strokeWidth: _sw, ...props }: IconProps) => {
    void _sw;
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 -960 960 960"
        fill="currentColor"
        aria-hidden={props["aria-label"] ? undefined : true}
        className={cn("size-6 shrink-0", className)}
        {...props}
      >
        <path d={filled ? SYMBOLS[name].fill : SYMBOLS[name].outline} />
      </svg>
    );
  };
  Icon.displayName = `Icon(${String(name)})`;
  return Icon;
}

export const House = make("House");
export const Plus = make("Plus");
export const SquarePen = make("SquarePen");
export const MessageCircle = make("MessageCircle");
export const Bell = make("Bell");
export const User = make("User");
export const Menu = make("Menu");
export const Map = make("Map");
export const Route = make("Route");
export const ClipboardCheck = make("ClipboardCheck");
export const LayoutDashboard = make("LayoutDashboard");
export const MapPinned = make("MapPinned");
export const Inbox = make("Inbox");
export const Waypoints = make("Waypoints");
export const Building2 = make("Building2");
export const Hospital = make("Hospital");
export const Users = make("Users");
export const BellRing = make("BellRing");
export const ChartColumn = make("ChartColumn");
export const History = make("History");
export const ShieldCheck = make("ShieldCheck");
export const Wifi = make("Wifi");
export const WifiOff = make("WifiOff");
export const MessageSquareText = make("MessageSquareText");
export const Mic = make("Mic");
export const MicOff = make("MicOff");
export const Camera = make("Camera");
export const Send = make("Send");
export const Phone = make("Phone");
export const X = make("X");
export const XIcon = X;
export const ChevronRight = make("ChevronRight");
export const ChevronDown = make("ChevronDown");
export const ChevronDownIcon = ChevronDown;
export const ChevronUpIcon = make("ChevronUp");
export const Search = make("Search");
export const LocateFixed = make("LocateFixed");
export const CircleCheck = make("CircleCheck");
export const CircleX = make("CircleX");
export const CircleHelp = make("CircleHelp");
export const TriangleAlert = make("TriangleAlert");
export const Download = make("Download");
export const Upload = make("Upload");
export const RefreshCw = make("RefreshCw");
export const Trash2 = make("Trash2");
export const Merge = make("Merge");
export const UserPlus = make("UserPlus");
export const Check = make("Check");
export const CheckIcon = Check;
export const CloudOff = make("CloudOff");
export const Navigation = make("Navigation");
export const ArrowLeft = make("ArrowLeft");
export const Info = make("Info");
export const Ellipsis = make("Ellipsis");
export const Square = make("Square");
export const ChevronLeft = make("ChevronLeft");
export const Volume2 = make("Volume2");
export const VolumeX = make("VolumeX");
export const Clock = make("Clock");
export const Smartphone = make("Smartphone");
export const BellOff = make("BellOff");
export const Siren = make("Siren");
export const Image = make("Image");
export const Settings = make("Settings");
export const Pencil = make("Pencil");
export const Filter = make("Filter");
export const Ban = make("Ban");
export const UserX = make("UserX");
export const Link2 = make("Link");
export const Eye = make("Eye");
export const Calendar = make("Calendar");
export const ArrowRight = make("ArrowRight");
export const Star = make("Star");
export const Mail = make("Mail");
export const QrCode = make("QrCode");
export const Package = make("Package");
export const Bolt = make("Bolt");
export const LogOut = make("LogOut");
export const Timer = make("Timer");
