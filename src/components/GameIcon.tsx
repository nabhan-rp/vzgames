import {
  Activity,
  Bomb,
  BookOpen,
  Brain,
  Calculator,
  Code2,
  Compass,
  Crown,
  Disc,
  FileText,
  Gamepad2,
  Gauge,
  Globe,
  Grid2x2,
  Grid3x3,
  Hash,
  Landmark,
  Layers,
  Search,
  Spade,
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
    case 'grid-3x3':
      return <Grid3x3 className={className} />;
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
    case 'bomb':
      return <Bomb className={className} />;
    case 'disc':
      return <Disc className={className} />;
    case 'crown':
      return <Crown className={className} />;
    case 'calculator':
      return <Calculator className={className} />;
    case 'spade':
      return <Spade className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'file-text':
      return <FileText className={className} />;
    case 'activity':
      return <Activity className={className} />;
    case 'layers':
      return <Layers className={className} />;
    default:
      return <Gamepad2 className={className} />;
  }
}
