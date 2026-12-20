// The brand in the top bar: the logo and the name, linking home. The name is the link text, so the logo's alt text is empty.
import Image from "next/image";
import Link from "next/link";
import logo from "@/public/logo.png";
import type { Lang } from "@/lib/i18n";

export function Brand({ lang }: { lang: Lang }) {
  return (
    <Link href={`/${lang}`} className="brand">
      <Image src={logo} alt="" className="brand-logo" loading="eager" />
      <span>Health Reset Path</span>
    </Link>
  );
}
