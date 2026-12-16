import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName =
  | 'x' | 'check' | 'undo' | 'trash' | 'close' | 'chev' | 'back'
  | 'shot' | 'video' | 'cal' | 'all' | 'lock' | 'restore' | 'play' | 'heart' | 'live';

type Props = { name: IconName; size?: number; color: string; stroke?: number };

export function Icon({ name, size = 24, color, stroke = 2.4 }: Props) {
  const p = { stroke: color, strokeWidth: stroke, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'x' && <Path d="M6 6l12 12M18 6L6 18" {...p} />}
      {name === 'close' && <Path d="M7 7l10 10M17 7L7 17" {...p} />}
      {name === 'check' && <Path d="M5 12.5l4.5 4.5L19 7.5" {...p} />}
      {name === 'undo' && <Path d="M9 5L4 10l5 5M4 10h10a6 6 0 010 12h-2" {...p} />}
      {name === 'trash' && <Path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3" {...p} />}
      {name === 'chev' && <Path d="M9 6l6 6-6 6" {...p} />}
      {name === 'back' && <Path d="M15 6l-6 6 6 6" {...p} />}
      {name === 'shot' && (<><Rect x="6" y="2.5" width="12" height="19" rx="2.5" {...p} /><Path d="M10.5 18.5h3" {...p} /></>)}
      {name === 'video' && (<><Rect x="3" y="6" width="13" height="12" rx="2.5" {...p} /><Path d="M16 10.5l5-3v9l-5-3" {...p} /></>)}
      {name === 'cal' && (<><Rect x="3.5" y="5" width="17" height="15.5" rx="2.5" {...p} /><Path d="M3.5 10h17M8 3v4M16 3v4" {...p} /></>)}
      {name === 'all' && (<><Rect x="3.5" y="3.5" width="7" height="7" rx="1.5" {...p} /><Rect x="13.5" y="3.5" width="7" height="7" rx="1.5" {...p} /><Rect x="3.5" y="13.5" width="7" height="7" rx="1.5" {...p} /><Rect x="13.5" y="13.5" width="7" height="7" rx="1.5" {...p} /></>)}
      {name === 'lock' && (<><Rect x="5" y="10.5" width="14" height="10" rx="2.5" {...p} /><Path d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5" {...p} /></>)}
      {name === 'restore' && <Path d="M4 12a8 8 0 108-8 8.5 8.5 0 00-6 2.5L4 8.5M4 3.5v5h5" {...p} />}
      {name === 'heart' && <Path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.6 4.5 7.1 4.5c2 0 3.6 1.1 4.9 2.8 1.3-1.7 2.9-2.8 4.9-2.8 3.5 0 5.7 3.5 4.4 6.8-1.8 4.6-9.3 9.2-9.3 9.2z" fill={color} />}
      {name === 'live' && (<><Circle cx="12" cy="12" r="3" {...p} /><Circle cx="12" cy="12" r="6.5" {...p} /><Circle cx="12" cy="12" r="10" {...p} strokeDasharray="1.6 2.2" /></>)}
      {name === 'play' && (<><Circle cx="12" cy="12" r="10" fill="rgba(0,0,0,0.45)" /><Path d="M10 8.5v7l6-3.5z" fill="#fff" /></>)}
    </Svg>
  );
}
