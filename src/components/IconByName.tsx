import {
  Globe,
  GraduationCap,
  Plane,
  HardHat,
  FlaskConical,
  Leaf,
  Stethoscope,
  Building2,
  Briefcase,
  ShieldCheck,
  Compass,
  Users,
  FileText,
  Phone,
  type LucideProps,
} from "lucide-react";

const ICON_MAP: Record<string, React.ComponentType<LucideProps>> = {
  Globe,
  GraduationCap,
  Plane,
  HardHat,
  FlaskConical,
  Leaf,
  Stethoscope,
  Building2,
  Briefcase,
  ShieldCheck,
  Compass,
  Users,
  FileText,
  Phone,
};

export function IconByName({ name, ...props }: { name?: string | null } & LucideProps) {
  const Icon = (name && ICON_MAP[name]) || Globe;
  return <Icon {...props} />;
}
