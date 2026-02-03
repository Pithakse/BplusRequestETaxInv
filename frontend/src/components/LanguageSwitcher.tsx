import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";
import { Languages } from "lucide-react";

interface LanguageSwitcherProps {
  className?: string;
}

export const LanguageSwitcher = ({ className }: LanguageSwitcherProps) => {
  const { language, setLanguage } = useLanguage();

  const languages: { code: typeof language; label: string }[] = [
    { code: 'th', label: 'ไทย' },
    { code: 'en', label: 'EN' },
    { code: 'zh', label: '中文' },
    { code: 'lo', label: 'ລາວ' },
    { code: 'my', label: 'မြန်မာ' },
  ];

  const toggleLanguage = () => {
    const idx = languages.findIndex((l) => l.code === language);
    const next = languages[(idx + 1) % languages.length];
    setLanguage(next.code);
  };

  const currentLabel = languages.find((l) => l.code === language)?.label ?? 'LANG';

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={toggleLanguage}
      className={cn('gap-2', className)}
    >
      <Languages className="h-4 w-4" />
      {currentLabel}
    </Button>
  );
};
