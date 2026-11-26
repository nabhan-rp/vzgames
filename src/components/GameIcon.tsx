import {
  BookOpen,
  Brain,
  Code2,
  Compass,
  Gamepad2,
  Gauge,
  Grid2x2,
  Hash,
  Landmark,
  Search,
  Type,
  Zap,
} from 'lucide-react';

interface GameIconProps {
  name: string;
  className?: string;
}

export function GameIcon({ name, className = 'w-5 h-5' }: GameIconProps) {
  switch (name) {
    case 'type':
      return <Type className={className} />;
    case 'search':
      return <Search className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'grid':
      return <Grid2x2 className={className} />;
    case 'hash':
      return <Hash className={className} />;
    case 'brain':
      return <Brain className={className} />;
    case 'book-open':
      return <BookOpen className={className} />;
    case 'landmark':
      return <Landmark className={className} />;
    case 'gauge':
      return <Gauge className={className} />;
    case 'code':
      return <Code2 className={className} />;
    case 'compass':
      return <Compass className={className} />;
    default:
      return <Gamepad2 className={className} />;
  }
}
