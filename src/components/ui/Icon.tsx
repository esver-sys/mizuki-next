import { Icon as Iconify } from "@iconify/react";

export function Icon({ icon, className }: { icon: string; className?: string }) {
  return <Iconify icon={icon} className={className} aria-hidden="true" />;
}
