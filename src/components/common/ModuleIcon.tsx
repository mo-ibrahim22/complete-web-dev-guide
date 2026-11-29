import {
  Atom, Boxes, Braces, Building2, Code2, Compass, Component, Container, Cpu, Database, FileCode, FileTerminal, FileType,
  Flame, FlaskConical, GitBranch, Globe, Hammer, Hexagon, Layers, LayoutDashboard, Leaf, Library, Lock, MessageCircleQuestion,
  MessagesSquare, Network, Palette, PenTool, Plug, Presentation, Puzzle, Route, Server, Share2, Shield, Smartphone, Table,
  TrendingUp, Wind, Workflow, Zap, BookOpen, type LucideIcon,
} from 'lucide-react';

const icons: Record<string, LucideIcon> = {
  Atom, Boxes, Braces, Building2, Code2, Compass, Component, Container, Cpu, Database, FileCode, FileTerminal, FileType,
  Flame, FlaskConical, GitBranch, Globe, Hammer, Hexagon, Layers, LayoutDashboard, Leaf, Library, Lock, MessageCircleQuestion,
  MessagesSquare, Network, Palette, PenTool, Plug, Presentation, Puzzle, Route, Server, Share2, Shield, Smartphone, Table,
  TrendingUp, Wind, Workflow, Zap,
};

export function ModuleIcon({ name, size = 16, className }: { name: string; size?: number; className?: string }) {
  const Icon = icons[name] ?? BookOpen;
  return <Icon size={size} className={className} />;
}
