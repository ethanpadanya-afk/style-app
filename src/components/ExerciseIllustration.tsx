import React from 'react';

interface ExerciseIllustrationProps {
  type?: string;
  width?: number;
  height?: number;
}

export const ExerciseIllustration: React.FC<ExerciseIllustrationProps> = ({
  type,
  width = 64,
  height = 52,
}) => {
  const renderScene = () => {
    switch (type) {
      case 'bench-press':
      case 'chest-machine':
      case 'skullcrusher':
        return (
          <g>
            <rect x="22" y="54" width="66" height="6" rx="2" fill="#475569" />
            <rect x="30" y="60" width="5" height="14" fill="#334155" />
            <rect x="75" y="60" width="5" height="14" fill="#334155" />
            <circle cx="84" cy="48" r="6" fill="#CBD5E1" />
            <rect x="46" y="47" width="31" height="7" rx="3" fill="#94A3B8" />
            <ellipse cx="70" cy="48" rx="7" ry="4" fill="#F43F5E" />
            <path
              d="M 46,51 L 28,51 L 22,72"
              stroke="#94A3B8"
              strokeWidth="5"
              strokeLinecap="round"
              fill="none"
            />
            <line x1="68" y1="47" x2="68" y2="23" stroke="#E2E8F0" strokeWidth="4" strokeLinecap="round" />
            <line x1="48" y1="22" x2="88" y2="22" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="44" y="14" width="5" height="16" rx="1.5" fill="#0284C7" />
            <rect x="87" y="14" width="5" height="16" rx="1.5" fill="#0284C7" />
            <path d="M 60,34 L 60,26 M 57,29 L 60,25 L 63,29" stroke="#10B981" strokeWidth="2" fill="none" />
          </g>
        );

      case 'incline-db':
        return (
          <g>
            <line x1="28" y1="64" x2="54" y2="64" stroke="#475569" strokeWidth="6" strokeLinecap="round" />
            <line x1="54" y1="64" x2="82" y2="42" stroke="#475569" strokeWidth="6" strokeLinecap="round" />
            <line x1="36" y1="64" x2="36" y2="75" stroke="#334155" strokeWidth="4" />
            <line x1="72" y1="50" x2="72" y2="75" stroke="#334155" strokeWidth="4" />
            <circle cx="82" cy="33" r="6" fill="#CBD5E1" />
            <line x1="54" y1="57" x2="76" y2="39" stroke="#94A3B8" strokeWidth="7" strokeLinecap="round" />
            <ellipse cx="70" cy="43" rx="6" ry="4" fill="#F43F5E" />
            <path
              d="M 54,58 L 30,58 L 24,74"
              stroke="#94A3B8"
              strokeWidth="5"
              strokeLinecap="round"
              fill="none"
            />
            <line x1="68" y1="41" x2="64" y2="20" stroke="#E2E8F0" strokeWidth="4" strokeLinecap="round" />
            <rect x="57" y="16" width="14" height="6" rx="2" fill="#38BDF8" />
            <path d="M 52,32 L 52,22 M 49,25 L 52,21 L 55,25" stroke="#10B981" strokeWidth="2" fill="none" />
          </g>
        );

      case 'cable-fly':
      case 'tricep-rope':
        return (
          <g>
            <rect x="16" y="10" width="5" height="64" fill="#475569" />
            <rect x="89" y="10" width="5" height="64" fill="#475569" />
            <rect x="14" y="10" width="82" height="4" fill="#64748B" />
            <circle cx="55" cy="24" r="6" fill="#CBD5E1" />
            <rect x="49" y="31" width="12" height="22" rx="4" fill="#94A3B8" />
            <ellipse cx="55" cy="37" rx="6" ry="4" fill="#F43F5E" />
            <line x1="51" y1="53" x2="47" y2="73" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="59" y1="53" x2="63" y2="73" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="21" y1="18" x2="43" y2="39" stroke="#38BDF8" strokeWidth="2" strokeDasharray="3 2" />
            <line x1="89" y1="18" x2="67" y2="39" stroke="#38BDF8" strokeWidth="2" strokeDasharray="3 2" />
            <path d="M 49,34 L 42,39 L 49,42" stroke="#E2E8F0" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <path d="M 61,34 L 68,39 L 61,42" stroke="#E2E8F0" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <path d="M 32,45 L 43,45 M 40,42 L 44,45 L 40,48" stroke="#10B981" strokeWidth="2" fill="none" />
            <path d="M 78,45 L 67,45 M 70,42 L 66,45 L 70,48" stroke="#10B981" strokeWidth="2" fill="none" />
          </g>
        );

      case 'pushups':
      case 'plank':
        return (
          <g>
            <line x1="12" y1="68" x2="98" y2="68" stroke="#475569" strokeWidth="3" />
            <circle cx="84" cy="40" r="6" fill="#CBD5E1" />
            <line x1="22" y1="64" x2="78" y2="44" stroke="#94A3B8" strokeWidth="7" strokeLinecap="round" />
            <ellipse cx="64" cy="49" rx="9" ry="4" transform="rotate(-19 64 49)" fill="#F43F5E" />
            <line x1="74" y1="46" x2="74" y2="66" stroke="#E2E8F0" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M 90,54 L 90,42 M 87,45 L 90,41 L 93,45" stroke="#10B981" strokeWidth="2" fill="none" />
          </g>
        );

      case 'pullups':
      case 'leg-raises':
        return (
          <g>
            <line x1="18" y1="12" x2="92" y2="12" stroke="#38BDF8" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M 41,12 L 45,28 L 65,28 L 69,12" stroke="#E2E8F0" strokeWidth="4" fill="none" strokeLinecap="round" />
            <circle cx="55" cy="22" r="5.5" fill="#CBD5E1" />
            <rect x="48" y="29" width="14" height="22" rx="4" fill="#94A3B8" />
            <polygon points="48,30 62,30 58,44 52,44" fill="#F43F5E" />
            <line x1="51" y1="51" x2="51" y2="71" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="59" y1="51" x2="59" y2="71" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M 78,42 L 78,24 M 74,28 L 78,23 L 82,28" stroke="#10B981" strokeWidth="2.5" fill="none" />
          </g>
        );

      case 'lat-pulldown':
      case 'seated-row':
      case 'db-row':
        return (
          <g>
            <rect x="22" y="10" width="5" height="64" fill="#475569" />
            <line x1="22" y1="10" x2="66" y2="10" stroke="#64748B" strokeWidth="4" />
            <rect x="46" y="54" width="24" height="5" rx="2" fill="#475569" />
            <circle cx="58" cy="27" r="6" fill="#CBD5E1" />
            <rect x="52" y="34" width="12" height="20" rx="4" fill="#94A3B8" />
            <ellipse cx="58" cy="41" rx="6" ry="5" fill="#F43F5E" />
            <path d="M 52,52 L 38,52 L 38,72" stroke="#94A3B8" strokeWidth="4.5" fill="none" strokeLinecap="round" />
            <line x1="58" y1="10" x2="58" y2="20" stroke="#38BDF8" strokeWidth="2" />
            <line x1="42" y1="20" x2="74" y2="20" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M 45,20 L 52,36 M 71,20 L 64,36" stroke="#E2E8F0" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M 80,22 L 80,38 M 76,34 L 80,39 L 84,34" stroke="#10B981" strokeWidth="2" fill="none" />
          </g>
        );

      case 'squat':
      case 'calf-raise':
        return (
          <g>
            <line x1="20" y1="74" x2="90" y2="74" stroke="#475569" strokeWidth="3" />
            <circle cx="55" cy="18" r="6" fill="#CBD5E1" />
            <line x1="26" y1="26" x2="84" y2="26" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="22" y="19" width="5" height="14" rx="1.5" fill="#0284C7" />
            <rect x="83" y="19" width="5" height="14" rx="1.5" fill="#0284C7" />
            <rect x="49" y="25" width="12" height="20" rx="4" fill="#94A3B8" />
            <path d="M 50,45 L 42,58 L 44,73" stroke="#F43F5E" strokeWidth="5.5" strokeLinecap="round" fill="none" />
            <path d="M 60,45 L 68,58 L 66,73" stroke="#F43F5E" strokeWidth="5.5" strokeLinecap="round" fill="none" />
            <path d="M 88,42 L 88,58 M 84,54 L 88,59 L 92,54" stroke="#10B981" strokeWidth="2" fill="none" />
          </g>
        );

      case 'leg-press':
      case 'leg-ext':
      case 'leg-curl':
        return (
          <g>
            <path d="M 22,42 L 26,62 L 46,62" stroke="#475569" strokeWidth="6" fill="none" strokeLinecap="round" />
            <circle cx="24" cy="33" r="5.5" fill="#CBD5E1" />
            <line x1="26" y1="40" x2="32" y2="58" stroke="#94A3B8" strokeWidth="6" strokeLinecap="round" />
            <path d="M 34,58 L 54,48 L 76,28" stroke="#F43F5E" strokeWidth="6" fill="none" strokeLinecap="round" />
            <line x1="70" y1="16" x2="88" y2="34" stroke="#38BDF8" strokeWidth="6" strokeLinecap="round" />
            <path d="M 56,30 L 68,18 M 63,18 L 69,17 L 68,23" stroke="#10B981" strokeWidth="2.5" fill="none" />
          </g>
        );

      case 'shoulder-press':
      case 'lateral-raise':
      case 'rear-delt':
      case 'front-raise':
      case 'shrugs':
        return (
          <g>
            <circle cx="55" cy="21" r="6" fill="#CBD5E1" />
            <rect x="48" y="28" width="14" height="23" rx="4" fill="#94A3B8" />
            <circle cx="46" cy="31" r="4.5" fill="#F43F5E" />
            <circle cx="64" cy="31" r="4.5" fill="#F43F5E" />
            <line x1="44" y1="31" x2="24" y2="28" stroke="#E2E8F0" strokeWidth="4" strokeLinecap="round" />
            <line x1="66" y1="31" x2="86" y2="28" stroke="#E2E8F0" strokeWidth="4" strokeLinecap="round" />
            <rect x="18" y="24" width="8" height="8" rx="2" fill="#38BDF8" />
            <rect x="84" y="24" width="8" height="8" rx="2" fill="#38BDF8" />
            <line x1="51" y1="51" x2="49" y2="73" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="59" y1="51" x2="61" y2="73" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M 24,42 L 24,34 M 21,37 L 24,33 L 27,37" stroke="#10B981" strokeWidth="2" fill="none" />
            <path d="M 86,42 L 86,34 M 83,37 L 86,33 L 89,37" stroke="#10B981" strokeWidth="2" fill="none" />
          </g>
        );

      case 'ez-curl':
      case 'hammer-curl':
        return (
          <g>
            <circle cx="55" cy="20" r="6" fill="#CBD5E1" />
            <rect x="48" y="27" width="14" height="24" rx="4" fill="#94A3B8" />
            <line x1="46" y1="30" x2="42" y2="44" stroke="#F43F5E" strokeWidth="5" strokeLinecap="round" />
            <line x1="64" y1="30" x2="68" y2="44" stroke="#F43F5E" strokeWidth="5" strokeLinecap="round" />
            <line x1="42" y1="44" x2="34" y2="33" stroke="#E2E8F0" strokeWidth="4" strokeLinecap="round" />
            <line x1="68" y1="44" x2="76" y2="33" stroke="#E2E8F0" strokeWidth="4" strokeLinecap="round" />
            <line x1="28" y1="33" x2="82" y2="33" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="28" cy="33" r="4" fill="#0284C7" />
            <circle cx="82" cy="33" r="4" fill="#0284C7" />
            <line x1="51" y1="51" x2="50" y2="73" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="59" y1="51" x2="60" y2="73" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M 88,46 A 14,14 0 0,0 85,30" stroke="#10B981" strokeWidth="2" fill="none" />
          </g>
        );

      case 'treadmill':
      case 'bike':
      case 'crunches':
      default:
        return (
          <g>
            <line x1="18" y1="66" x2="92" y2="66" stroke="#475569" strokeWidth="5" strokeLinecap="round" />
            <line x1="78" y1="66" x2="86" y2="32" stroke="#64748B" strokeWidth="4" strokeLinecap="round" />
            <circle cx="56" cy="22" r="6" fill="#CBD5E1" />
            <line x1="54" y1="29" x2="50" y2="46" stroke="#F43F5E" strokeWidth="6" strokeLinecap="round" />
            <path d="M 50,46 L 62,53 L 66,64" stroke="#94A3B8" strokeWidth="4.5" fill="none" strokeLinecap="round" />
            <path d="M 50,46 L 38,54 L 30,62" stroke="#94A3B8" strokeWidth="4.5" fill="none" strokeLinecap="round" />
            <path d="M 22,38 L 36,38 M 32,34 L 37,38 L 32,42" stroke="#10B981" strokeWidth="2.5" fill="none" />
          </g>
        );
    }
  };

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 110 82"
      style={{
        backgroundColor: '#0F172A',
        borderRadius: '12px',
        border: '1px solid #334155',
        flexShrink: 0,
      }}
    >
      {renderScene()}
    </svg>
  );
};