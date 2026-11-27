import {
  Activity,
  Blocks,
  Bomb,
  BookOpen,
  Box,
  Brain,
  Calculator,
  CircleDot,
  Club,
  Code2,
  Coffee,
  Compass,
  Cpu,
  Crosshair,
  Crown,
  Dices,
  Disc,
  FileText,
  Flag,
  Flame,
  FlaskConical,
  Gamepad2,
  Gauge,
  Globe,
  Grid2x2,
  Grid3x3,
  Hand,
  Hash,
  Landmark,
  Layers,
  LayoutGrid,
  Lightbulb,
  Palette,
  PawPrint,
  Plane,
  Rocket,
  Search,
  Shield,
  Ship,
  Spade,
  Sparkles,
  SpellCheck,
  Star,
  Swords,
  Type,
  Users,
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
    case 'shield':
      return <Shield className={className} />;
    case 'swords':
      return <Swords className={className} />;
    case 'cpu':
      return <Cpu className={className} />;
    case 'blocks':
      return <Blocks className={className} />;
    case 'box':
      return <Box className={className} />;
    case 'circle-dot':
      return <CircleDot className={className} />;
    case 'layout-grid':
      return <LayoutGrid className={className} />;
    case 'plane':
      return <Plane className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'paw-print':
      return <PawPrint className={className} />;
    case 'palette':
      return <Palette className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'spell-check':
      return <SpellCheck className={className} />;
    case 'rocket':
      return <Rocket className={className} />;
    case 'flag':
      return <Flag className={className} />;
    case 'flask':
      return <FlaskConical className={className} />;
    case 'lightbulb':
      return <Lightbulb className={className} />;
    case 'coffee':
      return <Coffee className={className} />;
    case 'ship':
      return <Ship className={className} />;
    case 'crosshair':
      return <Crosshair className={className} />;
    case 'hand':
      return <Hand className={className} />;
    case 'club':
      return <Club className={className} />;
    case 'dices':
      return <Dices className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'users':
      return <Users className={className} />;
    default:
      return <Gamepad2 className={className} />;
  }
}
