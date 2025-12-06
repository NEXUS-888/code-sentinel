import { Badge } from '@/components/ui/badge';

interface LanguageBadgesProps {
  languages: string[];
  max?: number;
}

export function LanguageBadges({ languages, max = 3 }: LanguageBadgesProps) {
  const displayed = languages.slice(0, max);
  const remaining = languages.length - max;

  return (
    <div className="flex flex-wrap gap-1">
      {displayed.map((lang) => (
        <Badge key={lang} variant="language">
          {lang}
        </Badge>
      ))}
      {remaining > 0 && (
        <Badge variant="secondary" className="text-[10px]">
          +{remaining}
        </Badge>
      )}
    </div>
  );
}
